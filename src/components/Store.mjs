// Store information blocks: opening hours, location card, ordering steps.
import { html } from '../lib/html.mjs';
import { site, formatDate, ukToday } from '../lib/data.mjs';
import { Icon } from './Icons.mjs';
import { whatsappHref } from './Chrome.mjs';

export const HoursTable = () => html`
  <table class="w-full text-sm" data-hours-table>
    <caption class="sr-only">Opening hours (demo)</caption>
    <tbody class="divide-y divide-stone-200">
      ${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
        const h = site.hours.find((x) => x.day === day);
        return html`<tr data-day="${day}"><th scope="row" class="py-2.5 pr-4 text-left font-medium">${day}</th><td class="py-2.5 text-right tabular-nums">${!h || h.closed ? 'Closed' : `${h.open} – ${h.close}`}</td></tr>`;
      })}
    </tbody>
  </table>`;

// Date-specific changes (bank holidays etc.). Past dates are dropped at build
// time and hidden in the browser once they pass.
export const SpecialHours = () => {
  const today = ukToday();
  const upcoming = (site.hoursExceptions || []).filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  if (!upcoming.length) return '';
  return html`
  <div class="mt-5 rounded-2xl bg-marigold-50 p-4" data-special-hours>
    <h3 class="text-sm font-semibold text-ink">Holiday and special hours <span class="font-normal text-stone-600">(demo)</span></h3>
    <ul class="mt-2 space-y-1 text-sm">
      ${upcoming.map((e) => html`<li class="flex justify-between gap-4" data-date="${e.date}"><span>${formatDate(e.date)} · ${e.label || 'Special hours'}</span><span class="shrink-0 whitespace-nowrap tabular-nums font-medium">${e.closed ? 'Closed' : `${e.open} – ${e.close}`}</span></li>`)}
    </ul>
  </div>`;
};

// A stylised, lightweight map illustration. It is decorative; the real
// directions link opens Google Maps in a new tab.
export const MapCard = () => html`
  <div class="relative overflow-hidden rounded-3xl border border-stone-200 bg-[#eef3e8]">
    <svg viewBox="0 0 600 360" class="h-full min-h-64 w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="600" height="360" fill="#eef3e8"/>
      <path d="M0 250 C120 230 200 290 330 260 S520 200 600 220 V360 H0z" fill="#cfe3c4"/>
      <path d="M-20 120 L620 80" stroke="#fff" stroke-width="26"/>
      <path d="M180 -20 L250 380" stroke="#fff" stroke-width="22"/>
      <path d="M380 -20 C360 120 420 220 400 380" stroke="#fff" stroke-width="18"/>
      <path d="M-20 300 L620 330" stroke="#fff" stroke-width="14"/>
      <path d="M-20 120 L620 80" stroke="#f7d58b" stroke-width="4" stroke-dasharray="14 10"/>
      <g fill="#dcd3c2">${[[40, 150], [80, 170], [290, 120], [320, 150], [460, 130], [500, 160], [60, 20], [300, 20], [470, 20], [270, 190]].map(([x, y]) => html`<rect x="${x}" y="${y}" width="56" height="36" rx="6"/>`)}</g>
      <circle cx="300" cy="104" r="44" fill="#14532d" opacity=".12"/>
      <path d="M300 52c-18 0-32 13-32 31 0 24 32 53 32 53s32-29 32-53c0-18-14-31-32-31z" fill="#14532d"/>
      <circle cx="300" cy="84" r="11" fill="#f2a81d"/>
    </svg>
    <div class="absolute inset-x-4 bottom-4 flex flex-col gap-3 rounded-2xl bg-white/95 p-4 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
      <p class="text-sm"><span class="font-semibold">${site.name}</span><br><span class="text-stone-600">${site.address.line1}, ${site.address.town} ${site.address.postcode}</span></p>
      <a class="btn btn-primary shrink-0" href="${site.directionsUrl}" target="_blank" rel="noopener">${Icon('directions', 'size-4')}Get directions<span class="sr-only"> (opens Google Maps in a new tab)</span></a>
    </div>
  </div>`;

export const OrderSteps = () => html`
  <ol class="grid gap-5 md:grid-cols-3">
    ${[
      ['basket', 'Build your list', 'Browse the aisles and tap “Add” on anything you need. Your list is saved on this device.'],
      ['clock', 'Pick a collection slot', `Choose a day and time. Orders are ready in about ${site.collection.leadTimeHours} hours.`],
      ['whatsapp', 'Send it on WhatsApp', 'Your list arrives as a tidy message. The team confirms, and you pay when you collect.']
    ].map(([icon, title, text], i) => html`
      <li class="relative rounded-3xl border border-stone-200 bg-white p-6">
        <span class="absolute right-5 top-5 font-display text-5xl font-semibold text-stone-200" aria-hidden="true">${i + 1}</span>
        <span class="grid size-12 place-items-center rounded-2xl bg-forest-50 text-forest-800">${Icon(icon, 'size-6')}</span>
        <h3 class="mt-4 text-lg font-semibold">${title}</h3>
        <p class="mt-2 text-sm text-stone-700">${text}</p>
      </li>`)}
  </ol>`;

export const WhatsAppButton = ({ label = 'Order on WhatsApp', className = '' } = {}) =>
  html`<a class="btn btn-whatsapp ${className}" href="${whatsappHref}" target="_blank" rel="noopener">${Icon('whatsapp')}${label}<span class="sr-only"> (opens WhatsApp)</span></a>`;
