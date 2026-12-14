// Static site build: renders pages to dist/, compiles Tailwind, bundles JS,
// and writes SEO files. Run with `npm run build`.
import { readFile, writeFile, mkdir, rm, cp, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'tailwindcss';
import * as esbuild from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const dist = join(root, 'dist');
const require = createRequire(import.meta.url);
const started = Date.now();

const hash = (content) => createHash('sha256').update(content).digest('hex').slice(0, 10);

async function walk(dir) {
  const out = [];
  for (const name of await readdir(dir)) {
    const full = join(dir, name);
    if ((await stat(full)).isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

// ---------- CSS (Tailwind v4, no CLI needed) ----------
async function buildCss() {
  const entry = join(src, 'styles', 'main.css');
  const compiler = await compile(await readFile(entry, 'utf8'), {
    base: dirname(entry),
    loadStylesheet: async (id, base) => {
      const path = id === 'tailwindcss' ? require.resolve('tailwindcss/index.css') : require.resolve(id, { paths: [base] });
      return { path, base: dirname(path), content: await readFile(path, 'utf8') };
    }
  });
  // Collect class-name candidates from every source file.
  const candidates = new Set();
  for (const file of await walk(src)) {
    if (!/\.(mjs|js|json|css)$/.test(file)) continue;
    const text = await readFile(file, 'utf8');
    for (const token of text.split(/[\s"'`<>{}\\;]+/)) if (token) candidates.add(token);
  }
  const css = compiler.build([...candidates]);
  const { code } = await esbuild.transform(css, { loader: 'css', minify: true, target: ['chrome100', 'safari15', 'firefox100'] });
  return code;
}

// ---------- JS ----------
async function buildJs() {
  const result = await esbuild.build({
    entryPoints: [join(src, 'scripts', 'main.js')],
    bundle: true, minify: true, format: 'esm', target: ['es2020'], write: false, legalComments: 'none'
  });
  return result.outputFiles[0].text;
}

// ---------- HTML ----------
const tidyHtml = (s) => s.replace(/\n\s+/g, '\n').replace(/\n{2,}/g, '\n');

async function buildPages(assets) {
  const { Base } = await import('../src/layouts/Base.mjs');
  const modules = ['home', 'shop', 'info'];
  const pages = [];
  for (const m of modules) pages.push(...(await import(`../src/pages/${m}.mjs`)).default());
  for (const page of pages) {
    const out = page.file ? join(dist, page.file) : join(dist, page.path, 'index.html');
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, tidyHtml(String(Base({ ...page, assets }))));
  }
  return pages;
}

// ---------- Images (favicon, social image) ----------
async function buildImages() {
  const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#14532d"/><g fill="#f2a81d">${Array.from({ length: 8 }, (_, i) => `<ellipse cx="20" cy="10.5" rx="4" ry="7" transform="rotate(${i * 45} 20 20)"/>`).join('')}</g><circle cx="20" cy="20" r="5" fill="#b45309"/></svg>`;
  await writeFile(join(dist, 'favicon.svg'), favicon);
  let sharp;
  try { sharp = (await import('sharp')).default; } catch { console.warn('  sharp not installed: skipping PNG icons'); return; }
  await sharp(Buffer.from(favicon)).resize(180, 180).png().toFile(join(dist, 'apple-touch-icon.png'));
  const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="#fbf7ef"/><circle cx="1050" cy="80" r="260" fill="#fde08a" opacity=".6"/>
    <rect x="70" y="70" width="1060" height="490" rx="48" fill="#14532d"/>
    <g transform="translate(130 150) scale(3.2)">${favicon.replace(/<\/?svg[^>]*>/g, '')}</g>
    <text x="300" y="250" font-family="Georgia, serif" font-size="78" font-weight="700" fill="#fff">Marigold World Market</text>
    <text x="300" y="320" font-family="Arial, sans-serif" font-size="34" fill="#d3e9db">Halal butchery · fresh produce · world foods</text>
    <text x="300" y="460" font-family="Arial, sans-serif" font-size="28" fill="#fbcd55">Portfolio demonstration · fictional business</text></svg>`;
  await sharp(Buffer.from(og)).png().toFile(join(dist, 'og-image.png'));
}

// ---------- SEO & hosting files ----------
async function buildMeta(pages) {
  const { site } = await import('../src/lib/data.mjs');
  const urls = pages.filter((p) => !p.file).map((p) => `<url><loc>${new URL(p.path, site.url).href}</loc></url>`).join('');
  await writeFile(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  await writeFile(join(dist, 'robots.txt'), site.noindex
    ? '# Portfolio demo: keep out of search engines\nUser-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nSitemap: ${new URL('/sitemap.xml', site.url).href}\n`);
  // Cloudflare Pages headers: long cache for hashed assets, security headers everywhere.
  await writeFile(join(dist, '_headers'), [
    '/assets/*', '  Cache-Control: public, max-age=31536000, immutable', '',
    '/*', '  X-Content-Type-Options: nosniff', '  Referrer-Policy: strict-origin-when-cross-origin',
    '  X-Frame-Options: SAMEORIGIN', '  Permissions-Policy: geolocation=(), camera=(), microphone=()',
    ...(site.noindex ? ['  X-Robots-Tag: noindex, nofollow'] : []), ''
  ].join('\n'));
}

// ---------- Run ----------
await rm(dist, { recursive: true, force: true });
await mkdir(join(dist, 'assets'), { recursive: true });
const [css, js] = await Promise.all([buildCss(), buildJs()]);
const assets = { css: `/assets/site.${hash(css)}.css`, js: `/assets/main.${hash(js)}.js` };
await writeFile(join(dist, assets.css), css);
await writeFile(join(dist, assets.js), js);
const pages = await buildPages(assets);
if (existsSync(join(root, 'public'))) await cp(join(root, 'public'), dist, { recursive: true });
await buildImages();
await buildMeta(pages);
const files = await walk(dist);
console.log(`Built ${pages.length} pages, CSS ${(css.length / 1024).toFixed(1)} KB, JS ${(js.length / 1024).toFixed(1)} KB, ${files.length} files in ${Date.now() - started} ms → ${relative(process.cwd(), dist) || 'dist'}/`);
