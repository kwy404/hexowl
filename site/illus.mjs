// Hand written SVG illustrations for the landing page. Colors come from the
// --i-* custom properties in site/theme.mjs, so every drawing has its own
// light and dark tones. Each drawing gets an id prefix to keep gradient ids
// unique on the page.

const r1 = (n) => +n.toFixed(1);
const pt = (p) => `${r1(p[0])} ${r1(p[1])}`;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Hexagon corner points, pointy top unless rot is given. */
function corners(cx, cy, r, rot = -90) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = ((rot + 60 * i) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

/** Path of a hexagon with rounded corners (t is the share of each edge used by the curve). */
export function rhex(cx, cy, r, t = 0.2, rot = -90) {
  const P = corners(cx, cy, r, rot);
  let d = '';
  for (let i = 0; i < 6; i++) {
    const v = P[i];
    const a = lerp(v, P[(i + 5) % 6], t);
    const b = lerp(v, P[(i + 1) % 6], t);
    d += `${i ? 'L' : 'M'}${pt(a)}Q${pt(v)} ${pt(b)}`;
  }
  return d + 'Z';
}

const hexPts = (cx, cy, r) => corners(cx, cy, r).map(pt).join(' ');
const v = (name) => `var(--i-${name})`;
const stop = (o, c, a = 1) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${a}"/>`;
const lin = (id, x1, y1, x2, y2, stops) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient>`;
const rad = (id, cx, cy, r, stops) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops}</radialGradient>`;

/**
 * The mascot on a 240 by 250 grid.
 * wings: 'wave' (left wing raised), 'fold' or 'fly'. perch: draws the byte bar.
 * live: pupils and lids get classes the page animates.
 */
export function owlFigure(p, { wings = 'fold', perch = true, live = false } = {}) {
  const body = rhex(120, 128, 92, 0.22);
  const defs =
    '<defs>' +
    lin(`${p}b`, 0, 0, 0.9, 1, stop(0, v('body1')) + stop(1, v('body2'))) +
    lin(`${p}rim`, 0, 0, 1, 1, stop(0, v('rim'), 0.75) + stop(0.4, v('rim'), 0) + stop(1, v('rim'), 0)) +
    rad(`${p}hi`, 0.3, 0.2, 0.7, stop(0, '#ffffff', 0.22) + stop(1, '#ffffff', 0)) +
    lin(`${p}be`, 0, 0, 0, 1, stop(0, v('belly1')) + stop(1, v('belly2'))) +
    lin(`${p}t`, 0, 0, 1, 1, stop(0, v('teal1')) + stop(1, v('teal2'))) +
    lin(`${p}w`, 0, 0, 1, 1, stop(0, v('teal1')) + stop(0.55, v('teal2')) + stop(1, v('body2'))) +
    rad(`${p}d`, 0.5, 0.4, 0.6, stop(0, v('cream')) + stop(0.85, v('cream')) + stop(1, v('belly2'))) +
    rad(`${p}ir`, 0.42, 0.38, 0.62, stop(0, v('amber1')) + stop(0.7, v('amber2')) + stop(1, v('amber2'))) +
    lin(`${p}a`, 0, 0, 0, 1, stop(0, v('amber1')) + stop(1, v('amber2'))) +
    lin(`${p}pe`, 0, 0, 0, 1, stop(0, v('perch1')) + stop(1, v('perch2'))) +
    `<clipPath id="${p}cb"><path d="${body}"/></clipPath>` +
    `<clipPath id="${p}ce"><ellipse cx="120" cy="180" rx="56" ry="42"/></clipPath>` +
    `<clipPath id="${p}el"><circle cx="92" cy="118" r="30"/></clipPath>` +
    `<clipPath id="${p}er"><circle cx="148" cy="118" r="30"/></clipPath>` +
    '</defs>';

  // Belly feathers: small hexagons in offset rows, opacity varied by position.
  let feathers = '';
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 10; col++) {
      const x = 58 + col * 14 + (row % 2) * 7;
      const y = 146 + row * 11.5;
      const o = 0.22 + (((row * 7 + col * 3) % 5) / 5) * 0.4;
      feathers += `<polygon points="${hexPts(x, y, 5.4)}" style="fill: ${v('feather')}" opacity="${o.toFixed(2)}"/>`;
    }
  }

  const wingFold = (side) => {
    const s = side === 'l' ? -1 : 1;
    const X = (x) => r1(120 + s * (x - 120));
    return (
      `<path d="M${X(197)} 116 Q${X(222)} 168 ${X(186)} 210 Q${X(166)} 192 ${X(172)} 150 Q${X(176)} 130 ${X(197)} 116Z" fill="url(#${p}w)"/>` +
      `<path d="M${X(199)} 140 Q${X(204)} 170 ${X(190)} 194" fill="none" style="stroke: ${v('rim')}" stroke-opacity=".35" stroke-width="2.2" stroke-linecap="round"/>`
    );
  };
  const wingWave =
    `<g class="${live ? 'wing-wave' : ''}" style="transform-origin: 50px 136px">` +
    `<path d="M52 140 Q14 120 10 70 Q12 58 22 64 Q40 92 66 116Z" fill="url(#${p}w)"/>` +
    `<path d="M20 74 Q30 100 50 118" fill="none" style="stroke: ${v('rim')}" stroke-opacity=".4" stroke-width="2.2" stroke-linecap="round"/>` +
    `<polygon points="${hexPts(24, 84, 4)}" style="fill: ${v('rim')}" opacity=".35"/>` +
    '</g>';
  const wingFly = (side) => {
    const s = side === 'l' ? -1 : 1;
    const X = (x) => r1(120 + s * (x - 120));
    return (
      `<g class="${live ? 'wing-flap-' + side : ''}" style="transform-origin: ${X(192)}px 128px">` +
      `<path d="M${X(186)} 120 C${X(222)} 92 ${X(248)} 60 ${X(250)} 26 C${X(238)} 40 ${X(232)} 42 ${X(224)} 40 C${X(226)} 52 ${X(220)} 58 ${X(212)} 60 C${X(214)} 72 ${X(206)} 78 ${X(198)} 80 C${X(200)} 96 ${X(194)} 108 ${X(186)} 120Z" fill="url(#${p}w)"/>` +
      `<path d="M${X(194)} 112 C${X(214)} 96 ${X(232)} 72 ${X(242)} 42" fill="none" style="stroke: ${v('rim')}" stroke-opacity=".4" stroke-width="2.2" stroke-linecap="round"/>` +
      '</g>'
    );
  };

  const eye = (cx, clip) =>
    `<circle cx="${cx}" cy="118" r="30" fill="url(#${p}d)"/>` +
    `<circle cx="${cx}" cy="118" r="19.5" fill="url(#${p}ir)"/>` +
    `<circle cx="${cx}" cy="118" r="19.5" fill="none" style="stroke: ${v('amber2')}" stroke-width="1.5" opacity=".7"/>` +
    `<g${live ? ' class="pupil"' : ''}>` +
    `<circle cx="${cx}" cy="119" r="10.5" style="fill: ${v('pupil')}"/>` +
    `<circle cx="${cx + 4.5}" cy="113.5" r="4.2" fill="#ffffff"/>` +
    `<circle cx="${cx - 3.5}" cy="123" r="1.8" fill="#ffffff" opacity=".8"/>` +
    '</g>' +
    (live ? `<g clip-path="url(#${clip})"><rect class="lid" x="${cx - 31}" y="87" width="62" height="62" fill="url(#${p}b)"/></g>` : '');

  return (
    defs +
    `<ellipse cx="120" cy="${perch ? 244 : 236}" rx="${perch ? 92 : 62}" ry="7" style="fill: ${v('shadow')}"/>` +
    (wings === 'fly' ? wingFly('l') + wingFly('r') : '') +
    // ear tufts
    `<path d="M60 88 L62 30 Q63 20 71 25 L106 60Z" fill="url(#${p}t)"/>` +
    `<path d="M180 88 L178 30 Q177 20 169 25 L134 60Z" fill="url(#${p}t)"/>` +
    `<path d="M66 36 L70 70" style="stroke: ${v('rim')}" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>` +
    // tail
    `<path d="M104 206 L120 232 L136 206Z" fill="url(#${p}t)"/>` +
    // body
    `<path d="${body}" fill="url(#${p}b)"/>` +
    `<g clip-path="url(#${p}cb)">` +
    `<ellipse cx="120" cy="180" rx="56" ry="42" fill="url(#${p}be)"/>` +
    `<g clip-path="url(#${p}ce)">${feathers}</g>` +
    `<ellipse cx="86" cy="70" rx="70" ry="50" fill="url(#${p}hi)"/>` +
    `<ellipse cx="120" cy="232" rx="90" ry="22" style="fill: ${v('body2')}" opacity=".45"/>` +
    '</g>' +
    `<path d="${body}" fill="none" stroke="url(#${p}rim)" stroke-width="3"/>` +
    (wings === 'wave' ? wingWave + wingFold('r') : wings === 'fold' ? wingFold('l') + wingFold('r') : '') +
    // face, tilted a little
    '<g transform="rotate(-4 120 118)">' +
    `<path d="M52 80 Q120 106 188 80 L190 92 Q120 120 50 92Z" fill="url(#${p}t)"/>` +
    eye(92, `${p}el`) +
    eye(148, `${p}er`) +
    `<ellipse cx="72" cy="148" rx="9" ry="5.5" style="fill: ${v('blush')}" opacity=".45"/>` +
    `<ellipse cx="168" cy="148" rx="9" ry="5.5" style="fill: ${v('blush')}" opacity=".45"/>` +
    `<path d="M120 128 Q134 141 122 160 Q120 163 118 160 Q106 141 120 128Z" fill="url(#${p}a)"/>` +
    `<path d="M117 135 Q114 141 116 147" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>` +
    '</g>' +
    (perch
      ? `<rect x="30" y="222" width="180" height="20" rx="10" fill="url(#${p}pe)"/>` +
        `<rect x="36" y="224" width="168" height="3" rx="1.5" fill="#ffffff" opacity=".14"/>` +
        `<text x="120" y="236.5" text-anchor="middle" style="fill: ${v('perch-text')}; font: 600 9px var(--mono, monospace); letter-spacing: 1.5px">01101000 01100101 01111000</text>`
      : '') +
    // feet
    [100, 109, 118, 122, 131, 140]
      .map((x, i) => `<ellipse cx="${x}" cy="${perch ? 222 : 214}" rx="4.6" ry="${i % 3 === 1 ? 6 : 5}" fill="url(#${p}a)"/>`)
      .join('')
  );
}

