/**
 * SOLEVERSE database seed.
 * Run with: npm run db:seed  (or npm run setup for a fresh install)
 *
 * Resets catalog content (products, categories, collections, ads, coupons,
 * reviews) and ensures the admin + demo customer accounts exist. Existing
 * customer orders are preserved.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

// Minimal .env loader so the seed works without extra dependencies.
const envPath = path.join(root, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m) continue;
    const value = m[2].replace(/^["']|["']$/g, '');
    if (!process.env[m[1]]) process.env[m[1]] = value;
  }
}

const prisma = new PrismaClient();

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const img = (f) => `/images/${f}`;

/* ------------------------------------------------------------------ users */
async function seedUsers() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'anbarasanc032005@gmail.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '8098149927';
  const customerEmail = 'customer@soleverse.in';

  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'ADMIN', isActive: true, passwordHash: adminPasswordHash },
    create: {
      name: 'SOLEVERSE Admin',
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      phone: '9876543210',
    },
  });

  // Only the configured administrator account keeps admin access.
  await prisma.user.updateMany({
    where: { role: 'ADMIN', email: { not: adminEmail } },
    data: { role: 'CUSTOMER' },
  });

  const customer = await prisma.user.upsert({
    where: { email: customerEmail },
    update: {},
    create: {
      name: 'Aarav Mehta',
      email: customerEmail,
      passwordHash: await bcrypt.hash('Demo@12345', 10),
      role: 'CUSTOMER',
      phone: '9812345678',
      addresses: {
        create: {
          label: 'Home',
          fullName: 'Aarav Mehta',
          phone: '9812345678',
          line1: '402, Lotus Residency, 12th Road',
          line2: 'Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400050',
          isDefault: true,
        },
      },
    },
  });

  return { adminEmail, customer };
}

/* ------------------------------------------------------------- categories */
const MEN_CATEGORIES = [
  'Sneakers',
  'Running Shoes',
  'Sports Shoes',
  'Casual Shoes',
  'Walking Shoes',
  'Training Shoes',
  'Lifestyle Shoes',
  'High Tops',
  'Low Tops',
];
const WOMEN_CATEGORIES = [
  "Women's Sneakers",
  'Running Shoes',
  'Casual Shoes',
  'Sports Shoes',
  'Walking Shoes',
  'Lifestyle Sneakers',
  'Platform Sneakers',
  'Fashion Sneakers',
];
const KIDS_CATEGORIES = [
  "Boys' Shoes",
  "Girls' Shoes",
  "Kids' Sneakers",
  'School Shoes',
  'Sports Shoes',
  'Casual Shoes',
  'Walking Shoes',
];

async function seedCategories() {
  const portals = [
    { name: "Men's Footwear", slug: 'men-footwear', image: img('shoe-3.jpg'), description: 'Sneakers, runners and street staples built for every stride.' },
    { name: "Women's Footwear", slug: 'women-footwear', image: img('gilr-2.jpg'), description: 'Platform, fashion and everyday silhouettes with a softer edge.' },
    { name: "Kids' Footwear", slug: 'kids-footwear', image: img('kid-5.jpg'), description: 'Lightweight, durable pairs made for playground energy.' },
    { name: 'Sports Sneakers', slug: 'sports-sneakers', image: img('sho-10.jpg'), description: 'Cushioned performance engineered for training days.' },
    { name: 'Casual Sneakers', slug: 'casual-sneakers', image: img('shoe-8.jpg'), description: 'Everyday comfort with an editorial finish.' },
    { name: 'Premium Collection', slug: 'premium-collection', image: img('form-2.jpg'), description: 'Hand-finished leather, limited runs, elevated detail.' },
  ];

  let order = 0;
  for (const p of portals) {
    await prisma.category.upsert({
      where: { slug: p.slug },
      update: { ...p, department: 'portal', sortOrder: order },
      create: { ...p, department: 'portal', sortOrder: order },
    });
    order += 1;
  }

  const map = {};
  for (const [department, names] of [
    ['men', MEN_CATEGORIES],
    ['women', WOMEN_CATEGORIES],
    ['kids', KIDS_CATEGORIES],
  ]) {
    for (const name of names) {
      const slug = `${department}-${slugify(name)}`;
      const cat = await prisma.category.upsert({
        where: { slug },
        update: { name, department },
        create: {
          name,
          slug,
          department,
          description: `${name} in the ${department === 'kids' ? 'kids' : department + "'s"} range.`,
          sortOrder: order++,
        },
      });
      map[`${department}:${name}`] = cat.id;
    }
  }
  return map;
}

