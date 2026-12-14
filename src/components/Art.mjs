// Original SVG product illustrations. Each type is drawn in a 120×120 box and
// coloured from the product's data (a = main colour, b = accent colour).
// To use real photography instead, set `image` on a product (see README).
import { html, raw } from '../lib/html.mjs';

const shadow = '<ellipse cx="60" cy="104" rx="34" ry="6" fill="#000" opacity=".08"/>';
const shine = (x, y, r = 7) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="#fff" opacity=".35" transform="rotate(-30 ${x} ${y})"/>`;

const shapes = {
  fruit: (a, b) => `${shadow}
    <circle cx="60" cy="64" r="34" fill="${a}"/>
    <path d="M60 64c-14 0-24-12-24-12s8 26 24 30c16-4 24-30 24-30s-10 12-24 12z" fill="#000" opacity=".08"/>
    ${shine(46, 50, 9)}
    <path d="M60 31c0-8 3-13 7-16" stroke="#5b3a1a" stroke-width="3.5" stroke-linecap="round" fill="none"/>
    <path d="M64 24c8-9 20-9 24-6-4 9-15 13-24 6z" fill="${b}"/>`,
  chilli: (a, b) => `${shadow}
    <path d="M34 34c10-4 22 2 30 16s16 34 24 44c-16-2-34-14-44-28S26 38 34 34z" fill="${a}"/>
    <path d="M44 44c8 4 14 14 20 26" stroke="#fff" stroke-width="3" opacity=".3" fill="none" stroke-linecap="round"/>
    <path d="M34 34c-4-6-2-12 2-16 2 6 6 8 10 10-6 0-8 2-12 6z" fill="${b}"/>
    <path d="M44 30c10-6 22-2 28 8" stroke="${b}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>`,
  leaf: (a, b) => `${shadow}
    <path d="M60 100V54" stroke="${b}" stroke-width="4" stroke-linecap="round"/>
    <path d="M60 60c-22-2-34-18-34-34 18 0 32 12 34 34z" fill="${a}"/>
    <path d="M60 60c22-2 34-18 34-34-18 0-32 12-34 34z" fill="${b}"/>
    <path d="M60 78c-18 0-30-12-32-26 16 0 30 8 32 26z" fill="${b}"/>
    <path d="M60 78c18 0 30-12 32-26-16 0-30 8-32 26z" fill="${a}"/>
    <path d="M60 30c-6 10-6 22 0 30 6-8 6-20 0-30z" fill="${a}" opacity=".85"/>`,
  root: (a, b) => `${shadow}
    <path d="M24 70c0-14 14-18 26-16 6-10 22-14 30-4 12-2 18 8 14 18-2 12-16 18-30 16-16 6-40 4-40-14z" fill="${a}"/>
    <path d="M40 66c10 2 22 0 32-6M52 78c10 0 22-4 30-10" stroke="${b}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>
    <circle cx="40" cy="58" r="3" fill="${b}" opacity=".6"/><circle cx="76" cy="56" r="3" fill="${b}" opacity=".6"/>`,
  meat: (a, b) => `${shadow}
    <rect x="16" y="78" width="88" height="20" rx="10" fill="#e7e5e4"/>
    <path d="M28 66c-6-20 10-38 34-38 20 0 34 12 32 28-2 18-20 28-38 28-14 0-24-6-28-18z" fill="${a}"/>
    <path d="M36 62c-2-12 10-24 26-24 14 0 24 8 22 20" stroke="${b}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>
    <path d="M46 70c10 4 22 2 30-6" stroke="${b}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>
    <circle cx="72" cy="52" r="6" fill="${b}"/>`,
  spice: (a, b) => `${shadow}
    <path d="M22 62h76c0 22-16 36-38 36S22 84 22 62z" fill="#a16207"/>
    <path d="M22 62h76c0 4-2 8-4 10H26c-2-2-4-6-4-10z" fill="#000" opacity=".12"/>
    <ellipse cx="60" cy="62" rx="38" ry="9" fill="${b}"/>
    <path d="M28 62c4-16 18-26 32-26s28 10 32 26c-10 6-54 6-64 0z" fill="${a}"/>
    ${shine(48, 48, 7)}
    <circle cx="66" cy="44" r="2" fill="#fff" opacity=".4"/><circle cx="74" cy="52" r="1.6" fill="#fff" opacity=".35"/>`,
  sack: (a, b) => `${shadow}
    <path d="M36 30h48l-4 8c12 10 18 28 16 46-2 12-12 18-36 18s-34-6-36-18c-2-18 4-36 16-46z" fill="${a}"/>
    <path d="M36 30h48l-4 8H40z" fill="#000" opacity=".12"/>
    <path d="M38 24c8 6 36 6 44 0l2 6H36z" fill="${b}"/>
    <rect x="38" y="58" width="44" height="26" rx="6" fill="${b}"/>
    <rect x="44" y="65" width="32" height="4" rx="2" fill="#fff" opacity=".8"/>
    <rect x="48" y="73" width="24" height="3" rx="1.5" fill="#fff" opacity=".55"/>`,
  bread: (a, b) => `${shadow}
    <path d="M18 70c0-18 18-34 42-34s42 16 42 34c0 14-18 24-42 24S18 84 18 70z" fill="${a}"/>
    <path d="M18 70c0 14 18 24 42 24s42-10 42-24c-6 10-22 16-42 16S24 80 18 70z" fill="${b}" opacity=".55"/>
    <path d="M38 52c4 6 4 14 0 20M56 46c4 8 4 18 0 26M74 50c4 6 4 14 0 20" stroke="${b}" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>
    ${shine(44, 50, 8)}`,
  dairy: (a, b) => `${shadow}
    <path d="M34 40h52l-6 60H40z" fill="${a}" stroke="#e7e5e4" stroke-width="2"/>
    <rect x="30" y="30" width="60" height="12" rx="4" fill="${b}"/>
    <path d="M38 58h44l-2 20H40z" fill="${b}" opacity=".9"/>
    <rect x="46" y="64" width="28" height="4" rx="2" fill="#fff"/>
    <path d="M44 46h6l-3 42h-4z" fill="#fff" opacity=".6"/>`,
  jar: (a, b) => `${shadow}
    <rect x="32" y="24" width="56" height="14" rx="4" fill="${b}"/>
    <path d="M30 40h60v50c0 6-4 10-10 10H40c-6 0-10-4-10-10z" fill="${a}"/>
    <rect x="34" y="56" width="52" height="24" rx="4" fill="#fff8ec"/>
    <rect x="42" y="63" width="36" height="4" rx="2" fill="${b}"/>
    <rect x="46" y="71" width="28" height="3" rx="1.5" fill="${b}" opacity=".6"/>
    <path d="M36 44h6v46h-6z" fill="#fff" opacity=".3"/>`,
  bottle: (a, b) => `${shadow}
    <rect x="52" y="14" width="16" height="10" rx="2" fill="${b}"/>
    <path d="M54 24h12v12c10 6 16 14 16 26v30c0 6-4 10-10 10H48c-6 0-10-4-10-10V62c0-12 6-20 16-26z" fill="${a}"/>
    <rect x="40" y="62" width="40" height="22" rx="4" fill="#fff8ec"/>
    <rect x="46" y="68" width="28" height="4" rx="2" fill="${b}"/>
    <rect x="50" y="76" width="20" height="3" rx="1.5" fill="${b}" opacity=".6"/>
    <path d="M44 56c2-6 6-10 10-12v54h-6c-2 0-4-2-4-4z" fill="#fff" opacity=".25"/>`,
  box: (a, b) => `${shadow}
    <path d="M26 38l34-14 34 14v52l-34 12-34-12z" fill="${a}"/>
    <path d="M60 52v50l34-12V38z" fill="#000" opacity=".14"/>
    <path d="M26 38l34 14 34-14-34-14z" fill="#fff" opacity=".25"/>
    <path d="M32 58l22 8v18l-22-8z" fill="${b}"/>
    <path d="M36 64l14 5M36 70l10 4" stroke="${a}" stroke-width="2" stroke-linecap="round"/>`,
  egg: (a, b) => `${shadow}
    <rect x="18" y="66" width="84" height="26" rx="6" fill="#d6c7a8"/>
    <path d="M18 72h84" stroke="#bfae8c" stroke-width="2"/>
    <ellipse cx="38" cy="58" rx="13" ry="17" fill="${a}"/><ellipse cx="60" cy="54" rx="13" ry="17" fill="${b}" opacity=".9"/><ellipse cx="82" cy="58" rx="13" ry="17" fill="${a}"/>
    ${shine(34, 50, 4)}${shine(56, 46, 4)}${shine(78, 50, 4)}`
};

export const Art = ({ type = 'box', a = '#d97706', b = '#14532d', label = '', size = 120, className = '' }) => {
  const draw = shapes[type] || shapes.box;
  const labelled = Boolean(label);
  return html`<svg class="${className}" viewBox="0 0 120 120" width="${size}" height="${size}" ${raw(labelled ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true" focusable="false"')}>${raw(draw(a, b))}</svg>`;
};
