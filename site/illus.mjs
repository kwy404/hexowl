// Hand written SVG for the night observatory site (see site/DESIGN.md):
// engraved instrument plates with thin ink lines and flat navy and brass
// fills. Colors come from the --i-* custom properties in site/theme.mjs, so
// each drawing has its own night and daylight tones. Ids carry a prefix so
// two drawings never share a gradient id.

const r1 = (n) => +n.toFixed(1);
const v = (name) => `var(--i-${name})`;
const stop = (o, c, a = 1) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${a}"/>`;
const lin = (id, x1, y1, x2, y2, stops) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient>`;
const rad = (id, cx, cy, r, stops) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops}</radialGradient>`;

/** Hexagon corner points, pointy top. */
export function corners(cx, cy, r, rot = -90) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = ((rot + 60 * i) * Math.PI) / 180;
    return [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))];
  });
}
const hexPts = (cx, cy, r, rot) => corners(cx, cy, r, rot).map((p) => p.join(',')).join(' ');

/** A small deterministic random generator, so builds are reproducible. */
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Four point sparkle. */
const sparkle = (x, y, s, cls = '') =>
  `<path class="${cls}" d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" style="fill: ${v('brass-2')}"/>`;

/** Adds width and height from the viewBox, so the browser reserves the space before CSS loads. */
export function sized(svg) {
  return svg.replace(/<svg ([^>]*?)viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/, '<svg $1viewBox="$2 $3 $4 $5" width="$4" height="$5"');
}

// ---------------------------------------------------------------- the owl

/**
 * The owl, standing, on a 200 by 170 box whose origin is the top left of
 * the head tufts. Eyes are brass lens rings. live adds pupil and lid classes.
 */