const sparkle = (x, y, s, cls = '') =>
  `<path class="${cls}" d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z" style="fill: ${v('star')}"/>`;
const floatHex = (x, y, r, color, o, cls = '') => `<polygon class="${cls}" points="${hexPts(x, y, r)}" style="fill: ${color}" opacity="${o}"/>`;

/** Adds width and height from the viewBox, so the browser reserves the space before CSS loads. */
export function sized(svg) {
  return svg.replace(/<svg ([^>]*?)viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/, '<svg $1viewBox="$2 $3 $4 $5" width="$4" height="$5"');
}

/** Hero mascot with particles, for the product visual. */
export function heroOwl() {
  return (
    `<svg class="owl-art" id="owl" viewBox="-20 -10 280 270" role="img" aria-label="hexowl mascot, an owl with hexagon feathers, waving">` +
    `<defs>${rad('hoGlow', 0.5, 0.5, 0.5, stop(0, v('glow')) + stop(1, v('glow'), 0))}</defs>` +
    '<circle cx="120" cy="130" r="130" fill="url(#hoGlow)"/>' +
    floatHex(-4, 40, 7, v('teal1'), 0.8, 'tw tw1') +
    floatHex(236, 70, 5, v('violet'), 0.8, 'tw tw2') +
    floatHex(226, 168, 8, v('amber1'), 0.7, 'tw tw3') +
    sparkle(12, 190, 7, 'tw tw2') +
    sparkle(214, 20, 8, 'tw tw1') +
    owlFigure('ho', { wings: 'wave', perch: true, live: true }) +
    '</svg>'
  );
}

