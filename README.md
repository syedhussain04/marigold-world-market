# Marigold World Market: grocery website portfolio demo

A mobile-first website for a **fictional** independent world-foods grocer. It shows how an outdated local shop website can become fast, searchable and easy to order from.

> **Portfolio demonstration.** Marigold World Market is not a real business. All prices, offers, stock, the address and the contact details are fictional. Phone and WhatsApp numbers use Ofcom's reserved drama ranges (01632 960xxx, 07700 900xxx), and email uses the reserved `example.com` domain. Every page carries a demo banner and is set to `noindex`.

## Features

- Homepage with hero, departments, current offers, popular products, ordering steps, hours and location
- **Shop** with instant search, dietary filters (halal, vegan, gluten-free, on offer), sorting, and search kept in the URL (`/shop/?q=paneer&tag=vegan`)
- 8 department pages, each on its own URL (crawlable page structure, but kept out of search engines while `noindex` is on; see SEO below)
- **WhatsApp ordering**: add products to a list (saved on the device), choose a collection date and slot (only slots inside opening hours and after the 2-hour lead time, rebuilt every time the list opens and re-checked on send), then send a ready-made WhatsApp message with the full date, or copy it
- **Multibuy pricing**: an offer with `multibuy` (e.g. parathas 2 for £5) is applied in the list total and named in the WhatsApp message, only for its own product and only while the offer runs
- Live **"Open now / closes at"** status and today's row highlighted, calculated in UK time (GMT/BST), with closed days and date-specific holiday hours
- **Dated offers**: each offer has a start and end date, shows "Ends Sun 31 Jan 2027" (or a countdown in its final week) and disappears outside its dates
- About, Visit (hours, holiday hours, directions), Contact (see below), 404
- Sticky mobile action bar (Call, WhatsApp, Directions, My list), mobile menu, responsive footer
- SEO-ready: titles, descriptions, `GroceryStore` JSON-LD, and (once the real site URL is set) canonical URLs, Open Graph URL/image and a sitemap
- Accessibility: skip link, landmarks, labelled controls, keyboard support, visible focus, AA colour contrast, reduced-motion support, one live region for status messages
- Performance: the homepage's HTML + CSS + JS is about 30 KB gzipped (29.7 KB measured on 14 Dec 2026; 161 KB uncompressed). No web fonts, no frameworks at runtime, inline SVG artwork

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
  test-regressions.mjs  regression tests for the post-audit fixes (frozen clock)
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
- **Offers:** `src/data/offers.json`. Each offer links to a product by `productId` and needs `starts` and `ends` as UK dates (`YYYY-MM-DD`, inclusive). Optional `"multibuy": { "quantity": 2, "price": 5 }` prices complete groups of that product. Offers that have ended are left out of the build (with a warning), and the browser hides any offer outside its dates. **The demo offers end on 31 Jan 2027: move the dates forward before showing the site after that**, or the offers sections show "No demo offers are running right now".
- **Shop details, hours, collection slots, menu:** `src/data/site.json`. A closed weekday is `{ "day": "Sunday", "closed": true }`. Bank holidays and one-off changes go in `hoursExceptions`, for example `{ "date": "2026-12-25", "label": "Christmas Day", "closed": true }` or with `open`/`close`. Opening hours that run past midnight aren't supported.

The build checks the data and fails with a clear message for: duplicate product ids, offer ids or department slugs; a product in a missing department; an offer pointing to a missing product; missing or reversed offer dates; a multibuy that isn't a saving; badly formatted hours.

## Contact form

The contact form does not send anything and needs no server. When the visitor presses **Open email to send**, the browser opens their own email app (a `mailto:` link) with the shop's address (`email` in `site.json`), the topic as the subject and their message filled in; they then press Send there. The page explains this and offers a **Copy email address** button for visitors without an email app (common on shared or work computers). To receive messages without the visitor's email app, you'd need a form service or a small server function, which this demo deliberately avoids.

### Real photos

1. Put JPG or PNG photos in `src/assets/photos/` (for example `paneer.jpg`).
2. Run `npm run images` to create 480 px and 960 px AVIF and WebP files in `public/images/`.
3. Add `"image": "paneer"` to that product. The card then uses a responsive, lazy-loaded `<picture>` instead of the illustration.

## Test

Playwright is already a dev dependency, so `npm install` installs it. It doesn't download a browser by itself, so once per machine run:

```bash
npx playwright install chromium     # or set CHROME_PATH=/path/to/chrome instead
npm run build && npm test           # runs test.mjs, then test-regressions.mjs
```

The test checks:

- all 15 pages at 390 px (mobile) and 1440 px (desktop)
- internal links, console errors
- headings, labels, alt text, duplicate IDs, AA contrast, touch-target size, horizontal overflow
- search, filters, sorting, the list and WhatsApp message, the mobile menu and contact validation
- load time, layout shift and page weight (raw and gzipped) on a throttled phone

`test-regressions.mjs` freezes the browser clock to check the post-audit fixes: mobile-menu reachability at 320×640, 360×640 and 390×844; paratha pricing for 1–4 packs; offers before, during and after their dates; WhatsApp collection dates across GMT/BST; expired slots on a page left open; closed days and holiday hours; contact-form feedback; accessible names; data validation; URL/canonical/sitemap output; the Content-Security-Policy; overflow at 320 px.

Screenshots go to `test-results/`. The local preview server applies `dist/_headers`, so the CSP is exercised during tests.

## Deploy free on Cloudflare Pages

**Option A: from GitHub (rebuilds on every push)**

1. Push this folder to a GitHub repository.
2. In Cloudflare, go to **Workers & Pages → Create → Pages → Connect to Git**, then pick the repo.
3. Use these settings:
   - Framework preset: None
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment variable: `NODE_VERSION = 22` (a `.node-version` file is also included)
   - Environment variable: `SITE_URL = https://<your-project>.pages.dev` (your real address; see below)
4. Deploy. The site gets a free `*.pages.dev` address.

**Option B: direct upload, no Git**

Run `npm run build`, then `npx wrangler pages deploy dist`. You'll need to log in to Cloudflare.

### Site URL and search engines

The project never hard-codes a domain. The build takes the address from `SITE_URL`, then `url` in `site.json` (empty by default), then Cloudflare's own `CF_PAGES_URL` (the address of that particular deployment). With an address, pages get canonical and Open Graph URL/image tags and a `sitemap.xml` is written. Without one (e.g. a local build) those are left out, never pointed at someone else's domain. The 404 page never has a canonical.

This demo stays out of search engines: `"noindex": true` in `site.json` adds a `noindex` meta tag, an `X-Robots-Tag` header and a `Disallow: /` robots.txt. For a real client site, set `"noindex": false` and `SITE_URL` to their domain.

### Headers

`dist/_headers` sets long caching for hashed assets and, on every page: a Content-Security-Policy (only this site's own scripts, styles and images; inline *style attributes* are allowed for the card tints), `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Cross-Origin-Opener-Policy`, `Permissions-Policy` and `X-Robots-Tag: noindex`. Check them on the live site with your browser's developer tools (Network → the page → Response headers) after the first deploy.

### Lockfile

There is no `package-lock.json` yet: the project was built in a workspace without access to the npm registry, and a lockfile made there would miss the macOS/Windows builds of `esbuild` and `sharp`. On your own computer run `npm install` once and commit the `package-lock.json` it creates, so Cloudflare installs exactly the versions you tested.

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