function owlBody(p, live) {
  const L = v('line');
  // Chest hatching: hexagon outlines clipped to the belly.
  let hatch = '';
  for (let row = 0; row < 7; row++)
    for (let col = 0; col < 7; col++) {
      const x = 58 + col * 12 + (row % 2) * 6;
      const y = 104 + row * 10.4;
      hatch += `<polygon points="${hexPts(x, y, 5.2)}" fill="none" style="stroke: ${L}" stroke-width=".7" opacity=".45"/>`;
    }
  // Engraved shading lines on the shadow side of the body.
  let shade = '';
  for (let i = 0; i < 14; i++) shade += `<path d="M${118 + i * 6} 40 l-40 140" style="stroke: ${L}" stroke-width=".6" opacity=".22"/>`;
  const body = 'M100 26C150 26 160 84 156 119C152 159 128 176 100 176C72 176 48 159 44 119C40 84 50 26 100 26Z';
  const eye = (cx, side) =>
    `<circle cx="${cx}" cy="64" r="24" style="fill: ${v('cream')}; stroke: ${L}" stroke-width="1.6"/>` +
    `<circle cx="${cx}" cy="64" r="16.5" fill="none" style="stroke: ${v('brass')}" stroke-width="4"/>` +
    `<circle cx="${cx}" cy="64" r="18.6" fill="none" style="stroke: ${L}" stroke-width=".9"/>` +
    `<circle cx="${cx}" cy="64" r="14.4" fill="url(#${p}iris)"/>` +
    `<g${live ? ' class="pupil"' : ''}><circle cx="${cx + 2}" cy="62" r="6.6" style="fill: ${v('pupil')}"/><circle cx="${cx + 5}" cy="59" r="2.4" fill="#fff"/></g>` +
    (live ? `<g clip-path="url(#${p}e${side})"><rect class="lid" x="${cx - 25}" y="39" width="50" height="50" style="fill: ${v('navy')}"/></g>` : '');
  return (
    '<defs>' +
    lin(`${p}b`, 0, 0, 1, 1, stop(0, v('navy')) + stop(1, v('navy-2'))) +
    rad(`${p}iris`, 0.4, 0.35, 0.7, stop(0, v('teal')) + stop(1, v('navy-2'))) +
    lin(`${p}w`, 0, 0, 1, 1, stop(0, v('navy-2')) + stop(1, v('navy'))) +
    `<clipPath id="${p}cb"><path d="${body}"/></clipPath>` +
    `<clipPath id="${p}bl"><ellipse cx="100" cy="130" rx="40" ry="40"/></clipPath>` +
    `<clipPath id="${p}el"><circle cx="80" cy="64" r="24"/></clipPath>` +
    `<clipPath id="${p}er"><circle cx="120" cy="64" r="24"/></clipPath>` +
    '</defs>' +
    `<path d="M62 42L52 4L86 30Z" style="fill: ${v('navy-2')}; stroke: ${L}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M138 42L148 4L114 30Z" style="fill: ${v('navy-2')}; stroke: ${L}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="${body}" fill="url(#${p}b)"/>` +
    `<g clip-path="url(#${p}cb)">${shade}<ellipse cx="100" cy="130" rx="40" ry="40" style="fill: ${v('cream')}" opacity=".14"/><g clip-path="url(#${p}bl)">${hatch}</g></g>` +
    `<path d="${body}" fill="none" style="stroke: ${L}" stroke-width="1.8"/>` +
    // folded left wing
    `<path d="M50 96C34 120 38 152 62 170C64 146 62 120 70 100Z" fill="url(#${p}w)" style="stroke: ${L}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M52 120C50 136 54 150 60 160M58 108C54 126 56 144 64 156" fill="none" style="stroke: ${L}" stroke-width=".8" opacity=".6"/>` +
    // brow, eyes, beak
    `<path d="M50 48Q100 66 150 48" fill="none" style="stroke: ${v('brass')}" stroke-width="3" stroke-linecap="round"/>` +
    eye(80, 'l') +
    eye(120, 'r') +
    `<path d="M100 78L107 90L100 102L93 90Z" style="fill: ${v('brass')}; stroke: ${L}" stroke-width="1.2" stroke-linejoin="round"/>` +
    `<path d="M98 84L96 92" style="stroke: #fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>` +
    // feet
    [88, 94, 100, 106, 112].map((x) => `<path d="M${x} 172v6" style="stroke: ${v('brass')}" stroke-width="3.4" stroke-linecap="round"/>`).join('')
  );
}

