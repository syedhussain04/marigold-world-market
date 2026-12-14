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

// Basic sanity checks so a typo in the data files fails the build loudly.
for (const p of products) {
  if (!deptBySlug[p.dept]) throw new Error(`Product "${p.id}" has unknown department "${p.dept}"`);
  if (typeof p.price !== 'number') throw new Error(`Product "${p.id}" needs a numeric price`);
}
for (const o of offers) {
  if (o.productId && !productById[o.productId]) throw new Error(`Offer "${o.id}" points to unknown product "${o.productId}"`);
}
