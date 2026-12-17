// Regression tests for the issues fixed after the technical audit (Dec 2026).
// Each block names the issue it guards. Uses a frozen browser clock, so results
// don't depend on today's date.
// Usage: npm run build && npm run test:regressions   (CHROME_PATH optional, as for npm test)
import { spawn, spawnSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, symlink, writeFile, readdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('..', import.meta.url));
const PORT = 4398;
const BASE = `http://localhost:${PORT}`;
const results = [];
const check = (group, name, ok, detail = '') => results.push({ group, name, ok: Boolean(ok), detail: ok ? '' : String(detail).slice(0, 300) });

const server = spawn(process.execPath, ['scripts/serve.mjs'], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

const SIZES = { '320x640': [320, 640], '360x640': [360, 640], '390x844': [390, 844] };
const mobile = (w = 390, h = 844) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

// A page with a frozen clock (ISO time in UTC), window.open captured, errors collected.
async function openAt(iso, path = '/', opts = mobile()) {
  const context = await browser.newContext(opts);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
  await page.clock.install({ time: new Date(iso) });
  await page.clock.pauseAt(new Date(iso));
  await page.goto(BASE + path);
  return { page, context, errors };
}
const setList = (page, list) => page.evaluate((l) => localStorage.setItem('marigold-list-v1', JSON.stringify(l)), list);
const openDrawer = (page) => page.locator('nav[aria-label="Quick actions"] [data-basket-open]').click();
async function sendAndRead(page, name = 'Test') {
  await page.fill('#order-name', name);
  await page.evaluate(() => { window.__opened = []; });
  await page.locator('#basket button[type=submit]').click();
  const url = await page.evaluate(() => window.__opened[0] || '');
  return url ? decodeURIComponent(url.split('text=')[1]) : '';
}

// ---------- 1. Mobile menu reachable on short screens ----------
for (const [label, [w, h]] of Object.entries(SIZES)) {
  for (const startScroll of [0, 400]) {
    const { page, context } = await openAt('2026-12-14T12:00:00Z', '/', mobile(w, h));
    await page.evaluate((y) => window.scrollTo(0, y), startScroll);
    await page.locator('[data-menu-toggle]').click();
    const targets = await page.$$eval('#mobile-menu a', (as) => as.map((a) => a.getAttribute('href')));
    let unreachable = [];
    for (const href of targets) {
      const ok = await page.evaluate((hr) => {
        const a = document.querySelector(`#mobile-menu a[href="${hr}"]`);
        a.scrollIntoView({ block: 'nearest' });
        const r = a.getBoundingClientRect();
        if (r.bottom > innerHeight + 0.5 || r.top < 0) return false;
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return Boolean(hit && (hit === a || a.contains(hit)));
      }, href);
      if (!ok) unreachable.push(href);
    }
    check('1 menu', `${label} scrollY=${startScroll}: all ${targets.length} menu links visible and on top`, unreachable.length === 0, unreachable.join(', '));
    const last = targets.at(-1);
    await page.locator(`#mobile-menu a[href="${last}"]`).tap();
    await page.waitForURL(`**${last}`);
    check('1 menu', `${label} scrollY=${startScroll}: tapping last link (${last}) navigates`, new URL(page.url()).pathname === last, page.url());
    await context.close();
  }
}

// ---------- 2. Paratha "2 for £5" multibuy ----------
{
  const { page, context } = await openAt('2026-12-14T12:00:00Z', '/');
  for (const [qty, expected, offerApplied] of [[1, '£2.99', false], [2, '£5.00', true], [3, '£7.99', true], [4, '£10.00', true]]) {
    await setList(page, { parathas: qty });
    await page.reload();
    await openDrawer(page);
    const total = await page.locator('[data-basket-total]').textContent();
    check('2 multibuy', `${qty} pack(s) total ${expected}`, total === expected, total);
    const msg = await sendAndRead(page);
    check('2 multibuy', `${qty} pack(s) WhatsApp total ${expected}`, msg.includes(`Estimated total: ${expected}`), msg);
    check('2 multibuy', `${qty} pack(s) offer ${offerApplied ? 'named' : 'not named'} in message`, msg.includes('“Parathas 2 for £5” offer') === offerApplied, msg);
    if (qty === 4) {
      check('2 multibuy', '4 packs: line shows saving vs £11.96', msg.includes('£10.00 with “Parathas 2 for £5” offer (was £11.96)'), msg);
      check('2 multibuy', '4 packs: savings line £1.96', msg.includes('Offer savings: £1.96'), msg);
      check('2 multibuy', '4 packs: savings row visible in list', (await page.locator('[data-basket-savings]').textContent()) === '−£1.96');
    }
    await page.keyboard.press('Escape');
  }
  // Not applied to other products (2 × biryani mix stays 2 × £1.49).
  await setList(page, { 'biryani-mix': 2, parathas: 2 });
  await page.reload();
  await openDrawer(page);
  const t = await page.locator('[data-basket-total]').textContent();
  check('2 multibuy', 'other products keep normal price (2×£1.49 + 2 for £5 = £7.98)', t === '£7.98', t);
  const msg = await sendAndRead(page);
  check('2 multibuy', 'only the paratha line mentions the offer', (msg.match(/offer \(was/g) || []).length === 1, msg);
  await context.close();
  // After the offer ends, normal price.
  const after = await openAt('2027-02-01T12:00:00Z', '/');
  await setList(after.page, { parathas: 2 });
  await after.page.reload();
  await openDrawer(after.page);
  const ta = await after.page.locator('[data-basket-total]').textContent();
  check('2 multibuy', 'after offer ends: 2 packs £5.98, no offer text', ta === '£5.98' && !(await sendAndRead(after.page)).includes('offer'), ta);
  await after.context.close();
}

// ---------- 3. Offer dates and expiry ----------
{
  const html = await readFile(join(root, 'dist/offers/index.html'), 'utf8');
  check('3 offers', 'static HTML shows the end date ("Ends Sun 31 Jan 2027")', html.includes('Ends Sun 31 Jan 2027'));
  check('3 offers', 'no "Ends Sunday" weekly text left', !html.includes('Ends Sunday'));
  const offers = JSON.parse(await readFile(join(root, 'src/data/offers.json'), 'utf8'));
  check('3 offers', 'every offer has ISO starts/ends and no "period"', offers.every((o) => /^\d{4}-\d{2}-\d{2}$/.test(o.starts) && /^\d{4}-\d{2}-\d{2}$/.test(o.ends) && !('period' in o)));
  const cases = [
    ['before (13 Dec 2026)', '2026-12-13T12:00:00Z', 0, null],
    ['during (14 Dec 2026)', '2026-12-14T12:00:00Z', offers.length, 'Ends Sun 31 Jan 2027'],
    ['day before end (30 Jan 2027)', '2027-01-30T12:00:00Z', offers.length, 'Ends tomorrow (Sun 31 Jan)'],
    ['5 days before end (26 Jan 2027)', '2027-01-26T12:00:00Z', offers.length, 'Ends in 5 days (Sun 31 Jan)'],
    ['last day 20:00 (31 Jan 2027)', '2027-01-31T20:00:00Z', offers.length, 'Ends today (4h left)'],
    ['last day 23:30', '2027-01-31T23:30:00Z', offers.length, 'Ends today (under 1h left)'],
    ['after (1 Feb 2027 00:30)', '2027-02-01T00:30:00Z', 0, null]
  ];
  for (const [label, iso, count, text] of cases) {
    const { page, context, errors } = await openAt(iso, '/offers/');
    const visible = await page.$$eval('[data-offer]', (els) => els.filter((e) => !e.hidden).length);
    const empty = await page.locator('[data-offers-empty]').isVisible();
    check('3 offers', `${label}: ${count} offers visible on /offers/`, visible === count, visible);
    check('3 offers', `${label}: empty message ${count ? 'hidden' : 'shown'}`, empty === (count === 0));
    if (text) {
      const cd = await page.locator('[data-countdown]').first().textContent();
      check('3 offers', `${label}: countdown "${text}"`, cd === text, cd);
    }
    await page.goto(`${BASE}/`);
    const home = await page.$$eval('[data-offer-group] [data-offer]', (els) => els.filter((e) => !e.closest('[data-offer-slot]').hidden).length);
    check('3 offers', `${label}: home shows ${Math.min(count, 4)} offers (max 4)`, home === Math.min(count, 4), home);
    const chip = await page.locator('.absolute[data-offer]').isVisible();
    check('3 offers', `${label}: hero offer chip ${count ? 'shown' : 'hidden'}`, chip === (count > 0));
    check('3 offers', `${label}: no console errors`, errors.length === 0, errors.join(' | '));
    await context.close();
  }
}

// ---------- 4 & 5. Collection dates in UK time; slots refreshed ----------
{
  const cases = [
    ['Mon 14 Dec 12:00 GMT', '2026-12-14T12:00:00Z', 'Today · Mon 14 Dec', 'Collection: Monday 14 December 2026, 14:00–16:00 (UK time)'],
    ['00:30 BST Tue 16 Jun 2026 (still 15 Jun in UTC)', '2026-06-15T23:30:00Z', 'Today · Tue 16 Jun', 'Collection: Tuesday 16 June 2026, 10:00–12:00 (UK time)'],
    ['23:30 BST Sun 28 Mar 2027 (clocks changed that day)', '2027-03-28T22:30:00Z', 'Tomorrow · Mon 29 Mar', 'Collection: Monday 29 March 2027, 10:00–12:00 (UK time)'],
    ['01:30 GMT Sun 25 Oct 2026 (clocks went back)', '2026-10-25T01:30:00Z', 'Today · Sun 25 Oct', 'Collection: Sunday 25 October 2026, 10:00–12:00 (UK time)']
  ];
  for (const [label, iso, firstOption, line] of cases) {
    const { page, context } = await openAt(iso, '/');
    await setList(page, { paneer: 1 });
    await page.reload();
    await openDrawer(page);
    const first = await page.locator('#order-day option').first().textContent();
    check('4 dates', `${label}: first day option "${firstOption}"`, first === firstOption, first);
    const msg = await sendAndRead(page);
    check('4 dates', `${label}: message has full date`, msg.includes(line), msg.split('\n').find((l) => l.startsWith('Collection')));
    await context.close();
  }
}
{
  // Page left open: open the list at 09:00, pick today's 12:00 slot, wait until 10:30.
  const { page, context } = await openAt('2026-12-14T09:00:00Z', '/');
  await setList(page, { paneer: 1 });
  await page.reload();
  await openDrawer(page);
  await page.selectOption('#order-day', '2026-12-14');
  await page.selectOption('#order-slot', '12:00–14:00');
  await page.clock.pauseAt(new Date('2026-12-14T10:30:00Z'));
  const msg = await sendAndRead(page);
  check('5 slots', 'expired slot blocks sending (WhatsApp not opened)', msg === '', msg);
  check('5 slots', 'error message shown', await page.locator('[data-slot-error]').isVisible());
  const firstSlot = await page.locator('#order-slot option').first().textContent();
  check('5 slots', 'slot list refreshed (first slot now 14:00–16:00)', firstSlot === '14:00–16:00', firstSlot);
  const resend = await sendAndRead(page);
  check('5 slots', 'sending works again with a valid slot', resend.includes('14:00–16:00'), resend);
  await page.keyboard.press('Escape');
  // Reopen at 16:30: today has no slot left (18:00 needs ordering by 16:00).
  await page.clock.pauseAt(new Date('2026-12-14T16:30:00Z'));
  await openDrawer(page);
  const firstDay = await page.locator('#order-day option').first().textContent();
  check('5 slots', 'reopening at 16:30 drops today (first option Tomorrow · Tue 15 Dec)', firstDay === 'Tomorrow · Tue 15 Dec', firstDay);
  await context.close();
}

// ---------- 8 & 9. Closed days and date-specific exceptions ----------
{
  const cases = [
    ['Christmas Day 12:00', '2026-12-25T12:00:00Z', 'Closed for Christmas Day · opens tomorrow at 10:00'],
    ['Christmas Eve 21:00 (after close)', '2026-12-24T21:00:00Z', 'Closed · opens Saturday at 10:00'],
    ['Boxing Day 15:30', '2026-12-26T15:30:00Z', 'Open now (Boxing Day) · closing soon (16:00)'],
    ['New Year’s Eve 21:30', '2026-12-31T21:30:00Z', 'Closed · opens Saturday at 09:00'],
    ['New Year’s Day 10:00', '2027-01-01T10:00:00Z', 'Closed for New Year’s Day · opens tomorrow at 09:00']
  ];
  for (const [label, iso, text] of cases) {
    const { page, context } = await openAt(iso, '/visit/');
    const s = await page.locator('main [data-open-status]').first().textContent();
    check('8/9 hours', `${label}: "${text}"`, s === text, s);
    await context.close();
  }
  const { page, context } = await openAt('2026-12-24T09:00:00Z', '/');
  await setList(page, { paneer: 1 });
  await page.reload();
  await openDrawer(page);
  const days = await page.$$eval('#order-day option', (o) => o.map((x) => x.value));
  check('8/9 hours', 'collection days skip 25 Dec (closed)', !days.includes('2026-12-25') && days.includes('2026-12-26'), days.join(','));
  await page.selectOption('#order-day', '2026-12-26');
  const boxing = await page.$$eval('#order-slot option', (o) => o.map((x) => x.value));
  check('8/9 hours', 'Boxing Day slots fit 10:00–16:00', boxing.join(',') === '10:00–12:00,12:00–14:00,14:00–16:00', boxing.join(','));
  await context.close();
  for (const [iso, expected] of [['2026-12-14T12:00:00Z', 3], ['2026-12-28T12:00:00Z', 1], ['2027-01-02T12:00:00Z', 0]]) {
    const v = await openAt(iso, '/visit/');
    const shown = await v.page.$$eval('[data-special-hours] li', (l) => l.filter((x) => !x.hidden && !x.closest('[data-special-hours]').hidden).length);
    check('8/9 hours', `special-hours list on ${iso.slice(0, 10)} shows ${expected}`, shown === expected, shown);
    await v.context.close();
  }
}

// ---------- 10. Contact form feedback ----------
{
  const context = await browser.newContext({ ...mobile(), permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  const posts = [];
  page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
  // Capture the mailto navigation instead of following it.
  await page.route(/\/assets\/main\..*\.js$/, async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()).replace('window.location.assign(', '(window.__mail=') });
  });
  await page.goto(`${BASE}/contact/`);
  check('10 contact', 'button reads "Open email to send"', (await page.locator('[data-contact-form] button[type=submit]').textContent()).trim() === 'Open email to send');
  await page.locator('[data-contact-form] button[type=submit]').click();
  check('10 contact', 'empty submit: error shown, feedback hidden, name focused',
    (await page.locator('[data-form-error]').isVisible()) && (await page.locator('[data-contact-feedback]').isHidden()) && (await page.evaluate(() => document.activeElement.id)) === 'c-name');
  await page.fill('#c-name', 'Asha');
  await page.locator('[data-contact-form] button[type=submit]').click();
  check('10 contact', 'name only: message field focused', (await page.evaluate(() => document.activeElement.id)) === 'c-msg');
  await page.fill('#c-msg', 'Do you stock fresh curry leaves? & more');
  await page.locator('[data-contact-form] button[type=submit]').click();
  const mail = await page.evaluate(() => window.__mail || '');
  check('10 contact', 'mailto goes to the email in site config', mail.startsWith('mailto:hello@example.com?subject=Stock%20question&body='), mail.slice(0, 80));
  check('10 contact', 'body encoded (& kept)', decodeURIComponent(mail.split('body=')[1] || '').includes('curry leaves? & more\n\nName: Asha'));
  check('10 contact', 'feedback shown and focused', (await page.locator('[data-contact-feedback]').isVisible()) && (await page.evaluate(() => document.activeElement.matches('[data-contact-feedback]'))));
  await page.locator('[data-copy-email]').click();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check('10 contact', 'copy button copies hello@example.com', clip === 'hello@example.com', clip);
  check('10 contact', 'no data sent by the site (no non-GET requests)', posts.length === 0, posts.join(','));
  await context.close();
}