/** The owl at a brass refractor, for the hero (viewBox 300 by 280). */
export function owlTelescope(p = 'ot', live = false) {
  const L = v('line');
  // Tube, drawn along +x then rotated to point at the sky.
  const tube =
    `<g transform="translate(214 176) rotate(-38)">` +
    `<rect x="-78" y="-11" width="150" height="22" rx="3" fill="url(#${p}tb)" style="stroke: ${L}" stroke-width="1.6"/>` +
    `<rect x="-34" y="-12.5" width="8" height="25" rx="1.5" style="fill: ${v('brass-3')}; stroke: ${L}" stroke-width="1"/>` +
    `<rect x="30" y="-12.5" width="8" height="25" rx="1.5" style="fill: ${v('brass-3')}; stroke: ${L}" stroke-width="1"/>` +
    `<rect x="72" y="-15" width="26" height="30" rx="3" fill="url(#${p}tb)" style="stroke: ${L}" stroke-width="1.6"/>` +
    `<ellipse cx="98" cy="0" rx="4" ry="14" style="fill: ${v('glass')}; stroke: ${L}" stroke-width="1.2" opacity=".9"/>` +
    `<rect x="-94" y="-6" width="16" height="12" rx="2" style="fill: ${v('brass-3')}; stroke: ${L}" stroke-width="1.2"/>` +
    `<path d="M-70 -6H60" style="stroke: #fff" stroke-width="2" stroke-linecap="round" opacity=".35"/>` +
    '</g>';
  const beam = `<path d="M296 58L262 98L214 70Z" style="fill: ${v('glass')}" opacity=".12"/>`;
  return (
    `<svg class="owl-art" id="${live ? 'owl' : p + 'svg'}" viewBox="0 0 300 280" role="img" aria-label="The hexowl owl stands at a brass telescope">` +
    `<defs>${lin(`${p}tb`, 0, 0, 0, 1, stop(0, v('brass-2')) + stop(0.5, v('brass')) + stop(1, v('brass-3')))}</defs>` +
    `<ellipse cx="150" cy="266" rx="132" ry="9" style="fill: ${v('shadow')}"/>` +
    `<path d="M20 262H284" style="stroke: ${v('brass')}" stroke-width="2"/>` +
    `<path d="M20 268H284" style="stroke: ${L}" stroke-width=".7" stroke-dasharray="2 4" opacity=".6"/>` +
    beam +
    // tripod
    `<path d="M214 178L182 262M214 178L246 262M214 178V262" style="stroke: ${L}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M196 226H232" style="stroke: ${v('brass')}" stroke-width="2"/>` +
    tube +
    `<circle cx="214" cy="176" r="8" style="fill: ${v('brass')}; stroke: ${L}" stroke-width="1.4"/>` +
    `<g transform="translate(2 84)">${owlBody(p, live)}</g>` +
    sparkle(270, 26, 7, 'tw') +
    sparkle(240, 12, 4, 'tw tw2') +
    sparkle(28, 40, 5, 'tw tw3') +
    `<circle cx="286" cy="84" r="1.8" style="fill: ${v('star')}" class="tw tw2"/>` +
    `<circle cx="200" cy="30" r="1.4" style="fill: ${v('star')}" class="tw"/>` +
    '</svg>'
  );
}

/** The owl alone, for the brand banners and the social card (viewBox 200 by 190). */
export function owlPlate(p = 'op') {
  return `<g>${owlBody(p, false)}</g>`;
}

// ---------------------------------------------------------- spot drawings

