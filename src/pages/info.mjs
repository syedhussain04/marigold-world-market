// Offers, How to order, About, Visit, Contact and 404 pages.
import { html } from '../lib/html.mjs';
import { site, offersNotExpired, products, hoursSummary } from '../lib/data.mjs';
import { Icon } from '../components/Icons.mjs';
import { OfferCard, ProductCard, SectionHeading } from '../components/Cards.mjs';
import { HoursTable, MapCard, OrderSteps, SpecialHours, WhatsAppButton } from '../components/Store.mjs';

const PageHeader = ({ eyebrow, title, intro }) => html`
  <section class="border-b border-stone-200 bg-white/60">
    <div class="container-x py-12 sm:py-16">
      <p class="eyebrow">${eyebrow}</p>
      <h1 class="font-display text-4xl font-semibold tracking-tight text-forest-900 sm:text-5xl">${title}</h1>
      ${intro ? html`<p class="mt-3 max-w-2xl text-lg text-stone-700">${intro}</p>` : ''}
    </div>
  </section>`;

const offersPage = () => {
  const onSale = products.filter((p) => typeof p.was === 'number' && p.was > p.price);
  const offers = offersNotExpired();
  return {
    path: '/offers/',
    title: 'Offers',
    description: 'Current demonstration offers on basmati, butchery, dairy and frozen favourites.',
    body: html`
      ${PageHeader({ eyebrow: 'Offers', title: 'Current best buys', intro: 'Each offer shows its end date and disappears when it ends. All offers on this site are demonstration content.' })}
      <section class="container-x py-12" aria-labelledby="featured-offers"><h2 id="featured-offers" class="sr-only">Featured offers</h2>
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-offer-group>${offers.map(OfferCard)}</div>
        <p class="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-stone-700" data-offers-empty ${offers.length ? html`hidden` : ''}>No demo offers are running right now.</p>
      </section>
      <section class="container-x" aria-labelledby="reduced-title">
        ${SectionHeading({ title: html`<span id="reduced-title">Reduced prices</span>`, intro: 'Everything with a lower price right now.' })}
        <div class="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">${onSale.map((p) => ProductCard(p))}</div>
      </section>`
  };
};

