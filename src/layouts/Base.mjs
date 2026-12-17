// Base page layout: SEO head, structured data, chrome and scripts.
import { html, raw } from '../lib/html.mjs';
import { site, siteUrl, products, offersNotExpired } from '../lib/data.mjs';
import { IconSprite } from '../components/Icons.mjs';
import { DemoBanner, Header, Footer, MobileBar, BasketDrawer } from '../components/Chrome.mjs';
import { productIndexScript } from '../components/Cards.mjs';

const DAY_SCHEMA = { Monday: 'Mo', Tuesday: 'Tu', Wednesday: 'We', Thursday: 'Th', Friday: 'Fr', Saturday: 'Sa', Sunday: 'Su' };

const jsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'GroceryStore',
  name: `${site.name} (portfolio demo)`,
  description: site.description,
  url: siteUrl || undefined,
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
  openingHours: site.hours.filter((h) => !h.closed).map((h) => `${DAY_SCHEMA[h.day]} ${h.open}-${h.close}`)
});

// What the browser script needs: hours, collection rules and offers that
// haven't ended (multibuy pricing and expiry are checked in the browser too).
const siteConfig = () => ({
  hours: site.hours,
  exceptions: site.hoursExceptions || [],
  timezone: site.timezone,
  whatsapp: site.whatsapp.number,
  email: site.email,
  shop: site.shortName,
  leadTimeHours: site.collection.leadTimeHours,
  slots: site.collection.slots,
  offers: offersNotExpired().map(({ id, title, productId, starts, ends, multibuy }) => ({ id, title, productId, starts, ends, multibuy }))
});

export const Base = ({ path, title, description, body, assets, noCanonical = false }) => {
  const fullTitle = path === '/' ? `${site.name} · ${site.tagline}` : `${title} · ${site.name}`;
  // URL tags only when the real deployment address is known (see siteUrl in data.mjs).
  const canonical = siteUrl && !noCanonical ? new URL(path, siteUrl).href : '';
  const ogImage = siteUrl && assets.ogImage ? new URL(assets.ogImage, siteUrl).href : '';
  return html`<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${fullTitle}</title>
  <meta name="description" content="${description}">
  ${site.noindex ? html`<meta name="robots" content="noindex, nofollow">` : ''}
  ${canonical ? html`<link rel="canonical" href="${canonical}">` : ''}
  <meta name="theme-color" content="#14532d">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  ${assets.touchIcon ? html`<link rel="apple-touch-icon" href="${assets.touchIcon}">` : ''}
  <meta property="og:type" content="website">
  <meta property="og:locale" content="${site.locale}">
  <meta property="og:site_name" content="${site.name}">
  <meta property="og:title" content="${fullTitle}">
  <meta property="og:description" content="${description}">
  ${canonical ? html`<meta property="og:url" content="${canonical}">` : ''}
  ${ogImage ? html`<meta property="og:image" content="${ogImage}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` : ''}
  <meta name="twitter:card" content="${ogImage ? 'summary_large_image' : 'summary'}">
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
  <script type="application/json" id="site-config">${raw(JSON.stringify(siteConfig()).replace(/</g, '\\u003c'))}</script>
</body>
</html>`;
};
