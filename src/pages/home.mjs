import { html } from '../lib/html.mjs';
import { site, departments, products, offersNotExpired, productById, hoursSummary } from '../lib/data.mjs';
import { Art } from '../components/Art.mjs';
import { Icon } from '../components/Icons.mjs';
import { SectionHeading, ProductCard, DeptCard, OfferCard } from '../components/Cards.mjs';
import { HoursTable, MapCard, OrderSteps, WhatsAppButton } from '../components/Store.mjs';

const heroArt = [
  ['alphonso-mangoes', 'col-start-1 row-start-1'],
  ['garam-masala', 'col-start-2 row-start-1 sm:translate-y-6'],
  ['green-chillies', 'col-start-3 row-start-1'],
  ['basmati-10kg', 'col-start-1 row-start-2 sm:-translate-y-2'],
  ['lamb-curry-cut', 'col-start-2 row-start-2 sm:translate-y-4'],
  ['garlic-naan', 'col-start-3 row-start-2 sm:-translate-y-1']
];

const popularSearches = ['basmati', 'paneer', 'lamb', 'chapati flour', 'mango', 'ghee'];

export default () => {
  const featured = products.filter((p) => p.tags.includes('popular')).slice(0, 8);
  const offers = offersNotExpired();
  const lead = offers[0];
  const leadProduct = lead && productById[lead.productId];
  return [{
    path: '/',
    title: 'Home',
    description: `${site.name}: fresh produce, a halal butcher counter, spices and world foods, with WhatsApp ordering and click-and-collect. Portfolio demonstration site.`,
    body: html`
    <section class="relative overflow-hidden">
      <div class="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-marigold-200/50 blur-3xl" aria-hidden="true"></div>
      <div class="container-x relative grid items-center gap-12 py-12 md:py-16 lg:grid-cols-[1.05fr_1fr] lg:py-24">
        <div>
          <p class="eyebrow">Your neighbourhood world-foods grocer</p>
          <h1 class="font-display text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-forest-900 sm:text-6xl">Fresh halal meat, spices &amp; world foods, <span class="text-marigold-700">ready when you are.</span></h1>
          <p class="mt-6 max-w-xl text-lg text-stone-700">Browse every aisle on your phone, build a list, and collect it in about ${site.collection.leadTimeHours} hours. Or just send us a WhatsApp.</p>
          <div class="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="/shop/" class="btn btn-primary h-13 px-6 text-base">Shop the aisles${Icon('arrow', 'size-5')}</a>
            ${WhatsAppButton({ className: 'h-13 px-6 text-base' })}
          </div>
          <ul class="mt-8 flex max-w-xl flex-wrap gap-3 text-sm">
            <li class="trust">${Icon('clock', 'size-5 text-forest-700')}<span data-open-status>${hoursSummary}</span></li>
            <li class="trust">${Icon('store', 'size-5 text-forest-700')}Click &amp; collect</li>
            <li class="trust">${Icon('truck', 'size-5 text-forest-700')}Free delivery £${site.collection.freeLocalDeliveryOver}+</li>
          </ul>
        </div>
        <div class="relative mx-auto w-full max-w-lg">
          <div class="relative rounded-[2.5rem] bg-forest-800 p-6 pb-16 shadow-2xl shadow-forest-900/25 sm:p-8 sm:pb-20">
            <div class="absolute inset-0 rounded-[2.5rem] bg-[radial-gradient(circle_at_30%_20%,rgba(242,168,29,.25),transparent_55%)]" aria-hidden="true"></div>
            <ul class="relative grid grid-cols-3 grid-rows-2 gap-4" aria-label="A selection of products">
              ${heroArt.map(([id, pos]) => {
                const p = productById[id];
                return html`<li class="${pos} grid aspect-square place-items-center rounded-3xl bg-cream/95 shadow-lg">${Art({ ...p.art, label: p.name, size: 110, className: 'size-[78%]' })}</li>`;
              })}
            </ul>
          </div>
          ${lead && leadProduct ? html`<div class="absolute -bottom-5 left-1/2 flex w-max -translate-x-1/2 items-center gap-3 rounded-2xl bg-white p-3 pr-5 shadow-xl" data-offer data-starts="${lead.starts}" data-ends="${lead.ends}">
            <span class="grid size-12 place-items-center rounded-xl bg-marigold-100">${Art({ ...leadProduct.art, size: 44, className: 'size-10' })}</span>
            <span class="text-sm leading-tight"><span class="block text-xs font-semibold uppercase tracking-wider text-chilli">Demo offer</span><span class="font-semibold">${lead.title}</span></span>
          </div>` : ''}
        </div>
      </div>
      <div class="container-x">
        <div class="flex flex-wrap items-center gap-2 border-t border-stone-200 pt-6 text-sm">
          <span class="mr-1 text-stone-600">Popular searches:</span>
          ${popularSearches.map((q) => html`<a class="chip" href="/shop/?q=${encodeURIComponent(q)}">${q}</a>`)}
        </div>
      </div>
    </section>

    <section class="container-x mt-20" aria-labelledby="dept-title">
      ${SectionHeading({ eyebrow: 'Shop by department', title: html`<span id="dept-title">Everything for the week’s cooking</span>`, action: { href: '/shop/', label: 'View all products' } })}
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">${departments.map(DeptCard)}</div>
    </section>

    <section class="mt-24 bg-forest-50/70 py-16" aria-labelledby="offers-title">
      <div class="container-x">
        ${SectionHeading({ eyebrow: 'Offers', title: html`<span id="offers-title">Current best buys</span>`, intro: 'Each offer shows its end date. These are demonstration offers.', action: { href: '/offers/', label: 'All offers' } })}
        <div class="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:thin] lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0" data-offer-group data-offer-limit="4">
          ${offers.map((o, i) => html`<div class="w-[82%] shrink-0 snap-start sm:w-[45%] lg:w-auto" data-offer-slot ${i >= 4 ? html`hidden` : ''}>${OfferCard(o)}</div>`)}
        </div>
        <p class="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-stone-700" data-offers-empty ${offers.length ? html`hidden` : ''}>No demo offers are running right now.</p>
      </div>
    </section>

    <section class="container-x mt-20" aria-labelledby="popular-title">
      ${SectionHeading({ eyebrow: 'Customer favourites', title: html`<span id="popular-title">Popular right now</span>`, action: { href: '/shop/', label: 'Shop all' } })}
      <div class="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">${featured.map((p) => ProductCard(p))}</div>
    </section>

    <section class="container-x mt-24" aria-labelledby="how-title">
      ${SectionHeading({ eyebrow: 'Order your way', title: html`<span id="how-title">Collect in about ${site.collection.leadTimeHours} hours, no app needed</span>`, intro: 'No accounts or card details. Send your list on WhatsApp and pay when you collect.', action: { href: '/order/', label: 'How ordering works' } })}
      ${OrderSteps()}
    </section>

    <section class="container-x mt-24 grid gap-8 lg:grid-cols-[1fr_1.3fr]" aria-labelledby="visit-title">
      <div class="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
        <p class="eyebrow">Visit the shop</p>
        <h2 id="visit-title" class="font-display text-3xl font-semibold text-forest-900">Opening hours</h2>
        <p class="mt-2 flex items-center gap-2 font-medium text-forest-700">${Icon('clock', 'size-5')}<span data-open-status>Open daily</span></p>
        <div class="mt-5">${HoursTable()}</div>
        <p class="mt-4 text-xs text-stone-600">Demo hours. Bank holiday times may differ.</p>
      </div>
      ${MapCard()}
    </section>

    <section class="container-x mt-24" aria-labelledby="story-title">
      <div class="grid items-center gap-10 overflow-hidden rounded-[2rem] bg-ink p-8 text-stone-100 sm:p-12 lg:grid-cols-2">
        <div>
          <p class="eyebrow text-marigold-300">Our story (fictional)</p>
          <h2 id="story-title" class="font-display text-3xl font-semibold text-white sm:text-4xl">A corner shop that grew into the street’s pantry</h2>
          <p class="mt-4 text-stone-300">Marigold is an imagined family grocer: a busy butcher counter, shelves of spices from a dozen countries, and a team who know regulars by name. This site shows how a shop like that can be just as easy to use online.</p>
          <a href="/about/" class="btn mt-6 bg-marigold-400 text-ink hover:bg-marigold-300">Read about the demo${Icon('arrow', 'size-4')}</a>
        </div>
        <ul class="grid grid-cols-2 gap-4 text-sm">
          ${[['leaf', 'Fresh produce every morning'], ['check', 'Halal butcher counter'], ['basket', 'Ordering on WhatsApp'], ['star', 'Friendly local service']].map(([i, t]) => html`<li class="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">${Icon(i, 'size-6 text-marigold-300')}<p class="mt-3 font-medium text-white">${t}</p></li>`)}
        </ul>
      </div>
    </section>`
  }];
};