/* ------------------------------------------------------------ collections */
const COLLECTIONS = [
  { title: 'Premium Sneakers', slug: 'premium-sneakers', tag: 'PREMIUM', image: img('form-2.jpg'), subtitle: 'Hand-finished leather and quiet hardware', description: 'A capsule of low-volume, high-detail pairs — burnished leather uppers, cork footbeds and hand-stitched welts.' },
  { title: 'Limited Edition Drop', slug: 'limited-edition', tag: 'LIMITED', image: img('shoe-1.jpg'), subtitle: 'Numbered pairs, one release only', description: 'Each drop is capped at our atelier run size. Once the size run sells out, the silhouette retires.' },
  { title: 'Athletic Performance', slug: 'sports-collection', tag: 'TRENDING', image: img('sho-10.jpg'), subtitle: 'Engineered for training days', description: 'Responsive midsoles, breathable engineered mesh and a heel counter that actually holds.' },
  { title: 'Everyday Lifestyle', slug: 'lifestyle-collection', tag: 'TRENDING', image: img('shoe-8.jpg'), subtitle: 'The pair you reach for first', description: 'Neutral palettes, soft linings and shapes that work with everything in your wardrobe.' },
  { title: 'New Season 2026', slug: 'seasonal-collection', tag: 'NEW', image: img('girl-3.jpg'), subtitle: 'Spring / Summer edit', description: 'Lighter uppers, brighter accents, and a fresh cupsole across the range.' },
  { title: 'Best Sellers', slug: 'best-sellers', tag: 'BESTSELLER', image: img('shoe-5.jpg'), subtitle: 'The pairs India keeps reordering', description: 'Ranked by real sales across the last ninety days.' },
  { title: 'Trending Collections', slug: 'trending-collections', tag: 'TRENDING', image: img('shoe-14.jpg'), subtitle: 'What is moving this week', description: 'Fast-moving silhouettes and colourways from our style desk.' },
  { title: 'Latest Collections', slug: 'latest-collections', tag: 'NEW', image: img('kid-6.jpg'), subtitle: 'Just landed at SOLEVERSE', description: 'The newest additions to the studio, refreshed every fortnight.' },
];

async function seedCollections() {
  const map = {};
  let order = 0;
  for (const c of COLLECTIONS) {
    const col = await prisma.collection.upsert({
      where: { slug: c.slug },
      update: { ...c, isFeatured: true, sortOrder: order, isActive: true },
      create: { ...c, isFeatured: true, sortOrder: order, isActive: true },
    });
    map[c.slug] = col.id;
    order += 1;
  }
  return map;
}

/* --------------------------------------------------------------- products */
const MEN_SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'];
const WOMEN_SIZES = ['UK 3', 'UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8'];
const KIDS_SIZES = ['UK 10C', 'UK 11C', 'UK 12C', 'UK 13C', 'UK 1', 'UK 2'];

const PALETTE = {
  White: '#F5F5F2',
  Black: '#20242A',
  Coral: '#FF795B',
  Lavender: '#A79DFF',
  Mint: '#A8DCC8',
  Beige: '#E4D9C7',
  Navy: '#25314C',
  Pink: '#F4B9C4',
  Red: '#C93A45',
  Brown: '#6B4A34',
};

