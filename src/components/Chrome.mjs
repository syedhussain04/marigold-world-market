// Site chrome: demo banner, header, mobile menu, footer, sticky mobile bar
// and the shopping-list drawer. Shared by every page through the Base layout.
import { html } from '../lib/html.mjs';
import { site, departments, hoursSummary } from '../lib/data.mjs';
import { Icon } from './Icons.mjs';

export const Logo = ({ className = '' } = {}) => html`
  <a href="/" class="group inline-flex items-center gap-2.5 ${className}" aria-label="${site.name} home">
    <svg viewBox="0 0 40 40" class="size-9 shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="20" fill="#14532d"/>
      <g fill="#f2a81d">${Array.from({ length: 8 }, (_, i) => html`<ellipse cx="20" cy="10.5" rx="4" ry="7" transform="rotate(${i * 45} 20 20)"/>`)}</g>
      <circle cx="20" cy="20" r="5" fill="#b45309"/>
    </svg>
    <span class="leading-none">
      <span class="block font-display text-[1.35rem] font-semibold tracking-tight text-forest-900">Marigold</span>
      <span class="block text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-forest-700">World Market</span>
    </span>
  </a>`;

export const DemoBanner = () => html`
  <div class="bg-ink text-center text-[0.8rem] leading-snug text-stone-100">
    <p class="container-x py-2"><strong class="font-semibold text-marigold-300">Portfolio demo</strong> · Marigold World Market is a fictional shop. Prices, offers, stock and contact details are demonstration content.</p>
  </div>`;

const isActive = (href, path) => (href === '/' ? path === '/' : path.startsWith(href));

export const Header = ({ path }) => html`
  <header class="sticky top-0 z-40 border-b border-stone-200/80 bg-cream/90 backdrop-blur supports-[backdrop-filter]:bg-cream/80">
    <div class="hidden border-b border-stone-200/70 text-[0.82rem] text-stone-700 md:block">
      <div class="container-x flex h-9 items-center justify-between gap-6">
        <p class="flex items-center gap-2">${Icon('clock', 'size-4 text-forest-700')}<span data-open-status>${hoursSummary} · see hours</span></p>
        <ul class="flex items-center gap-6">
          <li class="flex items-center gap-1.5">${Icon('store', 'size-4 text-forest-700')}Click &amp; collect in ${site.collection.leadTimeHours} hours</li>
          <li class="flex items-center gap-1.5">${Icon('truck', 'size-4 text-forest-700')}Free local delivery over £${site.collection.freeLocalDeliveryOver}</li>
          <li><a class="flex min-h-7 items-center gap-1.5 font-medium text-forest-800 hover:text-forest-600" href="tel:${site.phone.tel}">${Icon('phone', 'size-4')}${site.phone.display}</a></li>
        </ul>
      </div>
    </div>
    <div class="container-x flex h-[4.25rem] items-center gap-4">
      ${Logo({ className: 'mr-auto lg:mr-4' })}
      <nav aria-label="Main" class="hidden lg:block">
        <ul class="flex items-center gap-1">
          ${site.nav.map((item) => html`<li><a href="${item.href}" class="nav-link" ${isActive(item.href, path) ? html`aria-current="page"` : ''}>${item.label}</a></li>`)}
        </ul>
      </nav>
      <form action="/shop/" method="get" role="search" class="ml-auto hidden md:block">
        <label for="header-search" class="sr-only">Search products</label>
        <div class="relative">
          <input id="header-search" name="q" type="search" placeholder="Search basmati, paneer, lamb…" autocomplete="off" class="input h-10 w-56 pl-9 xl:w-72">
          <span class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-stone-500">${Icon('search', 'size-4')}</span>
        </div>
      </form>
      <button type="button" class="btn btn-ghost relative h-11 px-3" data-basket-open>
        ${Icon('basket', 'size-5')}<span class="sr-only sm:not-sr-only">My list</span><span class="sr-only" data-basket-sr></span>
        <span class="count-badge" data-basket-count aria-hidden="true" hidden>0</span>
      </button>
      <button type="button" class="btn btn-ghost h-11 px-3 lg:hidden" data-menu-toggle aria-expanded="false" aria-controls="mobile-menu">
        ${Icon('menu', 'size-5')}<span class="sr-only">Menu</span>
      </button>
    </div>
    <div id="mobile-menu" class="max-h-[calc(100dvh-4.25rem)] overflow-y-auto overscroll-contain border-t border-stone-200 bg-cream lg:hidden" hidden>
      <div class="container-x space-y-5 py-5">
        <form action="/shop/" method="get" role="search">
          <label for="mobile-search" class="sr-only">Search products</label>
          <div class="relative">
            <input id="mobile-search" name="q" type="search" placeholder="Search products" class="input h-12 w-full pl-10">
            <span class="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-stone-500">${Icon('search', 'size-5')}</span>
          </div>
        </form>
        <nav aria-label="Mobile">
          <ul class="grid gap-1">
            ${site.nav.map((item) => html`<li><a href="${item.href}" class="flex items-center justify-between rounded-xl px-3 py-3 text-lg font-medium text-ink hover:bg-forest-50" ${isActive(item.href, path) ? html`aria-current="page"` : ''}>${item.label}${Icon('arrow', 'size-4 text-stone-400')}</a></li>`)}
          </ul>
        </nav>
        <div>
          <p class="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-600">Departments</p>
          <ul class="flex flex-wrap gap-2">
            ${departments.map((d) => html`<li><a class="chip" href="/shop/${d.slug}/">${d.name}</a></li>`)}
          </ul>
        </div>
      </div>
    </div>
  </header>`;

