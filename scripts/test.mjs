// Automated QA with Playwright: every page on mobile and desktop, internal
// links, console errors, accessibility basics, interactions and performance.
// Usage: npm run build && npm test   (after `npm install`, run `npx playwright install chromium` once,
// or set CHROME_PATH to an installed Chrome/Chromium.)
import { spawn } from 'node:child_process';
import { mkdir, readdir, readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { chromium } from 'playwright';

const PORT = 4399;
const BASE = `http://localhost:${PORT}`;
const shots = new URL('../test-results/', import.meta.url).pathname;
await mkdir(shots, { recursive: true });

const server = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));

async function listPages(dir = 'dist', prefix = '/') {
  const out = [];
  for (const name of await readdir(dir)) {
    const full = join(dir, name);
    if ((await stat(full)).isDirectory() && name !== 'assets') out.push(...(await listPages(full, `${prefix}${name}/`)));
    else if (name === 'index.html') out.push(prefix);
  }
  return out;
}
const pages = (await listPages()).sort();

const problems = [];
const fail = (where, msg) => problems.push(`${where}: ${msg}`);
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

const VIEWPORTS = {
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  desktop: { viewport: { width: 1440, height: 900 } }
};

// Runs inside the page: accessibility basics.
const a11yAudit = () => {
  const issues = [];
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const name = (el) => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('title') || '').trim();
  if (document.documentElement.lang !== 'en-GB') issues.push('html lang missing');
  const h1s = [...document.querySelectorAll('h1')];
  if (h1s.length !== 1) issues.push(`expected 1 h1, found ${h1s.length}`);
  let last = 0;
  for (const h of document.querySelectorAll('main h1, main h2, main h3, main h4')) {
    const level = Number(h.tagName[1]);
    if (last && level > last + 1) issues.push(`heading skips from h${last} to h${level}: "${h.textContent.trim().slice(0, 40)}"`);
    last = level;
  }
  for (const el of document.querySelectorAll('a, button')) if (!name(el)) issues.push(`unnamed ${el.tagName.toLowerCase()} ${el.outerHTML.slice(0, 80)}`);
  for (const el of document.querySelectorAll('input:not([type=hidden]), select, textarea')) {
    const labelled = el.labels?.length || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
    if (!labelled) issues.push(`unlabelled field #${el.id || el.name}`);
  }
  for (const img of document.querySelectorAll('img')) if (!img.hasAttribute('alt')) issues.push(`img without alt ${img.src}`);
  for (const svg of document.querySelectorAll('svg[role="img"]')) if (!svg.getAttribute('aria-label')) issues.push('svg role=img without label');
  const ids = {}; for (const el of document.querySelectorAll('[id]')) ids[el.id] = (ids[el.id] || 0) + 1;
  for (const [id, n] of Object.entries(ids)) if (n > 1) issues.push(`duplicate id "${id}"`);
  // Contrast (WCAG AA) for visible text nodes.
  // Convert any CSS colour (incl. Tailwind v4's oklch) to RGBA via canvas.
  const cvs = document.createElement('canvas'); cvs.width = cvs.height = 1;
  const ctx = cvs.getContext('2d', { willReadFrequently: true });
  const parse = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (el) => {
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage !== 'none') return null; // gradients/images: skip
      const c = parse(s.backgroundColor);
      if (c[3] > 0.9) return c;
    }
    return [255, 255, 255];
  };
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    if (!walker.currentNode.textContent.trim() || seen.has(el) || !visible(el) || el.closest('.sr-only, svg, [hidden], script, [aria-hidden="true"]')) continue;
    seen.add(el);
    const s = getComputedStyle(el);
    const fg = parse(s.color); const bg = bgOf(el);
    if (!bg || fg[3] < 0.99) continue;
    const ratio = (Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05);
    const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && Number(s.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) issues.push(`contrast ${ratio.toFixed(2)} "${walker.currentNode.textContent.trim().slice(0, 30)}"`);
  }
  // Touch targets (WCAG 2.2 minimum 24×24).
  for (const el of document.querySelectorAll('a, button, input, select, summary')) {
    if (!visible(el) || el.matches('.sr-only') || el.closest('p, li.text-sm, address, nav[aria-label="Breadcrumb"], .footer-list, footer p')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 24) issues.push(`small target ${Math.round(r.width)}×${Math.round(r.height)} "${name(el).slice(0, 30)}"`);
  }
  // Horizontal overflow.
  if (document.documentElement.scrollWidth > innerWidth + 1) issues.push(`horizontal overflow ${document.documentElement.scrollWidth}px > ${innerWidth}px`);
  return issues;
};

