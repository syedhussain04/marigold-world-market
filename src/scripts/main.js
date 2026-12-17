// Marigold World Market — client-side enhancements.
// Everything works without JavaScript (links, pages, phone/WhatsApp buttons);
// this file adds search/filtering, the WhatsApp list, live hours and offer timers.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const readJSON = (id) => { try { return JSON.parse(document.getElementById(id)?.textContent || '{}'); } catch { return {}; } };

const config = readJSON('site-config');
const productIndex = readJSON('product-index');

/* ---------- Announcements ---------- */
// One polite live region speaks; the toast is visual only (aria-hidden), so
// screen readers hear each message once.
let toastTimer;
function announce(message) {
  const live = $('[data-live]');
  if (live) { live.textContent = ''; requestAnimationFrame(() => { live.textContent = message; }); }
  const toast = $('[data-toast]');
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back below */ }
  const area = Object.assign(document.createElement('textarea'), { value: text });
  area.setAttribute('readonly', '');
  document.body.append(area); area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  area.remove();
  return ok;
}

/* ---------- Footer year ---------- */
$$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

/* ---------- Mobile menu ---------- */
// The menu sits in the sticky header, so it scrolls inside itself. Its height is
// limited to the space between the header and the fixed bottom bar (phones),
// recalculated while it is open.
const menuBtn = $('[data-menu-toggle]');
const menu = $('#mobile-menu');
if (menuBtn && menu) {
  const fitMenu = () => {
    if (menu.hidden) return;
    const top = menu.getBoundingClientRect().top;
    const bar = $('nav[aria-label="Quick actions"]');
    const barTop = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : window.innerHeight;
    menu.style.maxHeight = `${Math.max(160, Math.min(window.innerHeight, barTop) - Math.max(0, top))}px`;
  };
  const setMenu = (open) => {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('use')?.setAttribute('href', open ? '#i-close' : '#i-menu');
    if (open) { menu.scrollTop = 0; fitMenu(); }
  };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  window.addEventListener('resize', fitMenu, { passive: true });
  window.addEventListener('scroll', fitMenu, { passive: true });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  window.matchMedia('(min-width: 64rem)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
}

/* ---------- Dates and opening hours (always in the shop's UK time zone) ---------- */
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TZ = config.timezone || 'Europe/London';
function shopNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { day: parts.weekday, minutes: Number(parts.hour) * 60 + Number(parts.minute), iso: `${parts.year}-${parts.month}-${parts.day}` };
}
const toMinutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
// Calendar maths on YYYY-MM-DD strings, done in UTC so clock changes can't shift a day.
const isoToUTC = (iso) => new Date(`${iso}T00:00:00Z`);
const addDays = (iso, n) => { const d = isoToUTC(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const daysBetween = (a, b) => Math.round((isoToUTC(b) - isoToUTC(a)) / 86400000);
const weekdayOf = (iso) => DAYS[isoToUTC(iso).getUTCDay()];
const fmt = (iso, opts) => new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(isoToUTC(iso)).replace(',', '');
const shortDate = (iso) => fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' });           // Mon 14 Dec
const longDate = (iso) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); // Monday 14 December 2026

// Hours for one UK date: a date-specific exception wins over the weekly pattern.
function hoursOn(iso) {
  const ex = (config.exceptions || []).find((e) => e.date === iso);
  if (ex) return ex.closed ? { closed: true, label: ex.label } : { open: ex.open, close: ex.close, label: ex.label };
  const h = (config.hours || []).find((x) => x.day === weekdayOf(iso));
  return !h || h.closed ? { closed: true } : { open: h.open, close: h.close };
}

function openStatus(now = shopNow()) {
  if (!(config.hours || []).length) return null;
  const today = hoursOn(now.iso);
  const note = today.label ? ` (${today.label})` : '';
  if (!today.closed && now.minutes >= toMinutes(today.open) && now.minutes < toMinutes(today.close)) {
    const left = toMinutes(today.close) - now.minutes;
    return { open: true, text: left <= 60 ? `Open now${note} · closing soon (${today.close})` : `Open now${note} · closes ${today.close}` };
  }
  if (!today.closed && now.minutes < toMinutes(today.open)) return { open: false, text: `Closed · opens today${note} at ${today.open}` };
  const prefix = today.closed && today.label ? `Closed for ${today.label}` : 'Closed';
  for (let i = 1; i <= 14; i++) {
    const iso = addDays(now.iso, i);
    const h = hoursOn(iso);
    if (h.closed) continue;
    const when = i === 1 ? 'tomorrow' : i < 7 ? weekdayOf(iso) : shortDate(iso);
    return { open: false, text: `${prefix} · opens ${when} at ${h.open}` };
  }
  return { open: false, text: prefix };
}
{
  const now = shopNow();
  const status = openStatus(now);
  if (status) $$('[data-open-status]').forEach((el) => { el.textContent = status.text; });
  $$(`[data-hours-table] tr[data-day="${now.day}"]`).forEach((row) => {
    row.classList.add('bg-forest-50', 'font-semibold');
    const badge = document.createElement('span');
    badge.className = 'ml-1 rounded-full bg-forest-800 px-2 py-0.5 text-[0.7rem] font-semibold text-white';
    badge.textContent = 'Today';
    row.querySelector('th')?.append(' ', badge);
  });
  // Holiday/special hours: hide dates that have passed since the build.
  $$('[data-special-hours]').forEach((box) => {
    const items = $$('li[data-date]', box);
    items.forEach((li) => { li.hidden = li.dataset.date < now.iso; });
    box.hidden = items.every((li) => li.hidden);
  });
}

/* ---------- Offers: dated, hidden outside their period ---------- */
const offerActive = (o, iso = shopNow().iso) => o.starts <= iso && iso <= o.ends;
function countdownText(ends, now) {
  const days = daysBetween(now.iso, ends);
  if (days === 0) {
    const mins = 24 * 60 - now.minutes;
    return mins < 60 ? 'Ends today (under 1h left)' : `Ends today (${Math.floor(mins / 60)}h left)`;
  }
  if (days === 1) return `Ends tomorrow (${shortDate(ends)})`;
  if (days <= 7) return `Ends in ${days} days (${shortDate(ends)})`;
  return `Ends ${fmt(ends, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}`;
}
{
  const now = shopNow();
  for (const el of $$('[data-offer]')) {
    const active = offerActive({ starts: el.dataset.starts, ends: el.dataset.ends }, now.iso);
    (el.closest('[data-offer-slot]') || el).hidden = !active;
    el.dataset.active = active ? '1' : '0';
    const cd = $('[data-countdown]', el);
    if (active && cd) cd.textContent = countdownText(el.dataset.ends, now);
  }
  for (const group of $$('[data-offer-group]')) {
    const limit = Number(group.dataset.offerLimit) || Infinity;
    let shown = 0;
    for (const el of $$('[data-offer]', group)) {
      const slot = el.closest('[data-offer-slot]') || el;
      const show = el.dataset.active === '1' && shown < limit;
      slot.hidden = !show;
      if (show) shown++;
    }
    const empty = group.parentElement && $('[data-offers-empty]', group.parentElement);
    if (empty) empty.hidden = shown > 0;
  }
}

/* ---------- Shopping list (saved on this device) ---------- */
const STORE_KEY = 'marigold-list-v1';
const memoryStore = {};
const storage = {
  get() { try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch { return { ...memoryStore }; } },
  set(v) { try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch { for (const k of Object.keys(memoryStore)) delete memoryStore[k]; Object.assign(memoryStore, v); } }
};
let list = storage.get();
for (const id of Object.keys(list)) if (!productIndex[id] || !Number.isInteger(list[id]) || list[id] < 1) delete list[id];

const dialog = $('#basket');
const pence = (n) => Math.round(n * 100);
const money = (p) => `£${(p / 100).toFixed(2)}`; // p is in pence
const totalItems = () => Object.values(list).reduce((a, b) => a + b, 0);

// Price one line in pence. A multibuy (e.g. 2 for £5) applies only to its own
// product, only while the offer is running, and only to complete groups.
function linePrice(id, qty, iso = shopNow().iso) {
  const unit = pence(productIndex[id].price);
  const base = unit * qty;
  const deal = (config.offers || []).find((o) => o.multibuy && o.productId === id && offerActive(o, iso));
  if (!deal) return { total: base, base, deal: null };
  const groups = Math.floor(qty / deal.multibuy.quantity);
  const total = groups * pence(deal.multibuy.price) + (qty % deal.multibuy.quantity) * unit;
  return total < base ? { total, base, deal } : { total: base, base, deal: null };
}
function totals() {
  const iso = shopNow().iso;
  let total = 0; let base = 0;
  for (const [id, qty] of Object.entries(list)) { const l = linePrice(id, qty, iso); total += l.total; base += l.base; }
  return { total, savings: base - total };
}

function updateBadges() {
  const n = totalItems();
  $$('[data-basket-count]').forEach((el) => { el.textContent = String(n); el.hidden = n === 0; });
  // The button's accessible name starts with its visible label ("My list").
  $$('[data-basket-sr]').forEach((el) => { el.textContent = n ? `(${n} item${n === 1 ? '' : 's'})` : ''; });
}

const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };

function renderList() {
  const ul = $('[data-basket-items]');
  if (!ul) return;
  const entries = Object.entries(list);
  const iso = shopNow().iso;
  ul.replaceChildren(...entries.map(([id, qty]) => {
    const p = productIndex[id];
    const l = linePrice(id, qty, iso);
    const li = el('li', 'flex items-center gap-3 py-3');
    const info = el('div', 'min-w-0 flex-1');
    info.append(el('p', 'font-medium leading-snug', p.name));
    const meta = el('p', 'text-sm text-stone-600');
    meta.append(el('span', '', money(l.total)), ` · ${money(pence(p.price))} per ${p.unit}`);
    info.append(meta);
    if (l.deal) info.append(el('p', 'text-xs font-semibold text-forest-800', `${l.deal.title} applied · you save ${money(l.base - l.total)}`));
    const stepper = el('div', 'flex items-center rounded-full border border-stone-300 bg-white');
    const dec = el('button', 'grid size-10 place-items-center rounded-full hover:bg-stone-100', '−');
    const inc = el('button', 'grid size-10 place-items-center rounded-full hover:bg-stone-100', '+');
    dec.type = 'button'; inc.type = 'button';
    dec.dataset.dec = ''; inc.dataset.inc = '';
    dec.setAttribute('aria-label', `Remove one ${p.name}`);
    inc.setAttribute('aria-label', `Add one more ${p.name}`);
    dec.addEventListener('click', () => changeQty(id, -1));
    inc.addEventListener('click', () => changeQty(id, 1));
    const q = el('span', 'w-7 text-center font-semibold tabular-nums', String(qty));
    q.dataset.qty = '';
    stepper.append(dec, q, inc);
    li.append(info, stepper);
    return li;
  }));
  const empty = entries.length === 0;
  $('[data-basket-empty]').hidden = !empty;
  $('[data-basket-form]').hidden = empty;
  const t = totals();
  const total = $('[data-basket-total]');
  if (total) total.textContent = money(t.total);
  const savingsRow = $('[data-basket-savings-row]');
  if (savingsRow) { savingsRow.hidden = t.savings <= 0; $('[data-basket-savings]').textContent = `−${money(t.savings)}`; }
}

