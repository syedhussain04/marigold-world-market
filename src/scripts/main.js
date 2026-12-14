// Marigold World Market — client-side enhancements.
// Everything works without JavaScript (links, pages, phone/WhatsApp buttons);
// this file adds search/filtering, the WhatsApp list, live hours and offer timers.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const readJSON = (id) => { try { return JSON.parse(document.getElementById(id)?.textContent || '{}'); } catch { return {}; } };

const config = readJSON('site-config');
const productIndex = readJSON('product-index');
const money = (n) => `£${n.toFixed(2)}`;

/* ---------- Announcements ---------- */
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

/* ---------- Footer year ---------- */
$$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

/* ---------- Mobile menu ---------- */
const menuBtn = $('[data-menu-toggle]');
const menu = $('#mobile-menu');
if (menuBtn && menu) {
  const setMenu = (open) => {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('use')?.setAttribute('href', open ? '#i-close' : '#i-menu');
  };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  window.matchMedia('(min-width: 64rem)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
}

/* ---------- Opening hours (shop's own time zone) ---------- */
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function shopNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: config.timezone || 'Europe/London', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { day: parts.weekday, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}
const toMinutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

function openStatus() {
  const hours = config.hours || [];
  if (!hours.length) return null;
  const { day, minutes } = shopNow();
  const today = hours.find((h) => h.day === day);
  if (today && minutes >= toMinutes(today.open) && minutes < toMinutes(today.close)) {
    const left = toMinutes(today.close) - minutes;
    return { open: true, text: left <= 60 ? `Open now · closing soon (${today.close})` : `Open now · closes ${today.close}` };
  }
  if (today && minutes < toMinutes(today.open)) return { open: false, text: `Closed · opens today at ${today.open}` };
  const idx = DAYS.indexOf(day);
  for (let i = 1; i <= 7; i++) {
    const nextDay = DAYS[(idx + i) % 7];
    const next = hours.find((h) => h.day === nextDay);
    if (next) return { open: false, text: `Closed · opens ${i === 1 ? 'tomorrow' : nextDay} at ${next.open}` };
  }
  return null;
}
const status = openStatus();
if (status) {
  $$('[data-open-status]').forEach((el) => { el.textContent = status.text; });
  const { day } = shopNow();
  $$(`[data-hours-table] tr[data-day="${day}"]`).forEach((row) => {
    row.classList.add('bg-forest-50', 'font-semibold');
    row.querySelector('th')?.insertAdjacentHTML('beforeend', ' <span class="ml-1 rounded-full bg-forest-800 px-2 py-0.5 text-[0.7rem] font-semibold text-white">Today</span>');
  });
}

/* ---------- Weekly offer countdown (ends Sunday night) ---------- */
const countdowns = $$('[data-countdown]');
if (countdowns.length) {
  const { day, minutes } = shopNow();
  const daysLeft = (7 - DAYS.indexOf(day)) % 7; // 0 on Sunday
  const hoursLeft = Math.max(1, Math.ceil((24 * 60 - minutes) / 60));
  const text = daysLeft === 0 ? `Ends tonight (${hoursLeft}h left)` : daysLeft === 1 ? 'Ends tomorrow night' : `Ends in ${daysLeft} days`;
  countdowns.forEach((el) => { el.textContent = text; });
}

/* ---------- Shopping list (saved on this device) ---------- */
const STORE_KEY = 'marigold-list-v1';
const memoryStore = {};
const storage = {
  get() { try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch { return { ...memoryStore }; } },
  set(v) { try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch { Object.assign(memoryStore, v); } }
};
let list = storage.get();
for (const id of Object.keys(list)) if (!productIndex[id]) delete list[id];

const dialog = $('#basket');
const totalItems = () => Object.values(list).reduce((a, b) => a + b, 0);
const totalPrice = () => Object.entries(list).reduce((sum, [id, qty]) => sum + (productIndex[id]?.price || 0) * qty, 0);

function updateBadges() {
  const n = totalItems();
  $$('[data-basket-count]').forEach((el) => { el.textContent = String(n); el.hidden = n === 0; });
  $$('[data-basket-open]').forEach((el) => el.setAttribute('aria-label', n ? `Open your shopping list, ${n} item${n === 1 ? '' : 's'}` : 'Open your shopping list'));
}

function renderList() {
  const ul = $('[data-basket-items]');
  if (!ul) return;
  const entries = Object.entries(list);
  ul.innerHTML = '';
  for (const [id, qty] of entries) {
    const p = productIndex[id];
    const li = document.createElement('li');
    li.className = 'flex items-center gap-3 py-3';
    li.innerHTML = `
      <div class="min-w-0 flex-1">
        <p class="font-medium leading-snug"></p>
        <p class="text-sm text-stone-600"><span data-line-price></span> · per <span data-unit></span></p>
      </div>
      <div class="flex items-center rounded-full border border-stone-300 bg-white">
        <button type="button" class="grid size-10 place-items-center rounded-full hover:bg-stone-100" data-dec aria-label="">−</button>
        <span class="w-7 text-center font-semibold tabular-nums" data-qty></span>
        <button type="button" class="grid size-10 place-items-center rounded-full hover:bg-stone-100" data-inc aria-label="">+</button>
      </div>`;
    li.querySelector('p.font-medium').textContent = p.name;
    li.querySelector('[data-line-price]').textContent = money(p.price * qty);
    li.querySelector('[data-unit]').textContent = p.unit;
    li.querySelector('[data-qty]').textContent = String(qty);
    li.querySelector('[data-dec]').setAttribute('aria-label', `Remove one ${p.name}`);
    li.querySelector('[data-inc]').setAttribute('aria-label', `Add one more ${p.name}`);
    li.querySelector('[data-dec]').addEventListener('click', () => changeQty(id, -1));
    li.querySelector('[data-inc]').addEventListener('click', () => changeQty(id, 1));
    ul.append(li);
  }
  const empty = entries.length === 0;
  $('[data-basket-empty]').hidden = !empty;
  $('[data-basket-form]').hidden = empty;
  const total = $('[data-basket-total]');
  if (total) total.textContent = money(totalPrice());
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
  fillCollectionDays();
  renderList();
  if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
}
dialog?.addEventListener('close', () => lastFocus?.focus?.());
dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); // backdrop click

