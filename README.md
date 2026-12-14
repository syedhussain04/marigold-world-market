# Marigold World Market: grocery website portfolio demo

A mobile-first website for a **fictional** independent world-foods grocer. It shows how an outdated local shop website can become fast, searchable and easy to order from.

> **Portfolio demonstration.** Marigold World Market is not a real business. All prices, offers, stock, the address and the contact details are fictional. Phone and WhatsApp numbers use Ofcom's reserved drama ranges (01632 960xxx, 07700 900xxx), and email uses the reserved `example.com` domain. Every page carries a demo banner and is set to `noindex`.

## Features

- Homepage with hero, departments, weekly offers, popular products, ordering steps, hours and location
- **Shop** with instant search, dietary filters (halal, vegan, gluten-free, on offer), sorting, and search kept in the URL (`/shop/?q=paneer&tag=vegan`)
- 8 department pages, each its own indexable URL
- **WhatsApp ordering**: add products to a list (saved on the device), choose a collection day and slot (only slots inside opening hours and after the lead time), then send a ready-made WhatsApp message or copy it
- Live **"Open now / closes at"** status and today's row highlighted, calculated in UK time
- Weekly-offer countdowns, About, Visit (hours and directions), Contact (form opens the email app, no server needed), 404
- Sticky mobile action bar (Call, WhatsApp, Directions, My list), mobile menu, responsive footer
- SEO: titles, descriptions, canonical URLs, Open Graph image, `GroceryStore` JSON-LD, sitemap, robots
- Accessibility: skip link, landmarks, labelled controls, keyboard support, visible focus, AA colour contrast, reduced-motion support
- Performance: about 65 KB to load the homepage (HTML + CSS + JS), no web fonts, no frameworks at runtime, inline SVG artwork

## Project structure

```
src/
  data/          site.json · departments.json · products.json · offers.json   ← edit content here
  components/    Chrome (header/footer/mobile bar/list drawer), Cards, Store, Art (SVG), Icons
  layouts/       Base.mjs: <head>, SEO, structured data
  pages/         home.mjs · shop.mjs (shop + department pages) · info.mjs (offers, order, about, visit, contact, 404)
  scripts/       main.js: browser code (search, list, WhatsApp, hours, countdowns)
  styles/        main.css: Tailwind v4 theme and components
  assets/photos/ drop real product photos here (see below)
scripts/
  build.mjs      static build → dist/
  serve.mjs      local preview server
  test.mjs       automated QA (Playwright)
  optimise-images.mjs   photos → responsive AVIF/WebP
```

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # build + preview at http://localhost:4321
```

Other commands: `npm run build` (writes `dist/`) and `npm run preview` (serves an existing build).

## Edit content

- **Products:** `src/data/products.json`. Each product has `id`, `name`, `dept`, `price`, optional `was` (old price), `unit`, `tags`, `desc` and `art` (illustration type and two colours).
- **Offers:** `src/data/offers.json`. Each offer links to a product by `productId`.
- **Shop details, hours, collection slots, menu:** `src/data/site.json`.

The build checks the data and fails with a clear message if a product points to a missing department, or an offer to a missing product.

### Real photos

1. Put JPG or PNG photos in `src/assets/photos/` (for example `paneer.jpg`).
2. Run `npm run images` to create 480 px and 960 px AVIF and WebP files in `public/images/`.
3. Add `"image": "paneer"` to that product. The card then uses a responsive, lazy-loaded `<picture>` instead of the illustration.

## Test

```bash
npm i -D playwright && npx playwright install chromium
npm run build && npm test
```

The test checks:

- all 15 pages at 390 px (mobile) and 1440 px (desktop)
- internal links, console errors
- headings, labels, alt text, duplicate IDs, AA contrast, touch-target size, horizontal overflow
- search, filters, sorting, the list and WhatsApp message, the mobile menu and contact validation
- load time and layout shift on a throttled phone

Screenshots go to `test-results/`.

## Deploy free on Cloudflare Pages

**Option A: from GitHub (rebuilds on every push)**

1. Push this folder to a GitHub repository.
2. In Cloudflare, go to **Workers & Pages → Create → Pages → Connect to Git**, then pick the repo.
3. Use these settings:
   - Framework preset: None
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment variable: `NODE_VERSION = 22` (a `.node-version` file is also included)
4. Deploy. The site gets a free `*.pages.dev` address.

**Option B: direct upload, no Git**

Run `npm run build`, then `npx wrangler pages deploy dist`. You'll need to log in to Cloudflare.

`dist/_headers` sets long caching for hashed assets, security headers and `X-Robots-Tag: noindex`. Before using this for a real client, set `"noindex": false` and update `url` in `site.json`.

## Porting to Astro

This was built without Astro because the build workspace couldn't install npm packages. The structure maps one-to-one:

| Here | Astro |
| --- | --- |
| `src/layouts/Base.mjs` | `src/layouts/Base.astro` |
| `src/components/*.mjs` (one function per component) | `src/components/*.astro` |
| `src/pages/shop.mjs` (department loop) | `src/pages/shop/[slug].astro` with `getStaticPaths()` |
| `src/data/*.json` | same files, imported directly |
| `src/scripts/main.js` | `<script>` in the Base layout (unchanged) |
| `src/styles/main.css` | same file, via `@tailwindcss/vite` |

The `html` template literals become Astro markup almost line for line.
