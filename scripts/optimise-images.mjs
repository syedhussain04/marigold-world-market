// Converts the shop's own photos into small, responsive AVIF + WebP files.
// 1. Put JPG/PNG photos in src/assets/photos/ (e.g. paneer.jpg)
// 2. Run `npm run images`  →  public/images/paneer-480.avif, paneer-960.webp, …
// 3. Set "image": "paneer" on the product in src/data/products.json
import { readdir, mkdir } from 'node:fs/promises';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const input = 'src/assets/photos';
const output = 'public/images';
await mkdir(output, { recursive: true });
const files = (await readdir(input).catch(() => [])).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
if (!files.length) console.log(`No photos found in ${input}/`);
for (const file of files) {
  const { name } = parse(file);
  for (const width of [480, 960]) {
    const base = sharp(join(input, file)).rotate().resize({ width, height: Math.round(width * 0.75), fit: 'cover' });
    await base.clone().avif({ quality: 50 }).toFile(join(output, `${name}-${width}.avif`));
    await base.clone().webp({ quality: 72 }).toFile(join(output, `${name}-${width}.webp`));
  }
  console.log(`✓ ${file}`);
}
