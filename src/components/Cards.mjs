// Reusable cards: products, departments, offers, and section headings.
import { html, raw } from '../lib/html.mjs';
import { deptBySlug, formatDate, formatPrice, productById, productsIn, TAG_LABELS } from '../lib/data.mjs';
import { Art } from './Art.mjs';
import { Icon } from './Icons.mjs';

const TAG_STYLE = {
  halal: 'bg-forest-50 text-forest-800',
  vegan: 'bg-lime-50 text-lime-800',
  'gluten-free': 'bg-amber-50 text-amber-900',
  popular: 'bg-marigold-100 text-marigold-900',
  new: 'bg-sky-50 text-sky-800'
};

export const SectionHeading = ({ eyebrow, title, intro, action }) => html`
  <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div class="max-w-2xl">
      ${eyebrow ? html`<p class="eyebrow">${eyebrow}</p>` : ''}
      <h2 class="font-display text-3xl font-semibold tracking-tight text-forest-900 sm:text-4xl">${title}</h2>
      ${intro ? html`<p class="mt-3 text-stone-700">${intro}</p>` : ''}
    </div>
    ${action ? html`<a href="${action.href}" class="btn btn-ghost self-start border border-stone-300 sm:self-auto">${action.label}${Icon('arrow', 'size-4')}</a>` : ''}
  </div>`;

// Real photography: run `npm run images` and set "image": "<file-name-without-extension>"
// on a product. Falls back to the SVG illustration when no image is set.
const Photo = (p) => html`
  <picture class="contents">
    <source type="image/avif" srcset="/images/${p.image}-480.avif 480w, /images/${p.image}-960.avif 960w" sizes="(min-width: 1024px) 25vw, 50vw">
    <source type="image/webp" srcset="/images/${p.image}-480.webp 480w, /images/${p.image}-960.webp 960w" sizes="(min-width: 1024px) 25vw, 50vw">
    <img src="/images/${p.image}-960.webp" alt="${p.name}" width="960" height="720" loading="lazy" decoding="async" class="size-full object-cover">
  </picture>`;

export const ProductCard = (p, { headingLevel = 3 } = {}) => {
  const dept = deptBySlug[p.dept];
  const H = `h${headingLevel}`;
  const onSale = typeof p.was === 'number' && p.was > p.price;
  return html`
  <article class="product-card group" data-product
    data-id="${p.id}" data-name="${p.name}" data-dept="${p.dept}" data-tags="${p.tags.join(' ')}"
    data-price="${p.price}" data-unit="${p.unit}" data-sale="${onSale ? '1' : '0'}" data-search="${`${p.name} ${dept.name} ${p.desc} ${p.tags.join(' ')}`.toLowerCase()}">
    <div class="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-xl" style="background:${dept.tint}">
      ${p.image ? Photo(p) : Art({ ...p.art, size: 140, className: 'h-[72%] w-auto transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none' })}
      ${onSale ? html`<span class="absolute left-3 top-3 rounded-full bg-chilli px-2.5 py-1 text-xs font-bold text-white">Offer</span>` : ''}
    </div>
    <div class="flex flex-1 flex-col pt-3 sm:pt-4">
      <p class="truncate text-[0.68rem] font-medium uppercase tracking-wider text-stone-600 sm:text-xs">${dept.name}</p>
      <${H} class="mt-1 text-[0.95rem] font-semibold leading-snug text-ink sm:text-[1.05rem]">${p.name}</${H}>
      <p class="mt-1 hidden text-sm text-stone-600 sm:block">${p.desc}</p>
      ${p.tags.length ? html`<ul class="mt-2 flex flex-wrap gap-1 sm:mt-3 sm:gap-1.5" aria-label="Product tags">${p.tags.map((t) => html`<li class="rounded-full px-2 py-0.5 text-[0.72rem] font-semibold ${TAG_STYLE[t] || 'bg-stone-100 text-stone-700'}">${TAG_LABELS[t] || t}</li>`)}</ul>` : ''}
      <div class="mt-auto flex flex-col gap-2.5 pt-3 sm:flex-row sm:items-end sm:justify-between sm:gap-3 sm:pt-4">
        <p class="leading-tight">
          <span class="font-display text-xl font-semibold text-forest-900 sm:text-2xl">${formatPrice(p.price)}</span>
          ${onSale ? html`<s class="ml-1 text-sm text-stone-500"><span class="sr-only">was </span>${formatPrice(p.was)}</s>` : ''}
          <span class="block text-xs text-stone-600">per ${p.unit} · demo price</span>
        </p>
        <button type="button" class="btn btn-primary h-11 w-full shrink-0 px-3.5 sm:w-auto" data-add aria-label="Add ${p.name} to your list">${Icon('plus', 'size-4')}<span>Add</span></button>
      </div>
    </div>
  </article>`;
};

export const DeptCard = (d) => html`
  <a href="/shop/${d.slug}/" class="dept-card group">
    <span class="grid size-20 shrink-0 place-items-center rounded-2xl transition-transform duration-300 group-hover:-rotate-3 motion-reduce:transition-none" style="background:${d.tint}">${Art({ ...d.art, size: 64, className: 'size-16' })}</span>
    <span class="min-w-0">
      <span class="block font-semibold text-ink group-hover:text-forest-700">${d.name}</span>
      <span class="mt-0.5 block text-sm text-stone-600">${productsIn(d.slug).length} demo products</span>
    </span>
    <span class="ml-auto text-stone-400 transition-transform group-hover:translate-x-1 motion-reduce:transition-none">${Icon('arrow', 'size-5')}</span>
  </a>`;

const OFFER_STYLE = {
  green: 'from-forest-800 to-forest-700 text-white',
  red: 'from-[#7f1d2d] to-[#b23a48] text-white',
  gold: 'from-marigold-400 to-marigold-300 text-ink',
  blue: 'from-[#173a5e] to-[#2f6f9f] text-white'
};

export const OfferCard = (o) => {
  const p = productById[o.productId];
  return html`
  <article class="offer-card bg-gradient-to-br ${OFFER_STYLE[o.style] || OFFER_STYLE.green}" data-offer data-starts="${o.starts}" data-ends="${o.ends}">
    <div class="relative z-10 flex h-full flex-col pr-16 sm:pr-20">
      <p class="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur">${Icon('tag', 'size-3.5')}${o.badge}</p>
      <h3 class="mt-4 font-display text-2xl font-semibold leading-tight">${o.title}</h3>
      <p class="mt-2 text-sm opacity-90">${o.detail}</p>
      <p class="mt-auto pt-5 text-xs font-medium opacity-90"><span data-countdown>Ends ${formatDate(o.ends)}</span> · demo offer</p>
      ${p ? html`<button type="button" class="btn mt-3 w-fit bg-white text-forest-900 hover:bg-cream" data-add-id="${p.id}" aria-label="Add ${p.name} to your list">${Icon('plus', 'size-4')}Add to list</button>` : ''}
    </div>
    ${p ? Art({ ...p.art, size: 150, className: 'pointer-events-none absolute -bottom-4 -right-5 size-28 opacity-95 drop-shadow-xl' }) : ''}
  </article>`;
};

// Product data the browser needs for offer buttons (which aren't product cards).
export const productIndexScript = (items) =>
  html`<script type="application/json" id="product-index">${raw(JSON.stringify(
    Object.fromEntries(items.map((p) => [p.id, { name: p.name, price: p.price, unit: p.unit }]))
  ).replace(/</g, '\\u003c'))}</script>`;