const products = [
  // ---------------------------------------------------------------- men
  { name: 'Apex Court High', brand: 'Soleverse Origin', image: 'shoe-1.jpg', dept: 'men', cat: 'High Tops', price: 1799, mrp: 2999, rating: 4.7, reviews: 1284, material: 'Leather', colors: [['White', 'Black', 'Coral'], ['White', 'Black', 'Pink']], tags: ['bestseller', 'new'], coll: 'limited-edition', sold: 940,
    desc: 'A court silhouette rebuilt on our SOLEVERSE last. Panelled leather upper, padded collar and a cork-lined footbed that moulds to your arch over the first week. The exaggerated cupsole gives it presence without weight.' },
  { name: 'Drift Runner 2.0', brand: 'Kinetiq', image: 'shoe-2.jpg', dept: 'men', cat: 'Running Shoes', price: 1399, mrp: 2399, rating: 4.6, reviews: 862, material: 'Mesh', colors: [['Mint', 'White'], ['Black', 'Mint']], tags: ['bestseller'], coll: 'sports-collection', sold: 1180,
    desc: 'Built for daily kilometres. An engineered mesh upper drops grams without losing structure, while the dual-density EVA midsole keeps the ride soft on landing and snappy on toe-off.' },
  { name: 'Studio Low 01', brand: 'Soleverse Origin', image: 'shoe-3.jpg', dept: 'men', cat: 'Low Tops', price: 1299, mrp: 1899, rating: 4.4, reviews: 511, material: 'Canvas', colors: [['Beige', 'White'], ['Navy', 'White']], tags: ['new'], coll: 'lifestyle-collection', sold: 430,
    desc: 'The quiet everyday pair. A washed canvas upper on a vulcanised gum sole, with a reinforced heel and a lined tongue so it never digs in.' },
  { name: 'Vector Trail GTX', brand: 'Northpeak', image: 'shoe-4.jpg', dept: 'men', cat: 'Walking Shoes', price: 1999, mrp: 2999, rating: 4.5, reviews: 219, material: 'Suede', colors: [['Brown', 'Beige'], ['Black', 'Navy']], tags: [], coll: 'sports-collection', sold: 190,
    desc: 'A weather-ready walker. Water-repellent suede overlays, a gusseted tongue and a lugged rubber outsole that grips wet stone.' },
  { name: 'Flux Knit Trainer', brand: 'Kinetiq', image: 'shoe-5.jpg', dept: 'men', cat: 'Training Shoes', price: 1599, mrp: 2599, rating: 4.6, reviews: 734, material: 'Knit', colors: [['Black', 'Coral'], ['White', 'Lavender']], tags: ['bestseller'], coll: 'best-sellers', sold: 1010,
    desc: 'A sock-fit knit trainer with a wide, stable platform for lateral work. The midfoot cage locks the foot down without pressure points.' },
  { name: 'Heritage Bit Loafer', brand: 'Soleverse Atelier', image: 'form-1.jpg', dept: 'men', cat: 'Casual Shoes', price: 2399, mrp: 2999, rating: 4.8, reviews: 176, material: 'Leather', colors: [['Brown'], ['Black']], tags: ['bestseller'], coll: 'premium-sneakers', sold: 320,
    desc: 'Hand-burnished woven leather, a brass bit and a blake-stitched sole. Cut on a narrow last so it reads sharp under a tailored trouser.' },
  { name: 'Sable Woven Loafer', brand: 'Soleverse Atelier', image: 'form-2.jpg', dept: 'men', cat: 'Lifestyle Shoes', price: 2499, mrp: 2999, rating: 4.7, reviews: 98, material: 'Leather', colors: [['Brown', 'Beige']], tags: ['new'], coll: 'premium-sneakers', sold: 140,
    desc: 'A softer take on the loafer: hand-woven leather vamp, unlined quarters for breathability, and a flexible leather sole with a rubber insert at the heel.' },
  { name: 'Studio Derby Moc', brand: 'Soleverse Atelier', image: 'form-3.jpg', dept: 'men', cat: 'Casual Shoes', price: 2099, mrp: 2999, rating: 4.5, reviews: 64, material: 'Leather', colors: [['Black', 'Brown']], tags: [], coll: 'premium-sneakers', sold: 88,
    desc: 'The moc-toe derby, de-formalised. Pebbled leather, a stitched apron and a lightweight commando outsole so you can actually walk the day in it.' },
  { name: 'Nova Court Leather', brand: 'Soleverse Origin', image: 'form-4.jpg', dept: 'men', cat: 'Low Tops', price: 1999, mrp: 2999, rating: 4.6, reviews: 203, material: 'Leather', colors: [['White', 'Beige'], ['Black']], tags: ['new'], coll: 'seasonal-collection', sold: 260,
    desc: 'A minimal court shoe in full-grain leather with a tonal nubuck heel tab. Ages beautifully — the creasing is part of the design.' },
  { name: 'Orbit Platform Runner', brand: 'Kinetiq', image: 'shoe-7.jpg', dept: 'men', cat: 'Sneakers', price: 1599, mrp: 2599, rating: 4.3, reviews: 388, material: 'Mesh', colors: [['White', 'Mint'], ['Black', 'Lavender']], tags: [], coll: 'trending-collections', sold: 470,
    desc: 'A chunky runner with a sculpted 34mm stack. Multi-layer mesh, TPU overlays and a heel pull that makes it easy to slip on.' },
  { name: 'Cascade Runner Pro', brand: 'Kinetiq', image: 'shoe-8.jpg', dept: 'men', cat: 'Running Shoes', price: 1499, mrp: 2499, rating: 4.5, reviews: 602, material: 'Knit', colors: [['Navy', 'White'], ['Coral', 'White']], tags: ['bestseller'], coll: 'sports-collection', sold: 880,
    desc: 'Tempo-day partner. A rocker geometry rolls you forward, the knit upper is zonal-breathed, and 6mm of drop keeps the calf fresh.' },
  { name: 'Terra Skate Low', brand: 'Soleverse Origin', image: 'shoe-9.jpg', dept: 'men', cat: 'Casual Shoes', price: 1199, mrp: 1899, rating: 4.2, reviews: 344, material: 'Canvas', colors: [['Black', 'White'], ['Beige', 'Coral']], tags: [], coll: 'lifestyle-collection', sold: 390,
    desc: 'Double-stitched suede toe cap, vulcanised sole, flat laces. Built to take a beating and still look considered.' },
  { name: 'Impulse Sport Elite', brand: 'Kinetiq', image: 'sho-10.jpg', dept: 'men', cat: 'Sports Shoes', price: 1699, mrp: 2799, rating: 4.7, reviews: 512, material: 'Mesh', colors: [['Coral', 'Black'], ['Mint', 'Navy']], tags: ['new', 'bestseller'], coll: 'sports-collection', sold: 640,
    desc: 'All-court sports shoe with a torsional shank, a moulded heel counter and an outsole pattern mapped from real foot pressure data.' },
  { name: 'Cloudstep Walking', brand: 'Northpeak', image: 'shoe-11.jpg', dept: 'men', cat: 'Walking Shoes', price: 1399, mrp: 2299, rating: 4.4, reviews: 288, material: 'Mesh', colors: [['Beige', 'White'], ['Black', 'Mint']], tags: [], coll: 'lifestyle-collection', sold: 350,
    desc: 'Designed around a wider toe box and a plush memory-foam collar. The kind of pair that disappears on a ten-kilometre day.' },
  { name: 'Signal Retro 88', brand: 'Soleverse Origin', image: 'show-12.jpg', dept: 'men', cat: 'Sneakers', price: 1499, mrp: 2499, rating: 4.5, reviews: 401, material: 'Suede', colors: [['Beige', 'Navy'], ['White', 'Coral']], tags: ['new'], coll: 'latest-collections', sold: 300,
    desc: 'An archive silhouette from our 1988 sketchbook, revived in pig suede with a foam collar and a suede-topped insole.' },
  { name: 'Pulse Track Spiked', brand: 'Kinetiq', image: 'shoe-13.jpg', dept: 'men', cat: 'Training Shoes', price: 1799, mrp: 2899, rating: 4.6, reviews: 167, material: 'Knit', colors: [['Black'], ['Mint', 'Black']], tags: [], coll: 'sports-collection', sold: 210,
    desc: 'Track-ready with removable spikes, a stiff forefoot plate and a snug knit collar. Weighs 198g in a UK 8.' },
  { name: 'Atlas Hiker', brand: 'Northpeak', image: 'shoe-14.jpg', dept: 'men', cat: 'Walking Shoes', price: 1899, mrp: 2999, rating: 4.6, reviews: 143, material: 'Suede', colors: [['Brown', 'Black'], ['Beige', 'Brown']], tags: [], coll: 'seasonal-collection', sold: 175,
    desc: 'Suede and ripstop upper, a shock-absorbing EVA frame and 4mm lugs. Built for hill weekends, comfortable enough for the commute.' },
  { name: 'Monolith Chunky Hi', brand: 'Soleverse Studio', image: 'shoe-15.jpg', dept: 'men', cat: 'High Tops', price: 1699, mrp: 2599, rating: 4.4, reviews: 226, material: 'Leather', colors: [['White', 'Black'], ['Beige', 'White']], tags: ['new'], coll: 'trending-collections', sold: 240,
    desc: 'A high-top with a 42mm sculpted sole, leather quarters and heavy topstitching. Loud in the right way.' },
  { name: 'Nimbus Slip-On', brand: 'Soleverse Origin', image: 'form-5.jpg', dept: 'men', cat: 'Casual Shoes', price: 1199, mrp: 1899, rating: 4.1, reviews: 132, material: 'Knit', colors: [['Black', 'Beige']], tags: [], coll: 'lifestyle-collection', sold: 210,
    desc: 'A collapsible-heel slip-on in stretch knit. Machine washable, and it packs flat into a cabin bag.' },

  // -------------------------------------------------------------- women
  { name: 'Bloom Platform Sneaker', brand: 'Soleverse Studio', image: 'girl-1.jpg', dept: 'women', cat: 'Platform Sneakers', price: 1599, mrp: 2599, rating: 4.7, reviews: 1102, material: 'Leather', colors: [['Pink', 'White'], ['White', 'Mint']], tags: ['bestseller', 'new'], coll: 'best-sellers', sold: 1240,
    desc: 'A sculpted 40mm platform sole under a soft leather upper. The padding at the collar means you can genuinely wear it all day.' },
  { name: 'Aura Fashion Runner', brand: 'Bloom Theory', image: 'gilr-2.jpg', dept: 'women', cat: 'Fashion Sneakers', price: 1399, mrp: 2199, rating: 4.5, reviews: 688, material: 'Mesh', colors: [['Lavender', 'White'], ['Pink', 'White']], tags: ['bestseller'], coll: 'seasonal-collection', sold: 760,
    desc: 'Layered mesh with a pearlised overlay and a slim retro midsole. Light enough to travel in, styled enough to wear out.' },
  { name: 'Meadow Everyday', brand: 'Soleverse Studio', image: 'girl-3.jpg', dept: 'women', cat: 'Casual Shoes', price: 1199, mrp: 1799, rating: 4.3, reviews: 402, material: 'Canvas', colors: [['Beige', 'Mint'], ['White', 'Lavender']], tags: [], coll: 'lifestyle-collection', sold: 420,
    desc: 'A low-profile canvas sneaker with a cushioned insole and a soft heel. Cut a touch narrower on the last for a cleaner line.' },
  { name: 'Lumen Running Shoe', brand: 'Kinetiq', image: 'girl-5.jpg', dept: 'women', cat: 'Running Shoes', price: 1399, mrp: 2299, rating: 4.6, reviews: 344, material: 'Knit', colors: [['Mint', 'White'], ['Coral', 'White']], tags: ['new'], coll: 'sports-collection', sold: 380,
    desc: 'A women-specific last with a narrower heel and higher arch. Responsive foam and a breathable knit upper for warm-weather runs.' },
  { name: 'Velvet Court Low', brand: 'Bloom Theory', image: 'girl-6.jpg', dept: 'women', cat: "Women's Sneakers", price: 1399, mrp: 2199, rating: 4.4, reviews: 291, material: 'Suede', colors: [['Lavender', 'White'], ['Beige', 'Coral']], tags: [], coll: 'trending-collections', sold: 330,
    desc: 'Suede court shoe with a rubber cupsole and a metallic eyelet row. Sits neatly between sporty and smart.' },
  { name: 'Petal Slide Sneaker', brand: 'Soleverse Studio', image: 'girl=7.jpg', dept: 'women', cat: 'Lifestyle Sneakers', price: 1299, mrp: 1899, rating: 4.2, reviews: 187, material: 'Knit', colors: [['Pink', 'White'], ['Beige', 'White']], tags: ['new'], coll: 'latest-collections', sold: 240,
    desc: 'A sock-fit lifestyle sneaker with a sculpted heel and a soft-touch lining. Slips on, stays on.' },
  { name: 'Solace Walking Shoe', brand: 'Northpeak', image: 'girl-1.jpg', dept: 'women', cat: 'Walking Shoes', price: 1199, mrp: 1899, rating: 4.3, reviews: 158, material: 'Mesh', colors: [['White', 'Mint'], ['Beige', 'Pink']], tags: [], coll: 'lifestyle-collection', sold: 190,
    desc: 'Arch-supportive walking shoe with a breathable mesh upper and a shock-absorbing heel pod. Built for long days on your feet.' },

  // --------------------------------------------------------------- kids
  { name: 'Playground Strap', brand: 'Soleverse Junior', image: 'kid-3.jpg', dept: 'kids', cat: "Kids' Sneakers", price: 999, mrp: 1699, rating: 4.6, reviews: 522, material: 'Canvas', colors: [['White', 'Red'], ['White', 'Black']], tags: ['bestseller'], coll: 'best-sellers', sold: 830,
    desc: 'Hook-and-loop straps a child can actually manage, a scuff-resistant toe bumper and a flexible sole for growing feet.' },
  { name: 'Sprout Runner Kids', brand: 'Playground Co.', image: 'kid-5.jpg', dept: 'kids', cat: 'Sports Shoes', price: 999, mrp: 1599, rating: 4.4, reviews: 264, material: 'Mesh', colors: [['Coral', 'White'], ['Mint', 'White']], tags: ['new'], coll: 'seasonal-collection', sold: 310,
    desc: 'Lightweight mesh trainer with a cushioned heel and a wide base for stability. Sized generously for school-day socks.' },
  { name: 'Scholars Derby Kids', brand: 'Soleverse Junior', image: 'kid-6.jpg', dept: 'kids', cat: 'School Shoes', price: 899, mrp: 1399, rating: 4.3, reviews: 341, material: 'Leather', colors: [['Black'], ['Brown']], tags: [], coll: 'latest-collections', sold: 400,
    desc: 'A proper school shoe with a padded ankle collar, a wipe-clean leather upper and a stitched rubber sole that survives the bus ride.' },
  { name: 'Pebble Casual Kids', brand: 'Playground Co.', image: 'kid-7.jpg', dept: 'kids', cat: 'Casual Shoes', price: 899, mrp: 1399, rating: 4.2, reviews: 190, material: 'Suede', colors: [['Beige', 'Coral'], ['Navy', 'White']], tags: [], coll: 'lifestyle-collection', sold: 220,
    desc: 'Soft suede casual shoe with an elastic lace and a rear pull tab. Easy-on for little hands.' },
  { name: 'Comet Walk Kids', brand: 'Soleverse Junior', image: 'kid8.jpg', dept: 'kids', cat: 'Walking Shoes', price: 999, mrp: 1499, rating: 4.5, reviews: 143, material: 'Knit', colors: [['Lavender', 'White'], ['Mint', 'White']], tags: ['new'], coll: 'trending-collections', sold: 180,
    desc: 'A flexible first-walker-style shoe in breathable knit, with a wide toe box and a machine-washable upper.' },
];