function save() { storage.set(list); updateBadges(); renderList(); }

function changeQty(id, delta) {
  const name = productIndex[id]?.name || 'Item';
  const next = (list[id] || 0) + delta;
  if (next <= 0) { delete list[id]; announce(`${name} removed from your list`); }
  else { list[id] = Math.min(next, 99); }
  save();
}

function addToList(id, button) {
  if (!productIndex[id]) return;
  list[id] = Math.min((list[id] || 0) + 1, 99);
  save();
  announce(`${productIndex[id].name} added to your list`);
  if (button) {
    const label = button.querySelector('span');
    if (label) { const prev = label.textContent; label.textContent = 'Added'; setTimeout(() => { label.textContent = prev; }, 1200); }
  }
}

document.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]');
  if (add) { addToList(add.closest('[data-product]')?.dataset.id, add); return; }
  const addId = e.target.closest('[data-add-id]');
  if (addId) { addToList(addId.dataset.addId, addId); return; }
  if (e.target.closest('[data-basket-open]')) { openBasket(); return; }
  if (e.target.closest('[data-basket-close]')) { dialog?.close(); }
});

let lastFocus = null;
function openBasket() {
  if (!dialog) return;
  lastFocus = document.activeElement;
  refreshCollection();
  renderList();
  if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
}
dialog?.addEventListener('close', () => lastFocus?.focus?.());
dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); // backdrop click

