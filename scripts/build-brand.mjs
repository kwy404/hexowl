// Writes the brand SVGs (logo, banners, social card, favicon) from one hand
// drawn owl: the small flat owl for the logo and favicon, the illustrated owl
// from site/illus.mjs for the banners and the social card. No fonts or images
// are embedded (text uses the system font stack).
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
import { hex, owl } from './owl.mjs';
import { owlPlate, starfield } from '../site/illus.mjs';
import { illusVars } from '../site/theme.mjs';

const FONT = "Georgia, 'Times New Roman', serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

/** Hex grid pattern definition. */
const grid = (id, stroke, opacity) =>
  `<pattern id="${id}" width="42" height="72.75" patternUnits="userSpaceOnUse" patternTransform="scale(0.8)">` +
  `<polygon points="${hex(21, 12.125, 14)}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="1.2"/>` +
  `<polygon points="${hex(0, 48.5, 14)}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="1.2"/>` +
  `<polygon points="${hex(42, 48.5, 14)}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="1.2"/>` +
  `</pattern>`;

function card(w, h, dark, { title, tagline, sub }, ratio = 0.62) {
  const bg1 = dark ? '#050a1c' : '#f8f2e4';
  const bg2 = dark ? '#0f1b40' : '#e9dcbc';
  const fg = dark ? '#e9ecf8' : '#17213f';
  const muted = dark ? '#d4ae5b' : '#7a5718';
  const s = h * ratio;
  const ox = Math.round(h * ratio * 0.32);
  const oy = Math.round((h - s) / 2);
  const tx = ox + s + Math.round(h * 0.12);
  // Fit each line in the space right of the owl (average glyph width ~0.55em).
  const fit = (size, str, k) => Math.round(Math.min(size, (w - tx - 48) / (str.length * k)) * 10) / 10;
  const t1 = fit(h * 0.24, title, 0.6);
  const t2 = fit(h * 0.068, tagline, 0.5);
  const t3 = fit(h * 0.052, sub, 0.62);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="hexowl: ${tagline}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>` +
    `<radialGradient id="glow" cx="0.2" cy="0.5" r="0.6"><stop offset="0" stop-color="${dark ? '#45d9c8' : '#b8892f'}" stop-opacity="${dark ? 0.2 : 0.22}"/><stop offset="1" stop-color="${dark ? '#45d9c8' : '#b8892f'}" stop-opacity="0"/></radialGradient>` +
    grid('hx', dark ? '#d4ae5b' : '#17213f', dark ? 0.09 : 0.07) +
    `</defs>` +
    `<rect width="${w}" height="${h}" fill="url(#g)"/><rect width="${w}" height="${h}" fill="url(#hx)"/><rect width="${w}" height="${h}" fill="url(#glow)"/>` +
    `<g style="fill: ${dark ? '#f4f1e4' : '#17213f'}" opacity="${dark ? 0.8 : 0.35}">${starfield(w, h, Math.round(w * h / 9000), 11).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>` +
    `<style>svg { ${illusVars(dark)} }</style>` +
    `<g transform="translate(${ox} ${oy}) scale(${+(s / 200).toFixed(4)})">${owlPlate('og')}</g>` +
    `<text x="${tx}" y="${Math.round(h * 0.47)}" font-family="${FONT}" font-size="${t1}" font-weight="700" letter-spacing="-1" fill="${fg}">${title}</text>` +
    `<text x="${tx}" y="${Math.round(h * 0.62)}" font-family="${FONT}" font-size="${t2}" fill="${muted}">${tagline}</text>` +
    `<text x="${tx}" y="${Math.round(h * 0.76)}" font-family="${MONO}" font-size="${t3}" fill="${dark ? '#45d9c8' : '#0b6e64'}">${sub}</text>` +
    `</svg>\n`
  );
}

const text = {
  title: 'hexowl',
  tagline: 'Bytes to base64 and hex, the way the spec says.',
  sub: 'toBase64 / fromBase64 / toHex / fromHex / setFrom*',
};

const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" role="img" aria-label="hexowl logo">${owl()}</svg>\n`;
mkdirSync(root + 'assets', { recursive: true });
mkdirSync(root + 'docs', { recursive: true });
writeFileSync(root + 'assets/logo.svg', logo);
writeFileSync(root + 'docs/favicon.svg', logo);
writeFileSync(root + 'assets/banner-light.svg', card(1280, 400, false, text));
writeFileSync(root + 'assets/banner-dark.svg', card(1280, 400, true, text));
writeFileSync(root + 'docs/og.svg', card(1200, 630, true, text, 0.42));
console.log('brand assets written');
