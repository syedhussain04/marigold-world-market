// Base page layout: SEO head, structured data, chrome and scripts.
import { html, raw } from '../lib/html.mjs';
import { site, products } from '../lib/data.mjs';
import { IconSprite } from '../components/Icons.mjs';
import { DemoBanner, Header, Footer, MobileBar, BasketDrawer } from '../components/Chrome.mjs';
import { productIndexScript } from '../components/Cards.mjs';

const DAY_SCHEMA = { Monday: 'Mo', Tuesday: 'Tu', Wednesday: 'We', Thursday: 'Th', Friday: 'Fr', Saturday: 'Sa', Sunday: 'Su' };

const jsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'GroceryStore',
  name: `${site.name} (portfolio demo)`,
  description: site.description,
  url: site.url,
  telephone: site.phone.tel,
  email: site.email,
  address: {
    '@type': 'PostalAddress',
    streetAddress: site.address.line1,
    addressLocality: site.address.town,
    postalCode: site.address.postcode,
    addressCountry: 'GB'
  },
  geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng },
  openingHours: site.hours.map((h) => `${DAY_SCHEMA[h.day]} ${h.open}-${h.close}`)
});

export const Base = ({ path, title, description, body, assets }) => {
  const fullTitle = path === '/' ? `${site.name} · ${site.tagline}` : `${title} · ${site.name}`;
  const canonical = new URL(path, site.url).href;
  return html`<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${fullTitle}</title>
  <meta name="description" content="${description}">
  ${site.noindex ? html`<meta name="robots" content="noindex, nofollow">` : ''}
  <link rel="canonical" href="${canonical}">
  <meta name="theme-color" content="#14532d">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="${site.locale}">
  <meta property="og:site_name" content="${site.name}">
  <meta property="og:title" content="${fullTitle}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${new URL('/og-image.png', site.url).href}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="stylesheet" href="${assets.css}">
  <script type="module" src="${assets.js}"></script>
  <script type="application/ld+json">${raw(JSON.stringify(jsonLd()).replace(/</g, '\\u003c'))}</script>
</head>
<body class="min-h-screen bg-cream font-sans text-ink antialiased" data-path="${path}">
  ${IconSprite()}
  <a href="#main" class="skip-link">Skip to content</a>
  ${DemoBanner()}
  ${Header({ path })}
  <main id="main" tabindex="-1">${body}</main>
  ${Footer()}
  ${MobileBar()}
  ${BasketDrawer()}
  ${productIndexScript(products)}
  <script type="application/json" id="site-config">${raw(JSON.stringify({ hours: site.hours, timezone: site.timezone, whatsapp: site.whatsapp.number, shop: site.shortName, leadTimeHours: site.collection.leadTimeHours, slots: site.collection.slots }).replace(/</g, '\\u003c'))}</script>
</body>
</html>`;
};