/** Eyepiece view: valid characters are stars joined in order, "!" is a satellite streak that is rejected. */
export function eyepiece() {
  const p = 'ep';
  const L = v('line');
  const cx = 170;
  const cy = 170;
  let ticks = '';
  for (let d = 0; d < 360; d += 5) {
    const a = (d * Math.PI) / 180;
    const long = d % 30 === 0;
    const r0 = long ? 148 : 152;
    ticks += `<line x1="${r1(cx + r0 * Math.cos(a))}" y1="${r1(cy + r0 * Math.sin(a))}" x2="${r1(cx + 158 * Math.cos(a))}" y2="${r1(cy + 158 * Math.sin(a))}" style="stroke: ${v('brass')}" stroke-width="${long ? 1.6 : 0.8}"/>`;
  }
  const stars = [
    [104, 118, 'S'],
    [152, 92, 'G'],
    [206, 120, 'V'],
    [190, 178, 's'],
    [128, 206, 'b'],
  ];
  const line = stars.map(([x, y]) => `${x},${y}`).join(' ');
  const starEls = stars
    .map(
      ([x, y, c], i) =>
        `<circle cx="${x}" cy="${y}" r="${i === 1 ? 5 : 3.8}" style="fill: ${v('star')}"/><circle cx="${x}" cy="${y}" r="11" fill="none" style="stroke: ${v('teal')}" stroke-width="1" opacity=".6"/>` +
        `<text x="${x + 12}" y="${y - 8}" style="fill: ${v('teal')}; font: 600 13px var(--mono, monospace)">${c}</text>`,
    )
    .join('');
  return (
    `<svg viewBox="0 0 340 340" role="img" aria-label="Illustration: a telescope eyepiece view where valid base64 characters are joined into a constellation and an invalid character streaks past and is rejected">` +
    `<defs><clipPath id="${p}c"><circle cx="${cx}" cy="${cy}" r="140"/></clipPath>${rad(`${p}g`, 0.5, 0.45, 0.6, stop(0, v('navy')) + stop(1, v('sky')))}</defs>` +
    `<circle cx="${cx}" cy="${cy}" r="164" style="fill: ${v('brass-3')}" opacity=".25"/>` +
    `<circle cx="${cx}" cy="${cy}" r="160" fill="none" style="stroke: ${v('brass')}" stroke-width="2"/>` +
    ticks +
    `<circle cx="${cx}" cy="${cy}" r="140" fill="url(#${p}g)" style="stroke: ${L}" stroke-width="1.4"/>` +
    `<g clip-path="url(#${p}c)">` +
    `<path d="M${cx} 20V320M20 ${cy}H320" style="stroke: ${v('brass')}" stroke-width=".8" opacity=".5"/>` +
    `<circle cx="${cx}" cy="${cy}" r="70" fill="none" style="stroke: ${v('brass')}" stroke-width=".8" stroke-dasharray="3 5" opacity=".6"/>` +
    `<polyline points="${line}" fill="none" style="stroke: ${v('teal')}" stroke-width="1.4" class="draw"/>` +
    starEls +
    `<path d="M230 236L318 288" style="stroke: ${v('bad')}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 6"/>` +
    `<path d="M214 226l14 8" style="stroke: ${v('bad')}" stroke-width="3" stroke-linecap="round"/>` +
    `<text x="196" y="222" style="fill: ${v('bad')}; font: 700 16px var(--mono, monospace)">!</text>` +
    `<g transform="translate(250 262)"><circle r="10" style="fill: ${v('sky')}; stroke: ${v('bad')}" stroke-width="1.8"/><path d="M-4 -4L4 4M4 -4L-4 4" style="stroke: ${v('bad')}" stroke-width="2.2" stroke-linecap="round"/></g>` +
    [
      [60, 160],
      [90, 250],
      [250, 70],
      [270, 160],
      [150, 290],
      [70, 80],
    ]
      .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.5}" style="fill: ${v('star')}" opacity=".7"/>`)
      .join('') +
    '</g>' +
    '</svg>'
  );
}

/** Armillary sphere on a stand. */
export function armillary() {
  const p = 'am';
  const L = v('line');
  const B = v('brass');
  return (
    `<svg viewBox="0 0 260 300" role="img" aria-label="Illustration: a brass armillary sphere">` +
    `<defs>${rad(`${p}s`, 0.35, 0.3, 0.7, stop(0, v('teal')) + stop(1, v('navy-2')))}</defs>` +
    `<ellipse cx="130" cy="284" rx="70" ry="7" style="fill: ${v('shadow')}"/>` +
    `<path d="M96 284H164L150 262H110Z" style="fill: ${B}; stroke: ${L}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M130 262V232" style="stroke: ${L}" stroke-width="3"/>` +
    `<circle cx="130" cy="128" r="100" fill="none" style="stroke: ${B}" stroke-width="7"/>` +
    `<circle cx="130" cy="128" r="100" fill="none" style="stroke: ${L}" stroke-width="1"/>` +
    `<ellipse cx="130" cy="128" rx="100" ry="30" fill="none" style="stroke: ${B}" stroke-width="4" transform="rotate(-23 130 128)"/>` +
    `<ellipse cx="130" cy="128" rx="100" ry="34" fill="none" style="stroke: ${L}" stroke-width="1.2" opacity=".8"/>` +
    `<ellipse cx="130" cy="128" rx="36" ry="100" fill="none" style="stroke: ${L}" stroke-width="1.2" opacity=".8"/>` +
    `<ellipse cx="130" cy="128" rx="100" ry="30" fill="none" style="stroke: ${v('teal')}" stroke-width="1.4" stroke-dasharray="2 5" transform="rotate(30 130 128)"/>` +
    `<path d="M40 50L220 206" style="stroke: ${L}" stroke-width="1.6"/>` +
    `<circle cx="130" cy="128" r="18" fill="url(#${p}s)" style="stroke: ${L}" stroke-width="1.4"/>` +
    `<path d="M34 168A104 104 0 0 0 226 168" fill="none" style="stroke: ${B}" stroke-width="4"/>` +
    Array.from({ length: 13 }, (_, i) => {
      const a = Math.PI * (0.1 + (0.8 * i) / 12);
      return `<line x1="${r1(130 + 104 * Math.cos(a))}" y1="${r1(128 + 104 * Math.sin(a))}" x2="${r1(130 + 112 * Math.cos(a))}" y2="${r1(128 + 112 * Math.sin(a))}" style="stroke: ${L}" stroke-width="1"/>`;
    }).join('') +
    sparkle(232, 32, 7, 'tw') +
    sparkle(22, 92, 5, 'tw tw2') +
    '</svg>'
  );
}