/** Sieve: characters fall through a hexagon mesh, the bad one bounces off. */
export function illusSieve() {
  const p = 'sv';
  const chip = (x, y, ch, rot, bad = false) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})">` +
    `<rect x="-15" y="-15" width="30" height="30" rx="8" style="fill: ${bad ? v('bad') : v('paper')}; stroke: ${bad ? v('bad') : v('line')}" stroke-width="1.5" filter="url(#${p}sh)"/>` +
    `<text y="6" text-anchor="middle" style="fill: ${bad ? '#ffffff' : v('ink')}; font: 700 16px var(--mono, monospace)">${ch}</text></g>`;
  let mesh = '';
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 9; col++) {
      const x = 104 + col * 19 + (row % 2) * 9.5 - row * 2;
      const y = 120 + row * 16;
      if (x < 100 + row * 22 || x > 266 - row * 22) continue;
      mesh += `<polygon points="${hexPts(x, y, 8.5)}" fill="none" style="stroke: ${v('teal2')}" stroke-width="1.6" opacity=".8"/>`;
    }
  const cell = (x, t) =>
    `<g transform="translate(${x} 212)"><polygon points="${hexPts(0, 0, 17)}" fill="url(#${p}c)"/><text y="4.5" text-anchor="middle" style="fill: ${v('pupil')}; font: 700 11px var(--mono, monospace)">${t}</text></g>`;
  return (
    `<svg viewBox="0 0 360 250" role="img" aria-label="Illustration: valid base64 characters pass through a hexagon sieve into bytes, an invalid character is rejected">` +
    '<defs>' +
    rad(`${p}g`, 0.5, 0.5, 0.5, stop(0, v('glow2')) + stop(1, v('glow2'), 0)) +
    lin(`${p}f`, 0, 0, 0, 1, stop(0, v('paper')) + stop(1, v('paper2'))) +
    lin(`${p}c`, 0, 0, 1, 1, stop(0, v('teal1')) + stop(1, v('teal2'))) +
    `<filter id="${p}sh" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="4" stdDeviation="4" style="flood-color: ${v('shadow')}"/></filter>` +
    '</defs>' +
    '<ellipse cx="185" cy="130" rx="170" ry="120" fill="url(#svg)"/>' +
    // funnel
    `<path d="M88 104 H282 Q290 104 285 111 L232 170 Q228 174 222 174 H148 Q142 174 138 170 L85 111 Q80 104 88 104Z" fill="url(#${p}f)" style="stroke: ${v('line')}" stroke-width="2" filter="url(#${p}sh)"/>` +
    mesh +
    `<rect x="84" y="98" width="202" height="10" rx="5" style="fill: ${v('teal2')}"/>` +
    // falling chips
    chip(132, 58, 'S', -12) +
    chip(178, 36, 'G', 8) +
    chip(222, 64, 'V', -6) +
    chip(170, 84, '4', 14) +
    `<path d="M300 40 q 14 -6 22 4" fill="none" style="stroke: ${v('bad')}" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 5"/>` +
    chip(318, 72, '!', 18, true) +
    `<g transform="translate(336 44)"><circle r="10" style="fill: ${v('paper')}; stroke: ${v('bad')}" stroke-width="2"/><path d="M-4 -4 L4 4 M4 -4 L-4 4" style="stroke: ${v('bad')}" stroke-width="2.4" stroke-linecap="round"/></g>` +
    // drops and output bytes
    `<path d="M185 178 V192" style="stroke: ${v('teal2')}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 6"/>` +
    cell(131, '48') +
    cell(167, '65') +
    cell(203, '6c') +
    cell(239, '6c') +
    sparkle(64, 70, 6) +
    sparkle(300, 196, 5) +
    floatHex(56, 190, 6, v('violet'), 0.6) +
    '</svg>'
  );
}