// ---------- 11. Accessibility fixes ----------
{
  const { page, context } = await openAt('2026-12-14T12:00:00Z', '/');
  await setList(page, { paneer: 2, ghee: 1 });
  await page.reload();
  const named = await page.getByRole('button', { name: 'My list (3 items)', exact: true }).count();
  check('11 a11y', 'both list buttons named "My list (3 items)" (starts with visible label)', named === 2, named);
  const labels = await page.$$eval('[data-basket-open]', (b) => b.filter((x) => x.hasAttribute('aria-label')).length);
  check('11 a11y', 'no aria-label overriding visible text on list buttons', labels === 0, labels);
  const toast = await page.locator('[data-toast]').evaluate((t) => ({ hidden: t.getAttribute('aria-hidden'), role: t.getAttribute('role'), live: t.getAttribute('aria-live') }));
  check('11 a11y', 'toast is visual only (aria-hidden, no live role)', toast.hidden === 'true' && !toast.role && !toast.live, JSON.stringify(toast));
  const liveRegions = await page.$$eval('[aria-live], [role=status], [role=alert]', (els) => els.filter((e) => !e.closest('[aria-hidden=true]')).map((e) => e.dataset.live !== undefined ? 'live' : e.getAttribute('role') || 'aria-live'));
  check('11 a11y', 'one polite live region for list messages (plus role=alert error texts)', liveRegions.filter((x) => x === 'live').length === 1 && liveRegions.filter((x) => x === 'status' || x === 'aria-live').length === 0, liveRegions.join(','));
  await context.close();
  const r = spawnSync(process.execPath, ['--input-type=module', '-e',
    "import { Art } from './src/components/Art.mjs'; console.log(String(Art({ type: 'box', label: 'Fish & <Chips> \"x\"' })))"], { cwd: root, encoding: 'utf8' });
  check('11 a11y', 'SVG aria-label escapes & < > "', r.stdout.includes('aria-label="Fish &amp; &lt;Chips&gt; &quot;x&quot;"'), r.stdout.slice(0, 200) + r.stderr);
}