function specFor(p) {
  return JSON.stringify([
    { label: 'Upper material', value: p.material },
    { label: 'Sole', value: 'Rubber cupsole with EVA midsole' },
    { label: 'Closure', value: p.dept === 'kids' ? 'Hook-and-loop strap' : 'Lace-up' },
    { label: 'Cushioning', value: 'Dual-density foam footbed' },
    { label: 'Care', value: p.material === 'Leather' ? 'Wipe with a dry cloth, condition monthly' : 'Hand wash cold, air dry' },
    { label: 'Country of origin', value: 'India' },
    { label: 'Warranty', value: '90 days against manufacturing defects' },
  ]);
}

function highlightsFor(p) {
  return [
    `${p.material} upper built on the SOLEVERSE ${p.dept} last`,
    'Lightweight cushioning that holds its shape past 500 km',
    'Anti-odour breathable lining',
    'Free 7-day returns and size exchange',
  ].join('\n');
}

async function seedProducts(categoryMap, collectionMap) {
  // Clear catalog content that is fully regenerated by the seed.
  await prisma.wishlistItem.deleteMany({});
  await prisma.cartItem.deleteMany({});
  await prisma.review.deleteMany({});
  await prisma.productSize.deleteMany({});
  await prisma.productColor.deleteMany({});
  await prisma.productImage.deleteMany({});
  await prisma.orderItem.updateMany({ data: { productId: null } }).catch(() => {});
  await prisma.product.deleteMany({});

  const all = [];
  for (const p of products) {
    const sizes = p.dept === 'men' ? MEN_SIZES : p.dept === 'women' ? WOMEN_SIZES : KIDS_SIZES;
    const productImages = [p.image];
    // Pull two extra department-appropriate frames for the gallery.
    const pool = products.filter((o) => o.dept === p.dept && o.image !== p.image).map((o) => o.image);
    for (let i = 0; i < 2; i += 1) {
      const candidate = pool[(products.indexOf(p) * 3 + i) % pool.length];
      if (candidate && !productImages.includes(candidate)) productImages.push(candidate);
    }

    const created = await prisma.product.create({
      data: {
        name: p.name,
        slug: slugify(`${p.name}-${p.dept}`),
        brand: p.brand,
        sku: `SV-${p.dept.slice(0, 2).toUpperCase()}-${String(products.indexOf(p) + 1).padStart(4, '0')}`,
        description: p.desc,
        highlights: highlightsFor(p),
        specifications: specFor(p),
        material: p.material,
        department: p.dept,
        gender: p.dept === 'men' ? 'male' : p.dept === 'women' ? 'female' : 'unisex',
        price: p.price,
        mrp: p.mrp,
        rating: p.rating,
        reviewCount: p.reviews,
        isNew: p.tags.includes('new'),
        isBestseller: p.tags.includes('bestseller'),
        isFeatured: p.tags.length > 0,
        soldCount: p.sold,
        categoryId: categoryMap[`${p.dept}:${p.cat}`] || null,
        collectionId: collectionMap[p.coll] || null,
        images: {
          create: productImages.map((url, i) => ({ url: img(url), alt: `${p.name} view ${i + 1}`, sortOrder: i })),
        },
        sizes: {
          create: sizes.map((size, i) => ({ size, stock: i === 0 && p.tags.includes('new') ? 0 : 4 + ((i * 3 + p.price) % 9) })),
        },
        colors: {
          create: p.colors.map((group) =>
            group.map((name) => ({ name, hex: PALETTE[name] || '#20242A' })),
          ).flat(),
        },
      },
    });
    all.push({ ...p, id: created.id, images: productImages.map(img) });
  }

  // Reserved catalogue entry that custom 3D studio designs are attached to.
  // Kept inactive so it never appears in any public listing.
  await prisma.product.create({
    data: {
      name: 'SOLEVERSE Custom Studio Pair',
      slug: 'soleverse-custom-studio',
      brand: 'Soleverse Studio',
      sku: 'SV-CUSTOM-0001',
      description:
        'Made-to-order pair built in the SOLEVERSE 3D Sneaker Studio. Your chosen upper, laces, sole and logo colours, hand-finished and dispatched in 10-14 days.',
      highlights: 'Made to order\nHand-finished in our Bengaluru atelier\nDispatched in 10-14 days',
      specifications: JSON.stringify([
        { label: 'Build', value: 'Made to order' },
        { label: 'Lead time', value: '10-14 days' },
        { label: 'Returns', value: 'Non-returnable (custom made)' },
      ]),
      material: 'Leather',
      department: 'men',
      price: 1999, mrp: 2999,
      isActive: false,
      sizes: { create: [{ size: 'Custom', stock: 999 }] },
      images: { create: [{ url: img('shoe-15.jpg'), sortOrder: 0, alt: 'SOLEVERSE custom pair' }] },
    },
  });

  // ------------------------------------------------------------- reviews
  const reviewCopy = [
    ['Exactly what the photos promised', 'Fit is true to size. I usually take a UK 8 and the 8 is spot on. Cushioning is soft but not mushy.', 5, 'Riya S.'],
    ['Great for daily wear', 'Been wearing these to work for three weeks. No break-in pain at all, and the colour has not faded.', 5, 'Karan V.'],
    ['Good, slightly narrow', 'Quality is genuinely premium. If you have wide feet, size up half. Otherwise perfect.', 4, 'Meera J.'],
    ['Worth the price', 'Picked these up on offer and they feel like a much more expensive shoe. Sole is grippy on wet tiles.', 5, 'Aditya N.'],
    ['Comfortable but needs socks', 'Heel rubs a bit barefoot for the first two days. After that it is fine and very light.', 4, 'Sneha P.'],
    ['Solid build', 'Stitching is neat, no glue marks. Packaging was good too, arrived in two days.', 4, 'Rahul D.'],
  ];

  for (const p of all) {
    const count = 3;
    for (let i = 0; i < count; i += 1) {
      const [title, body, rating, name] = reviewCopy[(all.indexOf(p) + i) % reviewCopy.length];
      await prisma.review.create({
        data: { productId: p.id, name, title, body, rating, isVerified: true, isApproved: true },
      });
    }
  }

  return all;
}