const internalLinks = new Set();
for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  const context = await browser.newContext(vp);
  for (const path of pages) {
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    const res = await page.goto(BASE + path, { waitUntil: 'networkidle' });
    if (res.status() !== 200) fail(`${vpName} ${path}`, `status ${res.status()}`);
    errors.forEach((e) => fail(`${vpName} ${path}`, `console: ${e}`));
    (await page.evaluate(a11yAudit)).forEach((i) => fail(`${vpName} ${path}`, i));
    for (const href of await page.$$eval('a[href^="/"]', (as) => as.map((a) => a.getAttribute('href')))) internalLinks.add(href.split('?')[0].split('#')[0]);
    if (['/', '/shop/', '/offers/'].includes(path)) await page.screenshot({ path: `${shots}${vpName}${path.replace(/\//g, '_') || '_'}.png`, fullPage: true });
    await page.close();
  }
  await context.close();
}

// Every internal link resolves.
for (const href of internalLinks) {
  const r = await fetch(BASE + href);
  if (r.status !== 200) fail('links', `${href} → ${r.status}`);
}

// Interactions (mobile).
{
  const context = await browser.newContext({ ...VIEWPORTS.mobile });
  const page = await context.newPage();
  await page.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
  await page.goto(`${BASE}/shop/?q=paneer`);
  const visibleCount = () => page.$$eval('[data-product]', (c) => c.filter((x) => !x.hidden).length);
  if ((await visibleCount()) !== 1) fail('search', `?q=paneer should show 1 product, shows ${await visibleCount()}`);
  await page.fill('#shop-q', '');
  await page.waitForTimeout(250);
  await page.locator('label.toggle-chip:has-text("Vegan")').click();
  await page.waitForTimeout(100);
  const veganOk = await page.$$eval('[data-product]', (c) => c.filter((x) => !x.hidden).every((x) => x.dataset.tags.includes('vegan')));
  if (!veganOk) fail('filter', 'vegan filter shows non-vegan products');
  if (!page.url().includes('tag=vegan')) fail('filter', 'URL not updated with filter');
  await page.selectOption('[data-shop-sort]', 'price-asc');
  const prices = await page.$$eval('[data-product]', (c) => c.filter((x) => !x.hidden).map((x) => Number(x.dataset.price)));
  if (prices.some((p, i) => i && p < prices[i - 1])) fail('sort', 'price-asc not ascending');
  await page.fill('#shop-q', 'zzzz');
  await page.waitForTimeout(250);
  if (await page.locator('[data-no-results]').isHidden()) fail('search', 'no-results message not shown');

  await page.goto(`${BASE}/`);
  const addButtons = page.locator('[data-product] [data-add]');
  await addButtons.nth(0).click();
  await addButtons.nth(0).click();
  await addButtons.nth(1).click();
  const badge = await page.locator('nav[aria-label="Quick actions"] [data-basket-count]').textContent();
  if (badge !== '3') fail('basket', `badge should be 3, is ${badge}`);
  await page.locator('nav[aria-label="Quick actions"] [data-basket-open]').click();
  if (!(await page.locator('#basket').evaluate((d) => d.open))) fail('basket', 'drawer did not open');
  await page.screenshot({ path: `${shots}mobile_basket.png` });
  await page.locator('#basket [data-inc]').first().click();
  await page.fill('#order-name', 'Test Customer');
  await page.locator('#basket button[type=submit]').click();
  const opened = await page.evaluate(() => window.__opened[0] || '');
  const msg = decodeURIComponent(opened.split('text=')[1] || '');
  if (!opened.startsWith('https://wa.me/447700900123')) fail('whatsapp', `unexpected URL ${opened.slice(0, 60)}`);
  if (!msg.includes('3 × ') || !msg.includes('Test Customer')) fail('whatsapp', `message missing details: ${msg}`);
  await page.keyboard.press('Escape');
  await page.reload();
  const persisted = await page.locator('nav[aria-label="Quick actions"] [data-basket-count]').textContent();
  if (persisted !== '4') fail('basket', `list not saved across reloads (badge ${persisted})`);

  await page.locator('[data-menu-toggle]').click();
  if (await page.locator('#mobile-menu').isHidden()) fail('menu', 'mobile menu did not open');
  if ((await page.locator('[data-menu-toggle]').getAttribute('aria-expanded')) !== 'true') fail('menu', 'aria-expanded not updated');
  await page.keyboard.press('Escape');
  if (await page.locator('#mobile-menu').isVisible()) fail('menu', 'Escape did not close menu');

  await page.goto(`${BASE}/contact/`);
  await page.locator('[data-contact-form] button[type=submit]').click();
  if (await page.locator('[data-form-error]').isHidden()) fail('contact', 'validation message not shown');
  await context.close();
}