// Collection slots that fit the shop's hours; today's slots also respect the lead time.
const SLOT_TEXT = (config.slots || []);
function slotsFor(offset) {
  const { day, minutes } = shopNow();
  const dayName = DAYS[(DAYS.indexOf(day) + offset) % 7];
  const hours = (config.hours || []).find((h) => h.day === dayName);
  if (!hours) return [];
  const earliest = offset === 0 ? minutes + (config.leadTimeHours || 2) * 60 : 0;
  return SLOT_TEXT.filter((slot) => {
    const [start, end] = slot.split(/[–-]/).map((t) => toMinutes(t.trim()));
    return start >= toMinutes(hours.open) && end <= toMinutes(hours.close) && start >= earliest;
  });
}
function fillSlots(offset) {
  const select = $('#order-slot');
  if (!select) return;
  select.innerHTML = '';
  for (const s of slotsFor(offset)) select.add(new Option(s, s));
}
function fillCollectionDays() {
  const select = $('[data-collection-days]');
  if (!select || select.options.length) return;
  const idx = DAYS.indexOf(shopNow().day);
  for (let i = 0; i < 7; i++) {
    if (!slotsFor(i).length) continue;
    const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAYS[(idx + i) % 7];
    select.add(new Option(label, String(i)));
  }
  select.addEventListener('change', () => fillSlots(Number(select.value)));
  fillSlots(Number(select.value));
}

function orderMessage(form) {
  const data = new FormData(form);
  const lines = Object.entries(list).map(([id, qty]) => `• ${qty} × ${productIndex[id].name} (${productIndex[id].unit})`);
  return [
    `Hi ${config.shop || 'there'}, I'd like to order for collection:`,
    '',
    ...lines,
    '',
    `Estimated total: ${money(totalPrice())}`,
    `Collection: ${$('[data-collection-days]').selectedOptions[0]?.text || ''}, ${data.get('slot')}`,
    `Name: ${data.get('name')}`,
    data.get('notes') ? `Notes: ${data.get('notes')}` : null
  ].filter((l) => l !== null).join('\n');
}

const basketForm = $('[data-basket-form]');
basketForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!basketForm.reportValidity()) return;
  const url = `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(orderMessage(basketForm))}`;
  window.open(url, '_blank', 'noopener');
  announce('Opening WhatsApp with your list');
});

$('[data-basket-copy]')?.addEventListener('click', async () => {
  const text = orderMessage(basketForm);
  try { await navigator.clipboard.writeText(text); announce('List copied'); }
  catch {
    const area = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(area); area.select();
    try { document.execCommand('copy'); announce('List copied'); } catch { announce('Copy not available on this browser'); }
    area.remove();
  }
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

/* ---------- Contact form → email app (no server needed) ---------- */
const contact = $('[data-contact-form]');
contact?.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(contact);
  const error = $('[data-form-error]', contact);
  if (!String(data.get('name')).trim() || !String(data.get('message')).trim()) {
    error.classList.remove('hidden');
    (String(data.get('name')).trim() ? $('#c-msg') : $('#c-name')).focus();
    return;
  }
  error.classList.add('hidden');
  const body = `${data.get('message')}\n\nName: ${data.get('name')}${data.get('phone') ? `\nPhone: ${data.get('phone')}` : ''}`;
  const email = document.querySelector('a[href^="mailto:"]')?.getAttribute('href') || 'mailto:';
  location.href = `${email.split('?')[0]}?subject=${encodeURIComponent(String(data.get('topic')))}&body=${encodeURIComponent(body)}`;
});
