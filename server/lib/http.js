import { ZodError } from 'zod';

/** Wrap an async route handler so rejected promises reach the error handler. */
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (message, details) => new HttpError(400, message, details);
export const unauthorized = (message = 'Please sign in to continue.') => new HttpError(401, message);
export const forbidden = (message = 'You do not have access to this resource.') => new HttpError(403, message);
export const notFoundErr = (message = 'Not found.') => new HttpError(404, message);

/** Parse a request body/query with a zod schema. */
export function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      path: i.path.join('.'),
      message: i.message,
    }));
    throw badRequest('Please check the highlighted fields.', details);
  }
  return result.data;
}

export const notFound = (req, res) =>
  res.status(404).json({ error: 'Endpoint not found.', path: req.originalUrl });

/* eslint-disable no-unused-vars */
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Please check the highlighted fields.',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  if (err?.status) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  if (err?.code === 'P2002') {
    return res.status(409).json({ error: 'That value already exists. Try a different one.' });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ error: 'Record not found.' });
  }
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'Image is too large. Maximum size is 5 MB.' });
  }
  console.error('[soleverse]', err);
  // Never leak internals to the client.
  return res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
}

export function paginate(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const perPage = Math.min(48, Math.max(1, Number(query.perPage) || 12));
  return { page, perPage, skip: (page - 1) * perPage, take: perPage };
}
