import { html } from '../lib/html.mjs';
import { site, departments, products, productsIn, deptBySlug, TAG_LABELS } from '../lib/data.mjs';
import { Icon } from '../components/Icons.mjs';
import { Art } from '../components/Art.mjs';
import { ProductCard } from '../components/Cards.mjs';

const FILTER_TAGS = ['halal', 'vegan', 'gluten-free'];

const ShopView = ({ dept }) => {
  const items = dept ? productsIn(dept.slug) : products;
  return html`
  <section class="border-b border-stone-200 bg-white/60">
    <div class="container-x py-10 sm:py-14">
      <nav aria-label="Breadcrumb" class="mb-4 text-sm text-stone-600">
        <ol class="flex flex-wrap items-center gap-1.5">
          <li><a class="hover:text-forest-700 hover:underline" href="/">Home</a></li>
          <li aria-hidden="true">/</li>
          ${dept
            ? html`<li><a class="hover:text-forest-700 hover:underline" href="/shop/">Shop</a></li><li aria-hidden="true">/</li><li aria-current="page" class="font-medium text-ink">${dept.name}</li>`
            : html`<li aria-current="page" class="font-medium text-ink">Shop</li>`}
        </ol>
      </nav>
      <div class="flex items-center gap-5">
        ${dept ? html`<span class="hidden size-20 shrink-0 place-items-center rounded-3xl sm:grid" style="background:${dept.tint}">${Art({ ...dept.art, size: 64, className: 'size-16' })}</span>` : ''}
        <div>
          <h1 class="font-display text-4xl font-semibold tracking-tight text-forest-900 sm:text-5xl">${dept ? dept.name : 'Shop all aisles'}</h1>
          <p class="mt-2 max-w-2xl text-stone-700">${dept ? dept.blurb : `Search ${products.length} demonstration products across ${departments.length} departments, then send your list on WhatsApp.`}</p>
        </div>
      </div>
    </div>
  </section>

  <div class="container-x py-8" data-shop>
    <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <form class="relative w-full lg:max-w-md" role="search" data-shop-search>
        <label for="shop-q" class="sr-only">Search ${dept ? dept.name : 'all products'}</label>
        <input id="shop-q" name="q" type="search" class="input h-12 w-full pl-11" placeholder="Search ${dept ? dept.name.toLowerCase() : 'products'}…" autocomplete="off">
        <span class="pointer-events-none absolute inset-y-0 left-4 flex items-center text-stone-500">${Icon('search', 'size-5')}</span>
      </form>
      <div class="flex flex-wrap items-center gap-2">
        <fieldset class="flex flex-wrap gap-2">
          <legend class="sr-only">Dietary filters</legend>
          ${FILTER_TAGS.map((t) => html`<label class="toggle-chip"><input type="checkbox" name="tag" value="${t}" class="peer sr-only"><span>${TAG_LABELS[t]}</span></label>`)}
          <label class="toggle-chip"><input type="checkbox" name="sale" value="1" class="peer sr-only"><span>On offer</span></label>
        </fieldset>
        <label for="shop-sort" class="sr-only">Sort products</label>
        <select id="shop-sort" class="input h-10 pr-8 text-sm" data-shop-sort>
          <option value="featured">Sort: Featured</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>
    </div>

    <nav aria-label="Departments" class="-mx-4 mt-5 overflow-x-auto px-4 pb-2">
      <ul class="flex gap-2 whitespace-nowrap">
        <li><a class="chip" href="/shop/" ${!dept ? html`aria-current="page"` : ''}>All</a></li>
        ${departments.map((d) => html`<li><a class="chip" href="/shop/${d.slug}/" ${dept?.slug === d.slug ? html`aria-current="page"` : ''}>${d.name}</a></li>`)}
      </ul>
    </nav>

    <p class="mt-6 text-sm text-stone-600" aria-live="polite" data-result-count>${items.length} products</p>
    <div class="mt-4 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4" data-product-grid>
      ${items.map((p) => ProductCard(p, { headingLevel: 2 }))}
    </div>
    <div class="py-16 text-center" data-no-results hidden>
      <p class="font-display text-2xl font-semibold text-forest-900">No products match that search.</p>
      <p class="mt-2 text-stone-700">Try another word, clear the filters, or ask us on WhatsApp. We stock far more in store.</p>
      <div class="mt-5 flex justify-center gap-3">
        <button type="button" class="btn btn-ghost border border-stone-300" data-clear-filters>Clear filters</button>
        <a class="btn btn-whatsapp" href="https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(`Hi ${site.shortName}, do you stock `)}" target="_blank" rel="noopener">${Icon('whatsapp')}Ask on WhatsApp</a>
      </div>
    </div>
  </div>`;
};

export default () => [
  {
    path: '/shop/',
    title: 'Shop all aisles',
    description: `Search and browse ${products.length} demonstration products: fresh produce, halal butchery, spices, rice, bakery, dairy and world pantry staples.`,
    body: ShopView({})
  },
  ...departments.map((d) => ({
    path: `/shop/${d.slug}/`,
    title: d.name,
    description: `${d.name} at ${site.name}. ${d.blurb}`,
    body: ShopView({ dept: deptBySlug[d.slug] })
  }))
];