/** Observatory dome with an open slit. lost: the sky shows an empty hexagon. */
export function dome({ lost = false } = {}) {
  const p = lost ? 'dl' : 'dm';
  const L = v('line');
  let ribs = '';
  for (let i = 1; i < 6; i++) {
    const x = 70 + i * 30;
    ribs += `<path d="M${x} 170Q${x + (x - 160) * 0.1} ${170 - 92 * Math.sin((Math.PI * i) / 6)} 160 ${lost ? 78 : 78}" fill="none" style="stroke: ${L}" stroke-width=".8" opacity=".5"/>`;
  }
  const bricks = Array.from({ length: 4 }, (_, r) =>
    Array.from({ length: 7 }, (_, c) => `<rect x="${78 + c * 24 + (r % 2) * 12}" y="${178 + r * 14}" width="22" height="12" fill="none" style="stroke: ${L}" stroke-width=".6" opacity=".35"/>`).join(''),
  ).join('');
  return (
    `<svg viewBox="0 0 320 260" role="img" aria-label="${lost ? 'Illustration: the observatory looks at an empty patch of sky where a page should be' : 'Illustration: an observatory dome opens its slit to the stars'}">` +
    '<defs>' +
    lin(`${p}d`, 0, 0, 1, 0, stop(0, v('brass-3')) + stop(0.45, v('brass-2')) + stop(1, v('brass'))) +
    `<clipPath id="${p}c"><rect x="72" y="166" width="176" height="64"/></clipPath>` +
    '</defs>' +
    `<path d="M${lost ? 182 : 176} 92L${lost ? 252 : 300} ${lost ? 24 : 0}L${lost ? 286 : 320} ${lost ? 40 : 30}L190 104Z" style="fill: ${v('glass')}" opacity=".12"/>` +
    `<ellipse cx="160" cy="236" rx="120" ry="8" style="fill: ${v('shadow')}"/>` +
    `<rect x="72" y="166" width="176" height="66" style="fill: ${v('navy')}; stroke: ${L}" stroke-width="1.6"/>` +
    `<g clip-path="url(#${p}c)">${bricks}</g>` +
    `<rect x="144" y="196" width="32" height="36" rx="16" ry="16" style="fill: ${v('navy-2')}; stroke: ${L}" stroke-width="1.4"/>` +
    `<path d="M60 170A100 100 0 0 1 260 170Z" fill="url(#${p}d)" style="stroke: ${L}" stroke-width="1.8"/>` +
    ribs +
    `<path d="M148 72L172 72L190 168L130 168Z" style="fill: ${v('sky')}; stroke: ${L}" stroke-width="1.6"/>` +
    `<g transform="translate(160 150) rotate(-52)"><rect x="-6" y="-9" width="86" height="18" rx="3" style="fill: ${v('brass')}; stroke: ${L}" stroke-width="1.4"/><rect x="70" y="-11" width="16" height="22" rx="2" style="fill: ${v('brass-3')}; stroke: ${L}" stroke-width="1.2"/></g>` +
    `<path d="M50 170H270" style="stroke: ${L}" stroke-width="2"/>` +
    // two owl eyes peeking from the slit
    `<circle cx="154" cy="100" r="6" style="fill: ${v('cream')}; stroke: ${L}" stroke-width="1"/><circle cx="168" cy="100" r="6" style="fill: ${v('cream')}; stroke: ${L}" stroke-width="1"/>` +
    `<circle class="pupil" cx="155.5" cy="99" r="2.6" style="fill: ${v('pupil')}"/><circle cx="169.5" cy="99" r="2.6" style="fill: ${v('pupil')}"/>` +
    (lost
      ? `<polygon points="${hexPts(262, 40, 26)}" fill="none" style="stroke: ${v('teal')}" stroke-width="2" stroke-dasharray="5 5"/><text x="262" y="49" text-anchor="middle" style="fill: ${v('teal')}; font: 700 26px var(--display, serif)">?</text>`
      : sparkle(290, 20, 8, 'tw') + sparkle(250, 50, 4, 'tw tw2')) +
    sparkle(40, 60, 6, 'tw tw3') +
    `<circle cx="90" cy="30" r="1.6" style="fill: ${v('star')}"/><circle cx="20" cy="120" r="1.3" style="fill: ${v('star')}"/><circle cx="300" cy="120" r="1.5" style="fill: ${v('star')}"/>` +
    '</svg>'
  );
}