/* -------------------------------------------------------------------- ads */
const ADS = [
  { title: 'Welcome to SOLEVERSE — Discover Your Perfect Pair.', placement: 'ANNOUNCEMENT', accent: 'lavender', sortOrder: 0 },
  { title: 'Free delivery on eligible orders above ₹1,499.', placement: 'ANNOUNCEMENT', accent: 'mint', sortOrder: 1 },
  { title: 'New Season Collection — explore the Spring / Summer edit.', placement: 'ANNOUNCEMENT', accent: 'peach', sortOrder: 2 },
  { title: 'Exclusive launch offer: extra 10% off with code SOLE10.', placement: 'ANNOUNCEMENT', accent: 'lavender', sortOrder: 3 },
  { title: 'Special collection discounts — up to 45% off premium pairs.', placement: 'ANNOUNCEMENT', accent: 'mint', sortOrder: 4 },

  {
    title: 'FUTURE IN EVERY STEP',
    subtitle: 'Spring / Summer 2026',
    description: 'Engineered cushioning, recycled knits and a silhouette that stays out of your way. The new SOLEVERSE range is built for the long walk home.',
    ctaLabel: 'Shop Now',
    ctaHref: '/men',
    secondaryLabel: 'Explore Collection',
    secondaryHref: '/collections',
    image: '/images/shoe-1.jpg',
    accent: 'lavender',
    placement: 'HERO',
    sortOrder: 0,
  },
  {
    title: 'THE ART OF EVERYDAY SNEAKERS',
    subtitle: 'Lifestyle edit',
    description: 'Quiet palettes, honest materials and shapes that work with everything you already own. This is the pair you reach for first.',
    ctaLabel: 'Shop Now',
    ctaHref: '/women',
    secondaryLabel: 'Explore Collection',
    secondaryHref: '/collections/lifestyle-collection',
    image: '/images/girl-1.jpg',
    accent: 'peach',
    placement: 'HERO',
    sortOrder: 1,
  },
  {
    title: 'NEW SEASON COLLECTION',
    subtitle: 'Just landed',
    description: 'Lighter uppers, brighter accents and a fresh cupsole across the range. Forty-two new pairs, one new last.',
    ctaLabel: 'Shop Now',
    ctaHref: '/collections/seasonal-collection',
    secondaryLabel: 'Explore Collection',
    secondaryHref: '/collections',
    image: '/images/shoe-10.jpg',
    accent: 'mint',
    placement: 'HERO',
    sortOrder: 2,
  },
  {
    title: 'DISCOVER YOUR NEXT MOVE',
    subtitle: 'Performance',
    description: 'Rocker geometry, pressure-mapped outsoles and foams that give back. Train in something that was actually designed for it.',
    ctaLabel: 'Shop Now',
    ctaHref: '/collections/sports-collection',
    secondaryLabel: 'Explore Collection',
    secondaryHref: '/collections',
    image: '/images/shoe-14.jpg',
    accent: 'ivory',
    placement: 'HERO',
    sortOrder: 3,
  },
  {
    title: 'SOLEVERSE EXCLUSIVE EDITION',
    subtitle: 'Limited run · 500 pairs',
    description: 'Hand-burnished leather, numbered insole, cork footbed. Made once, never repeated. Available in the studio only.',
    ctaLabel: 'Shop Now',
    ctaHref: '/collections/premium-sneakers',
    secondaryLabel: 'Explore Collection',
    secondaryHref: '/studio',
    image: '/images/form-2.jpg',
    accent: 'lavender',
    placement: 'HERO',
    sortOrder: 4,
  },

  {
    title: 'Monsoon ready. 30% off walking shoes.',
    subtitle: 'Limited-time promotion',
    description: 'Water-repellent uppers and lugged outsoles — the pairs that handle an Indian monsoon.',
    ctaLabel: 'Shop the edit',
    ctaHref: '/collections/sports-collection',
    image: '/images/shoe-4.jpg',
    accent: 'mint',
    placement: 'PROMO',
    sortOrder: 0,
    endsInDays: 5,
  },
  {
    title: 'Build your own pair',
    subtitle: '3D Sneaker Studio',
    description: 'Choose the upper, laces, sole and logo colour. Preview it in 3D, then we make it.',
    ctaLabel: 'Open the studio',
    ctaHref: '/studio',
    image: '/images/shoe-15.jpg',
    accent: 'peach',
    placement: 'PROMO',
    sortOrder: 1,
  },
];