// ---------- 13. No innerHTML-style rendering in the browser script ----------
{
  const js = await readFile(join(root, 'src/scripts/main.js'), 'utf8');
  check('13 DOM', 'main.js has no innerHTML / insertAdjacentHTML', !/innerHTML|insertAdjacentHTML|outerHTML/.test(js));
}

// ---------- 7, 12, 14. Build variants in a temporary copy of the project ----------
async function tempProject(mutate) {
  const dir = await mkdtemp(join(tmpdir(), 'marigold-'));
  for (const name of ['src', 'scripts', 'package.json']) await cp(join(root, name), join(dir, name), { recursive: true });
  await symlink(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
  if (mutate) await mutate(dir);
  return dir;
}
const build = (dir, env = {}) => spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: dir, env: { ...process.env, SITE_URL: '', CF_PAGES_URL: '', ...env }, encoding: 'utf8' });
async function listHtml(dir, base = dir) {
  const out = [];
  for (const n of await readdir(dir)) { const f = join(dir, n); if ((await stat(f)).isDirectory()) out.push(...(await listHtml(f, base))); else if (n.endsWith('.html')) out.push(f); }
  return out;
}
{
  // 7. No URL: no canonical/og:url/og:image/sitemap, noindex kept.
  const dir = await tempProject();
  const r = build(dir);
  check('7 URL', 'build without SITE_URL succeeds', r.status === 0, r.stderr);
  const files = await listHtml(join(dir, 'dist'));
  const texts = await Promise.all(files.map((f) => readFile(f, 'utf8')));
  check('7 URL', 'no page references the old placeholder domain', texts.every((t) => !t.includes('marigold-market-demo')));
  check('7 URL', 'no canonical / og:url / og:image without a URL', texts.every((t) => !/rel="canonical"|og:url|og:image/.test(t)));
  check('7 URL', 'no sitemap.xml without a URL', spawnSync('test', ['-e', join(dir, 'dist/sitemap.xml')]).status !== 0);
  check('7 URL', 'noindex meta on every page', texts.every((t) => t.includes('<meta name="robots" content="noindex, nofollow">')));
  // With SITE_URL.
  const r2 = build(dir, { SITE_URL: 'https://marigold-demo.example/' });
  check('7 URL', 'build with SITE_URL succeeds', r2.status === 0, r2.stderr);
  const home = await readFile(join(dir, 'dist/index.html'), 'utf8');
  const shop = await readFile(join(dir, 'dist/shop/spices/index.html'), 'utf8');
  const nf = await readFile(join(dir, 'dist/404.html'), 'utf8');
  const sitemap = await readFile(join(dir, 'dist/sitemap.xml'), 'utf8').catch(() => '');
  check('7 URL', 'canonical uses SITE_URL', home.includes('<link rel="canonical" href="https://marigold-demo.example/">') && shop.includes('href="https://marigold-demo.example/shop/spices/"'));
  check('7 URL', 'og:image is absolute on SITE_URL', home.includes('content="https://marigold-demo.example/og-image.png"'));
  check('7 URL', '404 page has no canonical', !nf.includes('rel="canonical"'));
  check('7 URL', 'sitemap lists 15 pages on SITE_URL, not 404', (sitemap.match(/<loc>https:\/\/marigold-demo\.example\//g) || []).length === 15 && !sitemap.includes('404'), sitemap.slice(0, 120));
  check('7 URL', 'noindex still on with SITE_URL', home.includes('noindex') && (await readFile(join(dir, 'dist/robots.txt'), 'utf8')).includes('Disallow: /'));
  // Cloudflare fallback.
  const r3 = build(dir, { CF_PAGES_URL: 'https://abc123.marigold.pages.dev' });
  check('7 URL', 'falls back to CF_PAGES_URL', r3.status === 0 && (await readFile(join(dir, 'dist/index.html'), 'utf8')).includes('href="https://abc123.marigold.pages.dev/"'));
  const r4 = build(dir, { SITE_URL: 'not a url' });
  check('7 URL', 'invalid SITE_URL fails the build clearly', r4.status !== 0 && /not a valid absolute URL/.test(r4.stderr), r4.stderr.slice(0, 200));
  await rm(dir, { recursive: true, force: true });
}
{
  // 14. Icon tags only when the files exist.
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { Base } from './src/layouts/Base.mjs';
    const page = { path: '/', title: 'Home', description: 'd', body: '' };
    const without = String(Base({ ...page, assets: { css: '/a.css', js: '/a.js' } }));
    const withIcons = String(Base({ ...page, assets: { css: '/a.css', js: '/a.js', touchIcon: '/apple-touch-icon.png', ogImage: '/og-image.png' } }));
    console.log(JSON.stringify({ without: /apple-touch-icon|og:image/.test(without), withTouch: withIcons.includes('apple-touch-icon') }));`],
  { cwd: root, encoding: 'utf8', env: { ...process.env, SITE_URL: 'https://marigold-demo.example' } });
  const out = JSON.parse(r.stdout || '{}');
  check('14 icons', 'no apple-touch-icon / og:image tags when the files were not generated', out.without === false, r.stdout + r.stderr);
  check('14 icons', 'apple-touch-icon tag present when generated', out.withTouch === true, r.stdout + r.stderr);
}
{
  // 12. Duplicate product id fails the build.
  const dir = await tempProject(async (d) => {
    const f = join(d, 'src/data/products.json');
    const list = JSON.parse(await readFile(f, 'utf8'));
    list.push({ ...list[0] });
    await writeFile(f, JSON.stringify(list));
  });
  const r = build(dir);
  check('12 data', 'duplicate product id fails the build', r.status !== 0 && /Duplicate product id: /.test(r.stderr), r.stderr.slice(0, 200));
  await rm(dir, { recursive: true, force: true });
}
{
  // 8. A weekly closed day renders "Closed" and is left out of structured data.
  const dir = await tempProject(async (d) => {
    const f = join(d, 'src/data/site.json');
    const site = JSON.parse(await readFile(f, 'utf8'));
    site.hours = site.hours.map((h) => (h.day === 'Sunday' ? { day: 'Sunday', closed: true } : h));
    await writeFile(f, JSON.stringify(site));
  });
  const r = build(dir);
  const visit = await readFile(join(dir, 'dist/visit/index.html'), 'utf8').catch(() => '');
  check('8/9 hours', 'closed weekly day builds', r.status === 0, r.stderr);
  check('8/9 hours', 'hours table shows "Sunday … Closed"', /<tr data-day="Sunday">[^]*?<td[^>]*>Closed<\/td>/.test(visit));
  check('8/9 hours', 'JSON-LD has no Sunday hours', !/"Su \d/.test(visit));
  check('8/9 hours', 'fallback text no longer claims "Open 7 days"', !visit.includes('Open 7 days') && visit.includes('See opening hours'));
  // Browser check on that build: Saturday 22:00 → opens Monday.
  const srv = spawn(process.execPath, ['scripts/serve.mjs'], { cwd: dir, env: { ...process.env, PORT: '4397' }, stdio: 'ignore' });
  await new Promise((res) => setTimeout(res, 500));
  const context = await browser.newContext(mobile());
  const page = await context.newPage();
  await page.clock.install({ time: new Date('2026-12-12T22:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-12T22:00:00Z'));
  await page.goto('http://localhost:4397/visit/');
  const s = await page.locator('main [data-open-status]').first().textContent();
  check('8/9 hours', 'Saturday 22:00 with Sunday closed → "Closed · opens Monday at 09:00"', s === 'Closed · opens Monday at 09:00', s);
  await context.close();
  srv.kill();
  await rm(dir, { recursive: true, force: true });
}

// ---------- 15. Playwright declared ----------
{
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  check('15 deps', 'playwright in devDependencies', Boolean(pkg.devDependencies?.playwright));
}

// ---------- 17. CSP: no violations on any page or interaction ----------
{
  const headers = await readFile(join(root, 'dist/_headers'), 'utf8');
  check('17 headers', '_headers has CSP, HSTS, nosniff, frame and robots rules',
    ['Content-Security-Policy:', "script-src 'self'", 'Strict-Transport-Security:', 'X-Content-Type-Options: nosniff', 'X-Frame-Options: SAMEORIGIN', 'X-Robots-Tag: noindex'].every((h) => headers.includes(h)));
  const context = await browser.newContext(mobile());
  const page = await context.newPage();
  const violations = [];
  page.on('console', (m) => { if (/Content Security Policy|Refused to/.test(m.text())) violations.push(m.text()); });
  const pages = ['/', '/shop/', '/shop/frozen/', '/offers/', '/order/', '/about/', '/visit/', '/contact/', '/nope/'];
  let cspHeader = '';
  for (const p of pages) { const res = await page.goto(BASE + p); cspHeader ||= res.headers()['content-security-policy'] || ''; }
  await page.goto(`${BASE}/offers/`);
  await page.locator('[data-add-id]').first().click();
  await openDrawer(page);
  await page.locator('[data-menu-toggle]').count();
  check('17 headers', 'preview server sends the CSP header', cspHeader.includes("default-src 'self'"), cspHeader);
  check('17 headers', 'no CSP violations across 9 pages + list drawer', violations.length === 0, violations.join(' | '));
  await context.close();
}

// ---------- Overflow at 320 px and console errors on every page ----------
{
  const pages = ['/', '/shop/', '/shop/fruit-veg/', '/shop/butchery/', '/shop/spices/', '/shop/rice-flour-lentils/', '/shop/bakery/', '/shop/dairy/', '/shop/pantry/', '/shop/frozen/', '/offers/', '/order/', '/about/', '/visit/', '/contact/'];
  const { page, context, errors } = await openAt('2026-12-14T12:00:00Z', '/', mobile(320, 640));
  const wide = [];
  for (const p of pages) { await page.goto(BASE + p); const w = await page.evaluate(() => document.documentElement.scrollWidth); if (w > 320) wide.push(`${p}=${w}`); }
  await page.locator('[data-menu-toggle]').click();
  const menuWide = await page.evaluate(() => document.documentElement.scrollWidth);
  check('layout', 'no horizontal overflow at 320 px on 15 pages', wide.length === 0, wide.join(', '));
  check('layout', 'no horizontal overflow with menu open at 320 px', menuWide <= 320, menuWide);
  check('layout', 'no console errors on 15 pages at 320 px', errors.length === 0, errors.join(' | '));
  await context.close();
}

await browser.close();
server.kill();

const failed = results.filter((r) => !r.ok);
let group = '';
for (const r of results) {
  if (r.group !== group) { group = r.group; console.log(`\n[${group}]`); }
  console.log(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : `  →  ${r.detail}`}`);
}
console.log(`\n${results.length - failed.length}/${results.length} regression checks passed.`);
if (failed.length) process.exit(1);
