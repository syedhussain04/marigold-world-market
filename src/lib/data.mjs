// Loads the editable JSON data and derives lookups used by pages.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const load = (name) => JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'));

export const site = load('site');
export const departments = load('departments');
export const products = load('products');
export const offers = load('offers');

export const deptBySlug = Object.fromEntries(departments.map((d) => [d.slug, d]));
export const productById = Object.fromEntries(products.map((p) => [p.id, p]));

export const productsIn = (slug) => products.filter((p) => p.dept === slug);

export const formatPrice = (n) => `£${Number(n).toFixed(2)}`;

export const TAG_LABELS = {
  halal: 'Halal',
  vegan: 'Vegan',
  'gluten-free': 'Gluten-free',
  popular: 'Popular',
  new: 'New'
};

// ---------- Deployment URL ----------
// Never hard-code a domain you don't own. Priority: SITE_URL env var (set it in
// Cloudflare Pages > Settings > Environment variables), then "url" in site.json,
// then Cloudflare's own CF_PAGES_URL (the URL of the current deployment).
// With none of these, URL-dependent tags and the sitemap are left out.
function resolveSiteUrl() {
  const value = (process.env.SITE_URL || site.url || process.env.CF_PAGES_URL || '').trim();
  if (!value) return '';
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error(`Site URL "${value}" is not a valid absolute URL`); }
  if (!/^https?:$/.test(parsed.protocol)) throw new Error(`Site URL "${value}" must start with https://`);
  return parsed.origin;
}
export const siteUrl = resolveSiteUrl();

// ---------- Dates (all shop dates are UK calendar dates, YYYY-MM-DD) ----------
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const ukToday = (now = new Date()) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: site.timezone || 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(now).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};
// "Sun 31 Jan 2027" for an ISO date (calendar maths in UTC avoids clock-change issues).
export const formatDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`)).replace(',', '');

export const hoursSummary = site.hours.length === 7 && site.hours.every((h) => !h.closed) ? 'Open 7 days' : 'See opening hours';

// Offers that have not ended (by UK date) when the site is built. The browser
// also hides offers that end, or haven't started, after the build.
export const offersNotExpired = (today = ukToday()) => offers.filter((o) => o.ends >= today);

// ---------- Basic sanity checks so a typo in the data files fails the build loudly ----------
const dupes = (list, key) => list.map((x) => x[key]).filter((v, i, all) => all.indexOf(v) !== i);
for (const [label, list, key] of [['product id', products, 'id'], ['offer id', offers, 'id'], ['department slug', departments, 'slug']]) {
  const d = dupes(list, key);
  if (d.length) throw new Error(`Duplicate ${label}: ${[...new Set(d)].join(', ')}`);
}
for (const p of products) {
  if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) throw new Error(`Product id "${p.id}" must be lowercase letters, numbers and hyphens`);
  if (!deptBySlug[p.dept]) throw new Error(`Product "${p.id}" has unknown department "${p.dept}"`);
  if (typeof p.price !== 'number') throw new Error(`Product "${p.id}" needs a numeric price`);
}
for (const o of offers) {
  if (o.productId && !productById[o.productId]) throw new Error(`Offer "${o.id}" points to unknown product "${o.productId}"`);
  if (!ISO_DATE.test(o.starts || '') || !ISO_DATE.test(o.ends || '')) throw new Error(`Offer "${o.id}" needs "starts" and "ends" dates as YYYY-MM-DD`);
  if (o.starts > o.ends) throw new Error(`Offer "${o.id}" ends before it starts`);
  if (o.multibuy) {
    const { quantity, price } = o.multibuy;
    if (!o.productId) throw new Error(`Offer "${o.id}" has a multibuy but no productId`);
    if (!Number.isInteger(quantity) || quantity < 2 || typeof price !== 'number' || price <= 0) throw new Error(`Offer "${o.id}" multibuy needs an integer quantity ≥ 2 and a positive price`);
    if (price >= productById[o.productId].price * quantity) throw new Error(`Offer "${o.id}" multibuy price is not a saving`);
  }
}
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const checkHours = (h, where) => {
  if (h.closed) return;
  if (!HHMM.test(h.open || '') || !HHMM.test(h.close || '')) throw new Error(`${where}: "open" and "close" must be HH:MM, or set "closed": true`);
  if (h.open >= h.close) throw new Error(`${where}: closing time must be after opening time (overnight hours are not supported)`);
};
for (const h of site.hours) {
  if (!DAY_NAMES.includes(h.day)) throw new Error(`Opening hours: unknown day "${h.day}"`);
  checkHours(h, `Opening hours for ${h.day}`);
}
if (dupes(site.hours, 'day').length) throw new Error('Opening hours list a day twice');
for (const e of site.hoursExceptions || []) {
  if (!ISO_DATE.test(e.date || '')) throw new Error(`Opening-hours exception "${e.label || '?'}" needs a YYYY-MM-DD date`);
  checkHours(e, `Opening-hours exception ${e.date}`);
}
if (dupes(site.hoursExceptions || [], 'date').length) throw new Error('Opening-hours exceptions list a date twice');