/* ---------- Collection days and slots ---------- */
// Rebuilt every time the list opens (and checked again on send), so a page left
// open for hours never offers a slot that has passed.
const SLOTS = config.slots || [];
const LEAD = (config.leadTimeHours || 2) * 60;
function slotsFor(iso, now) {
  const hours = hoursOn(iso);
  if (hours.closed) return [];
  const earliest = iso === now.iso ? now.minutes + LEAD : 0;
  return SLOTS.filter((slot) => {
    const [start, end] = slot.split(/[–-]/).map((t) => toMinutes(t.trim()));
    return start >= toMinutes(hours.open) && end <= toMinutes(hours.close) && start >= earliest;
  });
}
function collectionDays(now = shopNow()) {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const iso = addDays(now.iso, i);
    const slots = slotsFor(iso, now);
    if (!slots.length) continue;
    const label = i === 0 ? `Today · ${shortDate(iso)}` : i === 1 ? `Tomorrow · ${shortDate(iso)}` : shortDate(iso);
    days.push({ iso, label, slots });
  }
  return days;
}
const daySelect = $('[data-collection-days]');
const slotSelect = $('#order-slot');
let currentDays = [];
function fillSlots() {
  if (!slotSelect) return;
  const keep = slotSelect.value;
  const day = currentDays.find((d) => d.iso === daySelect.value);
  slotSelect.replaceChildren(...(day ? day.slots : []).map((s) => new Option(s, s)));
  if (day?.slots.includes(keep)) slotSelect.value = keep;
}
function refreshCollection() {
  if (!daySelect) return;
  const keep = daySelect.value;
  currentDays = collectionDays();
  daySelect.replaceChildren(...currentDays.map((d) => new Option(d.label, d.iso)));
  if (currentDays.some((d) => d.iso === keep)) daySelect.value = keep;
  fillSlots();
}
daySelect?.addEventListener('change', fillSlots);

// True if the chosen day/slot is still available right now; otherwise refresh
// the choices and explain.
function checkSlot() {
  const error = $('[data-slot-error]');
  const chosenDay = daySelect?.value;
  const chosenSlot = slotSelect?.value;
  const stillValid = collectionDays().some((d) => d.iso === chosenDay && d.slots.includes(chosenSlot));
  if (stillValid) { if (error) error.hidden = true; return true; }
  refreshCollection();
  if (error) { error.textContent = 'That collection time is no longer available. Please choose another day or time.'; error.hidden = false; }
  slotSelect?.focus();
  return false;
}

function orderMessage(form) {
  const data = new FormData(form);
  const iso = shopNow().iso;
  const lines = Object.entries(list).map(([id, qty]) => {
    const p = productIndex[id];
    const l = linePrice(id, qty, iso);
    const offer = l.deal ? ` – ${money(l.total)} with “${l.deal.title}” offer (was ${money(l.base)})` : '';
    return `• ${qty} × ${p.name} (${p.unit})${offer}`;
  });
  const t = totals();
  return [
    `Hi ${config.shop || 'there'}, I'd like to order for collection:`,
    '',
    ...lines,
    '',
    t.savings > 0 ? `Offer savings: ${money(t.savings)}` : null,
    `Estimated total: ${money(t.total)}`,
    `Collection: ${longDate(String(data.get('day')))}, ${data.get('slot')} (UK time)`,
    `Name: ${data.get('name')}`,
    data.get('notes') ? `Notes: ${data.get('notes')}` : null
  ].filter((l) => l !== null).join('\n');
}

const basketForm = $('[data-basket-form]');
basketForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!checkSlot() || !basketForm.reportValidity()) return;
  const url = `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(orderMessage(basketForm))}`;
  window.open(url, '_blank', 'noopener');
  announce('Opening WhatsApp with your list');
});

$('[data-basket-copy]')?.addEventListener('click', async () => {
  if (!checkSlot()) return;
  announce((await copyText(orderMessage(basketForm))) ? 'List copied' : 'Copy not available on this browser');
});