export const Footer = () => html`
  <footer class="mt-24 bg-forest-900 text-forest-50">
    <div class="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
      <div class="space-y-4">
        <div class="inline-flex rounded-2xl bg-cream px-3 py-2">${Logo()}</div>
        <p class="max-w-xs text-sm text-forest-100/85">${site.tagline}. A fictional shop built to show what an independent grocer's website can do.</p>
      </div>
      <div>
        <h2 class="footer-title">Shop</h2>
        <ul class="footer-list">
          ${departments.map((d) => html`<li><a href="/shop/${d.slug}/">${d.name}</a></li>`)}
        </ul>
      </div>
      <div>
        <h2 class="footer-title">Help</h2>
        <ul class="footer-list">
          <li><a href="/order/">How to order</a></li>
          <li><a href="/offers/">Current offers</a></li>
          <li><a href="/visit/">Opening hours &amp; directions</a></li>
          <li><a href="/about/">About us</a></li>
          <li><a href="/contact/">Contact</a></li>
        </ul>
      </div>
      <div>
        <h2 class="footer-title">Visit</h2>
        <address class="space-y-2 text-sm not-italic text-forest-100/90">
          <p>${site.address.line1}<br>${site.address.town} ${site.address.postcode}</p>
          <p><a class="underline-offset-4 hover:underline" href="tel:${site.phone.tel}">${site.phone.display}</a></p>
          <p><a class="underline-offset-4 hover:underline" href="mailto:${site.email}">${site.email}</a></p>
          <p data-open-status class="font-medium text-marigold-300">${hoursSummary}</p>
        </address>
      </div>
    </div>
    <div class="border-t border-white/10">
      <div class="container-x flex flex-col gap-2 py-6 pb-28 text-xs text-forest-100/75 sm:flex-row sm:justify-between md:pb-6">
        <p>© <span data-year>2026</span> Marigold World Market — portfolio demonstration. Not a real business.</p>
        <p>Contact numbers use Ofcom's reserved drama ranges.</p>
      </div>
    </div>
  </footer>`;

const waLink = (text) => `https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(text)}`;
export const whatsappHref = waLink(`Hi ${site.shortName}, I'd like to place an order for collection.`);

export const MobileBar = () => html`
  <nav aria-label="Quick actions" class="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_-12px_rgba(0,0,0,.25)] backdrop-blur md:hidden">
    <ul class="grid grid-cols-4">
      <li><a class="mobile-action" href="tel:${site.phone.tel}">${Icon('phone')}<span>Call</span></a></li>
      <li><a class="mobile-action text-[#0b7a3c]" href="${whatsappHref}" target="_blank" rel="noopener">${Icon('whatsapp')}<span>WhatsApp</span></a></li>
      <li><a class="mobile-action" href="${site.directionsUrl}" target="_blank" rel="noopener">${Icon('directions')}<span>Directions</span></a></li>
      <li><button type="button" class="mobile-action relative w-full" data-basket-open>${Icon('basket')}<span>My list</span><span class="sr-only" data-basket-sr></span><span class="count-badge right-[calc(50%-1.6rem)] top-1" data-basket-count aria-hidden="true" hidden>0</span></button></li>
    </ul>
  </nav>`;