const orderPage = () => ({
  path: '/order/',
  title: 'How to order',
  description: 'Order by WhatsApp for click-and-collect, or local delivery over £40. No app, no account, pay on collection. Demonstration content.',
  body: html`
    ${PageHeader({ eyebrow: 'Click & collect · WhatsApp', title: 'Ordering made simple', intro: 'No app or account needed. Build your list, choose a slot, and we’ll have it packed and waiting.' })}
    <section class="container-x py-12" aria-labelledby="steps-title"><h2 id="steps-title" class="sr-only">Three simple steps</h2>${OrderSteps()}</section>
    <section class="container-x grid gap-6 lg:grid-cols-3">
      <div class="rounded-3xl bg-forest-800 p-7 text-white lg:col-span-2">
        <h2 class="font-display text-3xl font-semibold">Try the WhatsApp list</h2>
        <p class="mt-3 max-w-xl text-forest-100">Add a few products, open “My list” and press “Send on WhatsApp”. You’ll see the ready-made message a customer would send. The number is a reserved fictional number, so nothing is actually ordered.</p>
        <div class="mt-6 flex flex-col gap-3 sm:flex-row">
          <a href="/shop/" class="btn bg-white text-forest-900 hover:bg-cream">Start a list${Icon('arrow', 'size-4')}</a>
          <button type="button" class="btn border border-white/40 text-white hover:bg-white/10" data-basket-open>${Icon('basket')}Open my list</button>
        </div>
      </div>
      <div class="rounded-3xl border border-stone-200 bg-white p-7">
        <h2 class="text-lg font-semibold">Good to know</h2>
        <ul class="mt-4 space-y-3 text-sm text-stone-700">
          ${[
            `Orders are usually ready in about ${site.collection.leadTimeHours} hours.`,
            `Free local delivery on orders over £${site.collection.freeLocalDeliveryOver} (demo policy).`,
            'Butchery is weighed at the counter, so totals are estimates.',
            'Pay by card or cash when you collect.',
            'Can’t find something? Ask. We stock more in store than online.'
          ].map((t) => html`<li class="flex gap-2">${Icon('check', 'size-5 shrink-0 text-forest-700')}${t}</li>`)}
        </ul>
      </div>
    </section>
    <section class="container-x mt-16" aria-labelledby="faq-title">
      <h2 id="faq-title" class="font-display text-3xl font-semibold text-forest-900">Questions</h2>
      <div class="mt-6 divide-y divide-stone-200 rounded-3xl border border-stone-200 bg-white">
        ${[
          ['Do I need to download an app?', 'No. Ordering works through WhatsApp or a phone call, from any phone.'],
          ['Can I ask for a specific cut of meat?', 'Yes. Add a note to your list, such as “curry cut, medium pieces”, and the butcher will prepare it.'],
          ['What if an item is out of stock?', 'We’ll message you with the closest alternative before packing.'],
          ['Is this a real shop?', 'No. Marigold World Market is a portfolio demonstration. All details are fictional.']
        ].map(([q, a]) => html`<details class="group p-5 sm:p-6"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">${q}<span class="text-forest-700 transition-transform group-open:rotate-45 motion-reduce:transition-none">${Icon('plus')}</span></summary><p class="mt-3 text-stone-700">${a}</p></details>`)}
      </div>
    </section>`
});

const aboutPage = () => ({
  path: '/about/',
  title: 'About the shop',
  description: 'The (fictional) story of Marigold World Market, and what this portfolio demonstration is for.',
  body: html`
    ${PageHeader({ eyebrow: 'About us', title: 'A neighbourhood grocer, done properly online', intro: 'Marigold World Market is a fictional shop. Its story is written to show how an independent grocer can tell its own story online.' })}
    <section class="container-x grid gap-12 py-14 lg:grid-cols-[1.2fr_1fr]">
      <div class="prose-copy">
        <h2>Our story <span class="text-base font-normal text-stone-600">(fictional)</span></h2>
        <p>Marigold started as a small corner shop selling spices, rice and a few cuts of halal meat to neighbours who couldn’t find them anywhere else. Over the years the shelves filled with foods from across South Asia, the Middle East and Africa, and the butcher counter became the heart of the shop.</p>
        <p>Today the team still cuts meat to order, unpacks fresh produce every morning, and remembers how regulars like their chops. Ordering online is meant to feel the same: personal, quick, and without the fees of a big delivery app.</p>
        <h2>What we stand for</h2>
        <ul>
          <li><strong>Fresh first.</strong> Produce and meat arrive daily.</li>
          <li><strong>Halal you can trust.</strong> A real shop would name its certifying body here.</li>
          <li><strong>Fair prices.</strong> Regular offers on the staples families buy most.</li>
          <li><strong>Local service.</strong> Real people answer the phone and WhatsApp.</li>
        </ul>
      </div>
      <aside class="h-fit rounded-3xl border border-marigold-200 bg-marigold-50 p-7">
        <h2 class="flex items-center gap-2 text-lg font-semibold">${Icon('info', 'size-5 text-marigold-700')}About this demo</h2>
        <p class="mt-3 text-sm text-stone-800">This is a portfolio project showing what a modern, mobile-first website could do for an independent grocer.</p>
        <ul class="mt-4 space-y-2 text-sm text-stone-800">
          ${['Fast on 4G phones with no heavy plugins', 'Search, filters and dated offers', 'WhatsApp ordering with collection slots', 'Live “open now” status from real hours', 'Accessible, with keyboard and screen-reader support', 'Products and offers edited in simple data files'].map((t) => html`<li class="flex gap-2">${Icon('check', 'size-4 mt-0.5 shrink-0 text-forest-700')}${t}</li>`)}
        </ul>
        <p class="mt-4 text-xs text-stone-600">Names, prices, offers, the address and contact numbers are all fictional.</p>
      </aside>
    </section>`
});

const visitPage = () => ({
  path: '/visit/',
  title: 'Opening hours & directions',
  description: 'Opening hours, address and directions for Marigold World Market (demonstration content).',
  body: html`
    ${PageHeader({ eyebrow: 'Visit us', title: 'Opening hours & directions', intro: 'Pop in, or collect an order you sent on WhatsApp.' })}
    <section class="container-x grid gap-8 py-12 lg:grid-cols-[1fr_1.4fr]">
      <div class="space-y-6">
        <div class="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
          <h2 class="font-display text-2xl font-semibold text-forest-900">Opening hours</h2>
          <p class="mt-2 flex items-center gap-2 font-medium text-forest-700">${Icon('clock', 'size-5')}<span data-open-status>${hoursSummary}</span></p>
          <div class="mt-4">${HoursTable()}</div>
          ${SpecialHours()}
        </div>
        <div class="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
          <h2 class="font-display text-2xl font-semibold text-forest-900">Address</h2>
          <address class="mt-3 not-italic text-stone-800">${site.name}<br>${site.address.line1}<br>${site.address.town} ${site.address.postcode}</address>
          <ul class="mt-5 space-y-3 text-sm text-stone-700">
            <li class="flex gap-2">${Icon('pin', 'size-5 shrink-0 text-forest-700')}Placeholder for parking and bus-stop details. A real shop would add its own.</li>
            <li class="flex gap-2">${Icon('check', 'size-5 shrink-0 text-forest-700')}Step-free entrance (demo detail)</li>
          </ul>
        </div>
      </div>
      ${MapCard()}
    </section>`
});

const contactPage = () => ({
  path: '/contact/',
  title: 'Contact',
  description: 'Call, WhatsApp or email Marigold World Market (fictional contact details for demonstration).',
  body: html`
    ${PageHeader({ eyebrow: 'Contact', title: 'Talk to the team', intro: 'Questions about stock, special orders or catering? WhatsApp is usually quickest.' })}
    <section class="container-x grid gap-8 py-12 lg:grid-cols-[1fr_1.2fr]">
      <ul class="grid h-fit gap-4">
        <li><a class="contact-tile" href="tel:${site.phone.tel}"><span class="contact-icon">${Icon('phone', 'size-6')}</span><span><span class="block font-semibold">Call the shop</span><span class="text-stone-700">${site.phone.display}</span></span></a></li>
        <li><a class="contact-tile" href="https://wa.me/${site.whatsapp.number}" target="_blank" rel="noopener"><span class="contact-icon bg-[#e7f8ee] text-[#0b7a3c]">${Icon('whatsapp', 'size-6')}</span><span><span class="block font-semibold">WhatsApp</span><span class="text-stone-700">${site.whatsapp.display}</span></span></a></li>
        <li><a class="contact-tile" href="mailto:${site.email}"><span class="contact-icon">${Icon('mail', 'size-6')}</span><span><span class="block font-semibold">Email</span><span class="text-stone-700">${site.email}</span></span></a></li>
        <li><a class="contact-tile" href="/visit/"><span class="contact-icon">${Icon('pin', 'size-6')}</span><span><span class="block font-semibold">Visit</span><span class="text-stone-700">${site.address.line1}, ${site.address.town}</span></span></a></li>
      </ul>
      <form class="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8" data-contact-form novalidate>
        <h2 class="font-display text-2xl font-semibold text-forest-900">Send a message</h2>
        <p class="mt-1 text-sm text-stone-700">This form doesn’t send anything itself. It opens your email app with the message filled in, and you press Send there.</p>
        <div class="mt-6 grid gap-4 sm:grid-cols-2">
          <div><label class="label" for="c-name">Name</label><input class="input h-11 w-full" id="c-name" name="name" autocomplete="name" required></div>
          <div><label class="label" for="c-phone">Phone <span class="font-normal text-stone-500">(optional)</span></label><input class="input h-11 w-full" id="c-phone" name="phone" type="tel" autocomplete="tel"></div>
          <div class="sm:col-span-2"><label class="label" for="c-topic">Topic</label><select class="input h-11 w-full" id="c-topic" name="topic"><option>Stock question</option><option>Butchery special order</option><option>Catering or bulk order</option><option>Something else</option></select></div>
          <div class="sm:col-span-2"><label class="label" for="c-msg">Message</label><textarea class="input w-full py-2" id="c-msg" name="message" rows="5" required></textarea></div>
        </div>
        <p class="mt-3 hidden text-sm font-medium text-chilli" data-form-error role="alert">Please add your name and a message.</p>
        <button type="submit" class="btn btn-primary mt-5 h-12 w-full sm:w-auto">${Icon('mail')}Open email to send</button>
        <div class="mt-5 rounded-2xl bg-forest-50 p-4 text-sm text-stone-800 outline-none" data-contact-feedback tabindex="-1" hidden>
          <p class="font-semibold text-forest-900">Your email app should now open with your message ready.</p>
          <p class="mt-1">Nothing has been sent yet: press Send in your email app. If no email app opened, write to <a class="font-medium underline underline-offset-2" href="mailto:${site.email}">${site.email}</a> instead.</p>
          <button type="button" class="btn btn-ghost mt-3 h-11 border border-stone-300 bg-white" data-copy-email>${Icon('copy', 'size-4')}Copy email address</button>
        </div>
      </form>
    </section>`
});

const notFound = () => ({
  path: '/404.html',
  file: '404.html',
  title: 'Page not found',
  noCanonical: true,
  description: 'That page could not be found.',
  body: html`
    <section class="container-x py-24 text-center">
      <p class="eyebrow">404</p>
      <h1 class="font-display text-5xl font-semibold text-forest-900">That aisle doesn’t exist</h1>
      <p class="mt-4 text-lg text-stone-700">The page may have moved. Try the shop or a search.</p>
      <div class="mt-8 flex justify-center gap-3"><a href="/" class="btn btn-primary">Go home</a><a href="/shop/" class="btn btn-ghost border border-stone-300">Shop all aisles</a></div>
    </section>`
});

export default () => [offersPage(), orderPage(), aboutPage(), visitPage(), contactPage(), notFound()];
export { WhatsAppButton };