/** Open specification book with checked lines and an ES2026 stamp. */
export function illusBook() {
  const p = 'bk';
  const lines = (x, y, n, w) =>
    Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * 14}" width="${w - (i % 3) * 14}" height="5" rx="2.5" style="fill: ${v('line')}"/>`).join('');
  const check = (x, y) =>
    `<g transform="translate(${x} ${y})"><circle r="7" fill="url(#${p}t)"/><path d="M-3 0 L-1 2.5 L3.5 -2.5" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return (
    `<svg viewBox="0 0 300 200" role="img" aria-label="Illustration: an open specification book with checked lines">` +
    '<defs>' +
    lin(`${p}l`, 0, 0, 1, 0, stop(0, v('paper2')) + stop(1, v('paper'))) +
    lin(`${p}r`, 0, 0, 1, 0, stop(0, v('paper')) + stop(1, v('paper2'))) +
    lin(`${p}t`, 0, 0, 1, 1, stop(0, v('teal1')) + stop(1, v('teal2'))) +
    lin(`${p}a`, 0, 0, 1, 1, stop(0, v('amber1')) + stop(1, v('amber2'))) +
    lin(`${p}c`, 0, 0, 0, 1, stop(0, v('body1')) + stop(1, v('body2'))) +
    '</defs>' +
    `<ellipse cx="150" cy="186" rx="120" ry="8" style="fill: ${v('shadow')}"/>` +
    `<path d="M24 46 Q90 30 150 52 Q210 30 276 46 L276 176 Q210 160 150 182 Q90 160 24 176Z" fill="url(#${p}c)"/>` +
    `<path d="M32 40 Q92 24 148 46 L148 170 Q92 150 32 166Z" fill="url(#${p}l)"/>` +
    `<path d="M268 40 Q208 24 152 46 L152 170 Q208 150 268 166Z" fill="url(#${p}r)"/>` +
    lines(48, 62, 6, 80) +
    check(176, 64) +
    check(176, 92) +
    check(176, 120) +
    `<rect x="190" y="61" width="58" height="5" rx="2.5" style="fill: ${v('line')}"/><rect x="190" y="89" width="46" height="5" rx="2.5" style="fill: ${v('line')}"/><rect x="190" y="117" width="54" height="5" rx="2.5" style="fill: ${v('line')}"/>` +
    `<path d="M226 22 V70 L234 62 L242 70 V22Z" style="fill: ${v('violet')}"/>` +
    `<g transform="translate(92 150) rotate(-10)"><polygon points="${hexPts(0, 0, 26)}" fill="url(#${p}a)"/><text y="4" text-anchor="middle" style="fill: ${v('pupil')}; font: 800 11px var(--mono, monospace)">ES2026</text></g>` +
    sparkle(286, 28, 7) +
    '</svg>'
  );
}

/** A small package box with a feather floating above it. */
export function illusPackage() {
  const p = 'pk';
  return (
    `<svg viewBox="0 0 240 200" role="img" aria-label="Illustration: a light package with a feather floating above it">` +
    '<defs>' +
    lin(`${p}top`, 0, 0, 1, 1, stop(0, v('amber1')) + stop(1, v('amber2'))) +
    lin(`${p}l`, 0, 0, 0, 1, stop(0, v('amber2')) + stop(1, '#b45309')) +
    lin(`${p}r`, 0, 0, 0, 1, stop(0, '#f6b73c') + stop(1, '#c76a06')) +
    lin(`${p}f`, 0, 0, 1, 1, stop(0, v('teal1')) + stop(1, v('violet'))) +
    rad(`${p}g`, 0.5, 0.5, 0.5, stop(0, v('glow')) + stop(1, v('glow'), 0)) +
    '</defs>' +
    '<circle cx="120" cy="100" r="96" fill="url(#pkg)"/>' +
    `<ellipse cx="120" cy="184" rx="70" ry="7" style="fill: ${v('shadow')}"/>` +
    `<path d="M120 96 L182 124 L182 168 L120 186Z" fill="url(#${p}r)"/>` +
    `<path d="M120 96 L58 124 L58 168 L120 186Z" fill="url(#${p}l)"/>` +
    `<path d="M120 96 L182 124 L120 142 L58 124Z" fill="url(#${p}top)"/>` +
    `<path d="M89 110 L151 138 L151 150 L89 122Z" style="fill: ${v('cream')}" opacity=".55"/>` +
    `<g transform="translate(150 158) rotate(-8)"><polygon points="${hexPts(0, 0, 11)}" style="fill: ${v('body2')}"/><circle cx="-3.5" cy="-1" r="2.6" style="fill: ${v('amber1')}"/><circle cx="3.5" cy="-1" r="2.6" style="fill: ${v('amber1')}"/></g>` +
    `<g class="float-y"><path d="M150 18 C116 26 92 52 86 84 C100 70 112 64 122 62 C110 72 102 80 96 92 C126 84 146 60 150 18Z" fill="url(#${p}f)"/>` +
    `<path d="M150 18 C130 42 108 66 84 92" fill="none" style="stroke: ${v('cream')}" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>` +
    sparkle(196, 54, 7) +
    floatHex(40, 70, 6, v('teal1'), 0.7) +
    '</svg>'
  );
}

/** The owl peeking over a card edge with question bubbles. */
export function illusFaq() {
  return (
    `<svg viewBox="-10 -50 290 300" role="img" aria-label="Illustration: the owl peeks out with a question bubble">` +
    `<g transform="translate(150 -36)"><path d="M0 0 H72 Q84 0 84 12 V40 Q84 52 72 52 H26 L12 66 L14 52 H12 Q0 52 0 40 V12 Q0 0 12 0Z" style="fill: ${v('paper')}; stroke: ${v('line')}" stroke-width="2"/>` +
    `<text x="42" y="36" text-anchor="middle" style="fill: ${v('violet')}; font: 800 28px var(--display, sans-serif)">?</text></g>` +
    '<g transform="translate(0 0)">' +
    owlFigure('fq', { wings: 'fold', perch: false }) +
    '</g>' +
    sparkle(-2, 20, 7) +
    floatHex(230, 120, 7, v('teal1'), 0.7) +
    '</svg>'
  );
}

/** The owl flying with a string of byte tiles. */
export function illusFly() {
  const tile = (x, y, t, d) =>
    `<g transform="translate(${x} ${y})" class="sway" style="animation-delay: ${d}s"><polygon points="${hexPts(0, 0, 15)}" style="fill: ${v('paper')}; stroke: ${v('teal2')}" stroke-width="2"/><text y="4" text-anchor="middle" style="fill: ${v('ink')}; font: 700 10px var(--mono, monospace)">${t}</text></g>`;
  return (
    `<svg viewBox="-40 -20 330 330" role="img" aria-label="Illustration: the owl flies, carrying a string of bytes">` +
    `<path d="M-30 40 Q20 20 60 60" fill="none" style="stroke: ${v('teal1')}" stroke-width="3" stroke-linecap="round" opacity=".5" stroke-dasharray="1 10"/>` +
    `<path d="M-36 90 Q10 70 44 100" fill="none" style="stroke: ${v('violet')}" stroke-width="3" stroke-linecap="round" opacity=".45" stroke-dasharray="1 10"/>` +
    '<g class="float-y">' +
    owlFigure('fl', { wings: 'fly', perch: false, live: true }) +
    `<path d="M120 236 Q122 256 118 272" fill="none" style="stroke: ${v('line')}" stroke-width="2"/>` +
    tile(118, 282, '68', 0) +
    '</g>' +
    tile(70, 262, '65', 0.3) +
    tile(170, 262, '78', 0.6) +
    sparkle(250, 30, 9, 'tw tw1') +
    sparkle(-10, 220, 6, 'tw tw2') +
    floatHex(256, 200, 8, v('amber1'), 0.75, 'tw tw3') +
    '</svg>'
  );
}

/** 404: the owl searches an empty hexagon with a magnifying glass. */
export function illusLost() {
  return (
    `<svg viewBox="-20 -20 380 300" role="img" aria-label="Illustration: the owl looks through a magnifying glass at an empty hexagon">` +
    `<polygon points="${hexPts(282, 176, 46)}" fill="none" style="stroke: ${v('line')}" stroke-width="3" stroke-dasharray="8 8"/>` +
    `<text x="282" y="190" text-anchor="middle" style="fill: ${v('violet')}; font: 800 40px var(--display, sans-serif)">?</text>` +
    '<g transform="translate(0 10)">' +
    owlFigure('lo', { wings: 'fold', perch: false, live: true }) +
    '</g>' +
    `<g transform="translate(222 120) rotate(-28)"><rect x="-6" y="40" width="12" height="54" rx="6" style="fill: ${v('amber2')}"/><circle r="40" style="fill: ${v('glow')}; stroke: ${v('body1')}" stroke-width="9"/><path d="M-22 -14 Q-16 -26 -2 -28" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".7"/></g>` +
    sparkle(340, 60, 8, 'tw tw1') +
    floatHex(330, 250, 7, v('teal1'), 0.7, 'tw tw2') +
    '</svg>'
  );
}