async function seedAds() {
  await prisma.advertisement.deleteMany({});
  for (const ad of ADS) {
    const { endsInDays, ...rest } = ad;
    const now = new Date();
    await prisma.advertisement.create({
      data: {
        ...rest,
        startAt: new Date(now.getTime() - 7 * 864e5),
        endAt: endsInDays ? new Date(now.getTime() + endsInDays * 864e5) : null,
        isActive: true,
      },
    });
  }
}

/* ---------------------------------------------------------------- coupons */
async function seedCoupons() {
  const coupons = [
    { code: 'SOLE10', description: '10% off your order, up to ₹500', type: 'PERCENT', value: 10, minOrder: 1999, maxDiscount: 500 },
    { code: 'WELCOME300', description: 'Flat ₹300 off your first order', type: 'FLAT', value: 300, minOrder: 2499 },
    { code: 'FREESHIP', description: 'Flat ₹99 off — covers delivery', type: 'FLAT', value: 99, minOrder: 0 },
    { code: 'NEWPAIR20', description: '20% off orders above ₹1,999', type: 'PERCENT', value: 20, minOrder: 1999, maxDiscount: 800 },
  ];
  for (const c of coupons) {
    await prisma.coupon.upsert({ where: { code: c.code }, update: c, create: c });
  }
}

