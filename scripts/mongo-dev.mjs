/**
 * Starts (and prepares) a local MongoDB instance for SOLEVERSE.
 *
 * Prisma's MongoDB connector uses transactions for nested writes, and
 * transactions require a replica set. The MongoDB service installed on this
 * machine is a standalone deployment, so this script boots a dedicated,
 * single-node replica set on port 27018 using the already-installed mongod
 * binary. The installed service on 27017 is left untouched.
 *
 * Run manually with: npm run db:mongo
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.MONGO_PORT || 27018);
const replSet = process.env.MONGO_REPLSET || 'rs0';
const dataDir = path.resolve(root, process.env.MONGO_DATA_DIR || '.mongo/data');
const logPath = path.resolve(root, process.env.MONGO_LOG_PATH || '.mongo/mongod.log');
const uri = `mongodb://127.0.0.1:${port}/?directConnection=true&serverSelectionTimeoutMS=3000`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findMongod() {
  const exe = process.platform === 'win32' ? 'mongod.exe' : 'mongod';
  const explicit = process.env.MONGOD_BIN;
  if (explicit && fs.existsSync(explicit)) return explicit;

  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    if (!dir) continue;
    const candidate = path.join(dir, exe);
    if (fs.existsSync(candidate)) return candidate;
  }

  const bases = [];
  if (process.platform === 'win32') {
    bases.push(path.join(process.env['ProgramFiles'] || 'C:\\Program Files', 'MongoDB', 'Server'));
  } else {
    bases.push('/usr/bin', '/usr/local/bin', '/opt/homebrew/bin');
  }

  const candidates = [];
  for (const base of bases) {
    if (!fs.existsSync(base)) continue;
    if (base.endsWith('Server')) {
      for (const version of fs.readdirSync(base)) {
        candidates.push(path.join(base, version, 'bin', exe));
      }
    } else {
      candidates.push(path.join(base, exe));
    }
  }

  return candidates.filter((p) => fs.existsSync(p)).sort().pop();
}

function isPortOpen(host, targetPort) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port: targetPort });
    const done = (open) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(open);
    };
    socket.setTimeout(800);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

async function hello() {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 3000 });
  try {
    await client.connect();
    return await client.db('admin').command({ hello: 1 });
  } finally {
    await client.close().catch(() => {});
  }
}

async function waitForServer(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    if (await isPortOpen('127.0.0.1', port)) {
      try {
        return await hello();
      } catch (error) {
        lastError = error;
      }
    }
    await sleep(400);
  }
  throw new Error(
    `MongoDB did not become reachable on port ${port} within ${Math.round(timeoutMs / 1000)}s.` +
      (lastError ? ` Last error: ${lastError.message}` : ''),
  );
}

async function initiateReplicaSet() {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const admin = client.db('admin');
    try {
      await admin.command({
        replSetInitiate: {
          _id: replSet,
          members: [{ _id: 0, host: `127.0.0.1:${port}` }],
        },
      });
      console.log(`Initiated MongoDB replica set '${replSet}'.`);
    } catch (error) {
      // 23 = AlreadyInitialized
      if (error?.code !== 23) throw error;
    }
  } finally {
    await client.close().catch(() => {});
  }
}

async function waitForPrimary(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const info = await hello();
      if (info.setName === replSet && info.isWritablePrimary) return info;
    } catch {
      // Keep polling while the replica set elects its primary.
    }
    await sleep(500);
  }
  throw new Error(`Replica set '${replSet}' did not elect a primary within ${Math.round(timeoutMs / 1000)}s.`);
}

async function main() {
  if (await isPortOpen('127.0.0.1', port)) {
    let info;
    try {
      info = await hello();
    } catch (error) {
      throw new Error(
        `Port ${port} is already in use, but it is not answering as MongoDB. ` +
          `Set MONGO_PORT to a free port or stop the other process. (${error.message})`,
      );
    }
    if (info.setName !== replSet) {
      throw new Error(
        `Port ${port} is used by a MongoDB deployment without replica set '${replSet}'. ` +
          `Stop it, choose another MONGO_PORT, or update DATABASE_URL to match.`,
      );
    }
    await waitForPrimary();
    console.log(`MongoDB replica set '${replSet}' is already running on port ${port}.`);
    return;
  }

  const mongod = findMongod();
  if (!mongod) {
    throw new Error(
      'Could not find mongod. Install MongoDB, or set MONGOD_BIN to the full path of mongod(.exe).',
    );
  }

  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(path.dirname(logPath), { recursive: true });

  console.log(`Starting MongoDB replica set '${replSet}' on port ${port}...`);
  const child = spawn(
    mongod,
    [
      '--replSet',
      replSet,
      '--port',
      String(port),
      '--bind_ip',
      '127.0.0.1',
      '--dbpath',
      dataDir,
      '--logpath',
      logPath,
      '--logappend',
    ],
    { detached: true, stdio: 'ignore', windowsHide: true },
  );
  child.unref();

  const info = await waitForServer();
  if (info.setName !== replSet) await initiateReplicaSet();
  await waitForPrimary();

  console.log(`MongoDB replica set '${replSet}' is ready on port ${port}.`);
  console.log(`Database: mongodb://127.0.0.1:${port}/soleverse`);
  console.log(`Logs: ${logPath}`);
}

main().catch((error) => {
  console.error(`[mongo-dev] ${error.message}`);
  process.exitCode = 1;
});