// ------------------------------------------------------ generated charts

export const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Position of alphabet index i on the zodiac ring (viewBox 600, center 300). */
export function ringPos(i, r = 236) {
  const a = (i / 64) * Math.PI * 2 - Math.PI / 2 + Math.PI / 64;
  return [r1(300 + r * Math.cos(a)), r1(300 + r * Math.sin(a))];
}

/** The astrolabe: 64 alphabet signs on a zodiac band around a star chart. */
export function zodiacRing() {
  let ticks = '';
  for (let d = 0; d < 360; d += 2) {
    const a = (d * Math.PI) / 180;
    const long = d % 30 === 0;
    const mid = d % 10 === 0;
    const r0 = long ? 276 : mid ? 281 : 285;
    ticks += `<line x1="${r1(300 + r0 * Math.cos(a))}" y1="${r1(300 + r0 * Math.sin(a))}" x2="${r1(300 + 290 * Math.cos(a))}" y2="${r1(300 + 290 * Math.sin(a))}" class="rt${long ? ' l' : ''}"/>`;
  }
  let seps = '';
  let signs = '';
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2 - Math.PI / 2;
    seps += `<line x1="${r1(300 + 214 * Math.cos(a))}" y1="${r1(300 + 214 * Math.sin(a))}" x2="${r1(300 + 258 * Math.cos(a))}" y2="${r1(300 + 258 * Math.sin(a))}" class="sep"/>`;
    const [x, y] = ringPos(i);
    const deg = r1((i / 64) * 360 + 360 / 128);
    signs += `<text id="z${i}" class="z" x="${x}" y="${y}" transform="rotate(${deg} ${x} ${y})">${B64[i]}</text>`;
  }
  // Inner chart: graticule and a few faint background stars.
  const rnd = prng(64);
  let bg = '';
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 200;
    bg += `<circle cx="${r1(300 + r * Math.cos(a))}" cy="${r1(300 + r * Math.sin(a))}" r="${r1(0.5 + rnd() * 1.3)}" class="bgs${i % 5 === 0 ? ' tw' : ''}"/>`;
  }
  let spokes = '';
  for (let d = 0; d < 360; d += 30) {
    const a = (d * Math.PI) / 180;
    spokes += `<line x1="300" y1="300" x2="${r1(300 + 210 * Math.cos(a))}" y2="${r1(300 + 210 * Math.sin(a))}" class="grat"/>`;
  }
  return (
    `<svg class="zring" viewBox="0 0 600 600" aria-hidden="true">` +
    `<circle cx="300" cy="300" r="292" class="rim"/><circle cx="300" cy="300" r="272" class="rim thin"/>` +
    ticks +
    `<circle cx="300" cy="300" r="258" class="band"/><circle cx="300" cy="300" r="214" class="rim thin"/>` +
    seps +
    signs +
    `<g class="chart">${spokes}<circle cx="300" cy="300" r="160" class="grat"/><circle cx="300" cy="300" r="110" class="grat"/>${bg}</g>` +
    `<g class="sweep"><line x1="300" y1="300" x2="300" y2="14" class="alidade"/><circle cx="300" cy="22" r="5" class="alidade-tip"/></g>` +
    `<polyline id="zline" class="zline" points=""/>` +
    `<g id="zstars"></g>` +
    `<circle cx="300" cy="300" r="104" class="lens-rim"/>` +
    '</svg>'
  );
}