// Performance: home and shop on throttled mobile (4× CPU, ~1.6 Mbps, 150 ms RTT).
const perf = [];
for (const path of ['/', '/shop/']) {
  const context = await browser.newContext({ ...VIEWPORTS.mobile });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(BASE + path, { waitUntil: 'load' });
  // Page weight: every same-origin file the page loaded, measured from dist/ on disk
  // (raw and gzip -9). The preview server doesn't compress, Cloudflare does.
  const loaded = await page.evaluate(() => [location.pathname, ...performance.getEntriesByType('resource').map((e) => new URL(e.name).pathname)]);
  let raw = 0; let gz = 0;
  for (const p of new Set(loaded)) {
    const file = join('dist', p.endsWith('/') ? `${p}index.html` : p);
    try { const buf = await readFile(file); raw += buf.length; gz += gzipSync(buf, { level: 9 }).length; } catch { fail(`perf ${path}`, `could not size ${p}`); }
  }
  const lcp = await page.evaluate(() => new Promise((resolve) => {
    let v = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) v = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    setTimeout(() => resolve(v), 1500);
  }));
  const cls = await page.evaluate(() => new Promise((resolve) => {
    let v = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) v += e.value; }).observe({ type: 'layout-shift', buffered: true });
    setTimeout(() => resolve(v), 500);
  }));
  perf.push({ path, lcpMs: Math.round(lcp), cls: Number(cls.toFixed(3)), rawKB: Number((raw / 1024).toFixed(1)), gzipKB: Number((gz / 1024).toFixed(1)) });
  if (lcp > 2500) fail(`perf ${path}`, `LCP ${Math.round(lcp)} ms > 2500 ms`);
  if (cls > 0.1) fail(`perf ${path}`, `CLS ${cls.toFixed(3)} > 0.1`);
  await context.close();
}

await browser.close();
server.kill();
console.log(`Checked ${pages.length} pages × 2 viewports, ${internalLinks.size} internal links.`);
console.table(perf);
if (problems.length) {
  const uniq = {}; for (const p of problems) { const key = p.replace(/^(mobile|desktop) \/\S*: /, ''); (uniq[key] ||= []).push(p.split(':')[0]); }
  console.log(`\n${problems.length} problem(s), ${Object.keys(uniq).length} unique:`);
  for (const [k, where] of Object.entries(uniq)) console.log(` - ${k}  [${where.length}× e.g. ${where[0]}]`);
  process.exit(1);
}
console.log('All checks passed. Screenshots in test-results/');