export const BasketDrawer = () => html`
  <dialog id="basket" class="drawer" aria-labelledby="basket-title">
    <div class="flex h-full flex-col">
      <div class="flex items-center justify-between border-b border-stone-200 px-5 py-4">
        <h2 id="basket-title" class="font-display text-2xl font-semibold text-forest-900">Your shopping list</h2>
        <button type="button" class="btn btn-ghost size-11 p-0" data-basket-close aria-label="Close shopping list">${Icon('close')}</button>
      </div>
      <div class="flex-1 overflow-y-auto px-5 py-4">
        <p class="mb-4 flex gap-2 rounded-xl bg-marigold-50 p-3 text-sm text-stone-800">${Icon('info', 'size-5 shrink-0 text-marigold-700')}<span>Build a list, choose a collection slot and send it to the shop on WhatsApp. You pay when you collect. <strong>Demo:</strong> the number is fictional.</span></p>
        <ul data-basket-items class="divide-y divide-stone-200"></ul>
        <div data-basket-empty class="py-10 text-center text-stone-600">
          <p class="font-medium text-ink">Your list is empty.</p>
          <p class="mt-1 text-sm">Tap “Add to list” on any product to start.</p>
          <a href="/shop/" class="btn btn-primary mt-5">Browse the shop</a>
        </div>
        <form data-basket-form class="mt-6 space-y-4" hidden>
          <div class="flex items-baseline justify-between border-t border-stone-200 pt-4 text-sm text-forest-800" data-basket-savings-row hidden>
            <span class="font-medium">Offer savings</span>
            <span class="font-semibold tabular-nums" data-basket-savings>£0.00</span>
          </div>
          <div class="flex items-baseline justify-between border-t border-stone-200 pt-4">
            <span class="font-medium">Estimated total</span>
            <span class="font-display text-2xl font-semibold" data-basket-total>£0.00</span>
          </div>
          <p class="text-xs text-stone-600">Demo prices. Butchery items are weighed at the counter, so the final price may vary.</p>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="label" for="order-name">Your name</label>
              <input class="input h-11 w-full" id="order-name" name="name" autocomplete="given-name" required>
            </div>
            <div>
              <label class="label" for="order-day">Collection day</label>
              <select class="input h-11 w-full" id="order-day" name="day" data-collection-days required></select>
            </div>
            <div class="sm:col-span-2">
              <label class="label" for="order-slot">Collection time</label>
              <select class="input h-11 w-full" id="order-slot" name="slot" required>
                ${site.collection.slots.map((s) => html`<option>${s}</option>`)}
              </select>
              <p class="mt-1 text-xs text-stone-600">UK time. Days and times update each time you open your list.</p>
              <p class="mt-2 text-sm font-medium text-chilli" data-slot-error role="alert" hidden></p>
            </div>
            <div class="sm:col-span-2">
              <label class="label" for="order-notes">Notes for the butcher or team <span class="font-normal text-stone-500">(optional)</span></label>
              <textarea class="input w-full py-2" id="order-notes" name="notes" rows="2" placeholder="e.g. curry cut, medium pieces"></textarea>
            </div>
          </div>
          <div class="grid gap-2 sm:grid-cols-2">
            <button type="submit" class="btn btn-whatsapp h-12">${Icon('whatsapp')}Send on WhatsApp</button>
            <button type="button" class="btn btn-ghost h-12 border border-stone-300" data-basket-copy>${Icon('copy')}Copy list</button>
          </div>
          <button type="button" class="mx-auto flex items-center gap-1.5 text-sm text-stone-600 underline-offset-4 hover:underline" data-basket-clear>${Icon('trash', 'size-4')}Clear list</button>
        </form>
      </div>
    </div>
  </dialog>
  <div class="sr-only" aria-live="polite" data-live></div>
  <div class="toast" data-toast aria-hidden="true" hidden></div>`;
