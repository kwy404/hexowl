// The hexowl mascot, drawn by hand on a 64 unit grid with four colors.
export const C = { ink: '#16143a', teal: '#2dd4bf', amber: '#fbbf24', cream: '#f8f5ec' };

/** Pointy top hexagon points around (cx, cy). */
export const hex = (cx, cy, r) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${+(cx + r * Math.cos(a)).toFixed(2)},${+(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');

/**
 * The owl on a 64 unit grid. With `live`, pupils are wrapped in groups the
 * page can move, and eyelids are added for the blink animation.
 */
export function owl(live = false) {
  const cells = [
    [26, 48.5],
    [32, 48.5],
    [38, 48.5],
    [29, 54],
    [35, 54],
  ]
    .map(([x, y]) => `<polygon points="${hex(x, y, 3)}" fill="${C.teal}"/>`)
    .join('');
  const eye = (x) =>
    `<circle cx="${x}" cy="29" r="9" fill="${C.cream}"/>` +
    `<circle cx="${x}" cy="29" r="5.6" fill="${C.amber}"/>` +
    (live ? '<g class="pupil">' : '') +
    `<circle cx="${x}" cy="29" r="3" fill="${C.ink}"/>` +
    `<circle cx="${x + 1.5}" cy="27.4" r="1.1" fill="${C.cream}"/>` +
    (live ? '</g>' : '');
  const lids = live
    ? `<g class="lids"><ellipse cx="22" cy="29" rx="9.4" ry="9.4" fill="${C.ink}"/><ellipse cx="42" cy="29" rx="9.4" ry="9.4" fill="${C.ink}"/></g>`
    : '';
  return (
    `<polygon points="9,20 13,4 22,15" fill="${C.teal}"/>` +
    `<polygon points="55,20 51,4 42,15" fill="${C.teal}"/>` +
    `<polygon points="${hex(32, 33, 29)}" fill="${C.ink}"/>` +
    `<polygon points="10,17 32,24 54,17 54,21 32,28 10,21" fill="${C.teal}"/>` +
    eye(22) +
    eye(42) +
    lids +
    `<polygon points="32,34 35.5,38 32,43 28.5,38" fill="${C.amber}"/>` +
    cells
  );
}