/** A page wide star field (night) that becomes faint ink dots (daylight). */
export function starfield(w = 1600, h = 900, n = 220, seed = 7) {
  const rnd = prng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const r = rnd() < 0.08 ? 1.6 + rnd() : 0.4 + rnd() * 0.9;
    s += `<circle cx="${r1(rnd() * w)}" cy="${r1(rnd() * h)}" r="${r1(r)}"${i % 9 === 0 ? ' class="tw tw' + ((i % 3) + 1) + '"' : ''}/>`;
  }
  return `<svg class="starfield" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
}

/** The catalog chart: six stars joined in a constellation, one per feature. */
export function catalogChart() {
  const pts = [
    [90, 70],
    [190, 120],
    [300, 80],
    [250, 210],
    [140, 250],
    [330, 290],
  ];
  const line = [0, 1, 2, 3, 4, 1, 3, 5].map((i) => pts[i].join(',')).join(' ');
  const rnd = prng(11);
  let dust = '';
  for (let i = 0; i < 60; i++) dust += `<circle cx="${r1(rnd() * 420)}" cy="${r1(rnd() * 360)}" r="${r1(0.4 + rnd())}" class="bgs"/>`;
  let grat = '';
  for (let x = 0; x <= 420; x += 70) grat += `<line x1="${x}" y1="0" x2="${x}" y2="360" class="grat"/>`;
  for (let y = 0; y <= 360; y += 60) grat += `<line x1="0" y1="${y}" x2="420" y2="${y}" class="grat"/>`;
  return (
    `<svg class="catalog-chart" viewBox="0 0 420 360" aria-hidden="true">${grat}${dust}` +
    `<polyline points="${line}" class="cline"/>` +
    pts
      .map(
        ([x, y], i) =>
          `<g class="cstar" id="cs${i + 1}"><circle cx="${x}" cy="${y}" r="20" class="halo"/><circle cx="${x}" cy="${y}" r="${[7, 5, 6, 5, 4.5, 6][i]}" class="core"/><text x="${x + 14}" y="${y - 12}">HXO ${i + 1}</text></g>`,
      )
      .join('') +
    '</svg>'
  );
}

/** A small circular dial for the instrument readouts. value is 0 to 1. */
export function dial(value) {
  const r = 34;
  const c = 2 * Math.PI * r;
  let ticks = '';
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 - Math.PI / 2;
    ticks += `<line x1="${r1(44 + 39 * Math.cos(a))}" y1="${r1(44 + 39 * Math.sin(a))}" x2="${r1(44 + (i % 5 ? 41 : 43) * Math.cos(a))}" y2="${r1(44 + (i % 5 ? 41 : 43) * Math.sin(a))}"/>`;
  }
  return (
    `<svg class="dial" viewBox="0 0 88 88" width="88" height="88" aria-hidden="true"><g class="dt">${ticks}</g>` +
    `<circle cx="44" cy="44" r="${r}" class="dtrack"/>` +
    `<circle cx="44" cy="44" r="${r}" class="darc" style="stroke-dasharray: ${r1(c * value)} ${r1(c)}" transform="rotate(-90 44 44)"/></svg>`
  );
}