/* --------------------------------------------------------------- settings */
async function seedSettings() {
  const settings = [
    ['store.name', 'SOLEVERSE'],
    ['store.tagline', 'STEP INTO YOUR WORLD.'],
    ['store.supportEmail', 'care@soleverse.in'],
    ['store.supportPhone', '+91 90000 12345'],
    ['store.address', '4th Floor, Design House, Vittal Mallya Road, Bengaluru 560001'],
    ['shipping.freeAbove', '1499'],
    ['shipping.flatFee', '99'],
    ['tax.gstRate', '18'],
    ['returns.windowDays', '7'],
  ];
  for (const [key, value] of settings) {
    await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
}

/* ------------------------------------------------------------------ demo orders */
async function seedOrders(customer, allProducts) {
  const existing = await prisma.order.count();
  if (existing > 0) return;

  const pick = (i) => allProducts[i % allProducts.length];
  const addresses = [
    { fullName: 'Aarav Mehta', line1: '402, Lotus Residency, 12th Road', line2: 'Bandra West', city: 'Mumbai', state: 'Maharashtra', pincode: '400050', phone: '9812345678' },
    { fullName: 'Aarav Mehta', line1: 'B-14, Palm Grove Apartments', line2: 'Indiranagar', city: 'Bengaluru', state: 'Karnataka', pincode: '560038', phone: '9812345678' },
  ];

  const statuses = ['DELIVERED', 'DELIVERED', 'SHIPPED', 'PACKED', 'CONFIRMED'];
  for (let i = 0; i < 6; i += 1) {
    const p1 = pick(i * 2);
    const p2 = pick(i * 2 + 1);
    const items = [
      { p: p1, qty: 1 },
      ...(i % 2 === 0 ? [{ p: p2, qty: 2 }] : []),
    ];
    const subtotal = items.reduce((s, it) => s + it.p.price * it.qty, 0);
    const shippingFee = subtotal >= 1499 ? 0 : 99;
    const total = subtotal + shippingFee;
    const addr = addresses[i % addresses.length];
    const createdAt = new Date(Date.now() - i * 6 * 864e5);

    await prisma.order.create({
      data: {
        orderNumber: `SV${createdAt.getFullYear()}${String(100000 + i * 137)}`,
        userId: customer.id,
        email: customer.email,
        ...addr,
        subtotal,
        discount: 0,
        shippingFee,
        tax: Math.round((total * 18) / 118),
        total,
        paymentMethod: i % 3 === 0 ? 'COD' : 'UPI',
        paymentStatus: i % 3 === 0 ? 'PENDING' : 'PAID',
        status: statuses[i],
        createdAt,
        items: {
          create: items.map((it) => ({
            productId: it.p.id,
            name: it.p.name,
            brand: it.p.brand,
            image: it.p.images[0],
            size: it.p.dept === 'men' ? 'UK 8' : it.p.dept === 'women' ? 'UK 5' : 'UK 12C',
            color: it.p.colors?.[0]?.[0] || null,
            price: it.p.price,
            quantity: it.qty,
          })),
        },
      },
    });
  }
}

async function main() {
  console.log('→ Seeding SOLEVERSE…');
  const { customer } = await seedUsers();
  const categoryMap = await seedCategories();
  const collectionMap = await seedCollections();
  const all = await seedProducts(categoryMap, collectionMap);
  await seedAds();
  await seedCoupons();
  await seedSettings();
  await seedOrders(customer, all);
  console.log(`✓ ${all.length} products, ${COLLECTIONS.length} collections, ${ADS.length} ads seeded.`);
  console.log('  Admin login: ' + (process.env.ADMIN_EMAIL || 'admin@soleverse.in') + ' / ' + (process.env.ADMIN_PASSWORD || 'Admin@12345'));
  console.log('  Demo customer: customer@soleverse.in / Demo@12345');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