$('[data-basket-clear]')?.addEventListener('click', () => { list = {}; save(); announce('Your list is now empty'); });

updateBadges();

/* ---------- Shop search, filters and sorting ---------- */
const shop = $('[data-shop]');
if (shop) {
  const grid = $('[data-product-grid]', shop);
  const cards = $$('[data-product]', grid);
  const original = [...cards];
  const q = $('#shop-q', shop);
  const sort = $('[data-shop-sort]', shop);
  const tagBoxes = $$('input[name="tag"]', shop);
  const saleBox = $('input[name="sale"]', shop);
  const count = $('[data-result-count]', shop);
  const none = $('[data-no-results]', shop);

  const params = new URLSearchParams(location.search);
  if (params.get('q')) q.value = params.get('q');
  for (const t of params.getAll('tag')) { const box = tagBoxes.find((b) => b.value === t); if (box) box.checked = true; }
  if (params.get('sale') === '1') saleBox.checked = true;
  if (params.get('sort')) sort.value = params.get('sort');

  function apply() {
    const terms = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const tags = tagBoxes.filter((b) => b.checked).map((b) => b.value);
    let shown = 0;
    for (const card of cards) {
      const hay = card.dataset.search;
      const cardTags = card.dataset.tags.split(' ');
      const match = terms.every((t) => hay.includes(t))
        && tags.every((t) => cardTags.includes(t))
        && (!saleBox.checked || card.dataset.sale === '1');
      card.hidden = !match;
      if (match) shown++;
    }
    const by = sort.value;
    const ordered = by === 'featured' ? original : [...cards].sort((a, b) => {
      if (by === 'name') return a.dataset.name.localeCompare(b.dataset.name);
      const d = Number(a.dataset.price) - Number(b.dataset.price);
      return by === 'price-asc' ? d : -d;
    });
    grid.append(...ordered);
    count.textContent = `${shown} product${shown === 1 ? '' : 's'}${terms.length ? ` for “${q.value.trim()}”` : ''}`;
    none.hidden = shown !== 0;

    const next = new URLSearchParams();
    if (q.value.trim()) next.set('q', q.value.trim());
    tags.forEach((t) => next.append('tag', t));
    if (saleBox.checked) next.set('sale', '1');
    if (by !== 'featured') next.set('sort', by);
    const qs = next.toString();
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
  }

  let debounce;
  q.addEventListener('input', () => { clearTimeout(debounce); debounce = setTimeout(apply, 120); });
  $('[data-shop-search]', shop).addEventListener('submit', (e) => { e.preventDefault(); apply(); });
  [...tagBoxes, saleBox, sort].forEach((el) => el.addEventListener('change', apply));
  $('[data-clear-filters]', shop)?.addEventListener('click', () => {
    q.value = ''; tagBoxes.forEach((b) => { b.checked = false; }); saleBox.checked = false; sort.value = 'featured'; apply(); q.focus();
  });
  apply();
}

/* ---------- Contact form → visitor's own email app (no server needed) ---------- */
// Nothing is sent by this website. Submitting opens a pre-filled email
// (mailto:) addressed to the shop's email from site.json; the visitor presses
// Send in their own email app. Feedback explains this and offers a copy button.
const contact = $('[data-contact-form]');
contact?.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(contact);
  const error = $('[data-form-error]', contact);
  const feedback = $('[data-contact-feedback]', contact);
  if (!String(data.get('name')).trim() || !String(data.get('message')).trim()) {
    error.classList.remove('hidden');
    if (feedback) feedback.hidden = true;
    (String(data.get('name')).trim() ? $('#c-msg') : $('#c-name')).focus();
    return;
  }
  error.classList.add('hidden');
  const body = `${data.get('message')}\n\nName: ${data.get('name')}${data.get('phone') ? `\nPhone: ${data.get('phone')}` : ''}`;
  const to = String(config.email || '');
  if (feedback) { feedback.hidden = false; feedback.focus(); }
  window.location.assign(`mailto:${to}?subject=${encodeURIComponent(String(data.get('topic')))}&body=${encodeURIComponent(body)}`);
});
$('[data-copy-email]')?.addEventListener('click', async () => {
  announce((await copyText(String(config.email || ''))) ? 'Email address copied' : `Copy not available. The address is ${config.email}`);
});
