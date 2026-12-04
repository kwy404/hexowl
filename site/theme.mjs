// Color tokens for the landing page and the 404 page (night observatory,
// see site/DESIGN.md). Monsoon switches its own tokens with data-theme on
// <html>; these tokens follow exactly the same switch, so the theme toggle
// changes every custom color too, illustrations included.

const night = {
  bg: '#050a1c',
  'bg-2': '#0a1330',
  'bg-3': '#0f1b40',
  ink: '#e9ecf8',
  'ink-2': '#aab4d5',
  'ink-3': '#8390b6',
  rule: 'rgb(170 185 230 / .16)',
  'rule-2': 'rgb(212 174 91 / .45)',
  brass: '#d4ae5b',
  'brass-2': '#f0d58f',
  'brass-ink': '#1a1406',
  teal: '#45d9c8',
  'teal-2': '#2aa89a',
  'on-teal': '#03201c',
  star: '#f4f1e4',
  grid: 'rgb(120 150 220 / .13)',
  glow: 'rgb(69 217 200 / .35)',
  'paper-op': '0',
  'stars-op': '1',
  'code-bg': '#071029',
  'code-fg': '#dfe5f7',
  'code-dim': '#66739c',
  'code-rule': 'rgb(170 185 230 / .08)',
  'tk-k': '#e0b866',
  'tk-s': '#6fe3d3',
  'tk-n': '#f2a97a',
  'tk-c': '#7b87ae',
  'tk-f': '#a5c6ff',
  'tk-p': '#9aa6c9',
  ok: '#5fe3a8',
  bad: '#ff8080',
  'i-navy': '#1d2c60',
  'i-navy-2': '#111b42',
  'i-brass': '#d4ae5b',
  'i-brass-2': '#f2d898',
  'i-brass-3': '#8f6b23',
  'i-teal': '#45d9c8',
  'i-cream': '#f3ead2',
  'i-line': '#e9e2c8',
  'i-star': '#fff6d8',
  'i-glass': '#7fe3ff',
  'i-shadow': 'rgb(0 0 0 / .5)',
  'i-sky': '#071030',
  'i-bad': '#ff6b6b',
  'i-pupil': '#0a1030',
};

const day = {
  bg: '#f2ead7',
  'bg-2': '#f8f2e4',
  'bg-3': '#fffaf0',
  ink: '#17213f',
  'ink-2': '#3f4867',
  'ink-3': '#585f7c',
  rule: 'rgb(23 33 63 / .16)',
  'rule-2': 'rgb(122 87 24 / .5)',
  brass: '#7a5718',
  'brass-2': '#b8892f',
  'brass-ink': '#fffaf0',
  teal: '#0b6e64',
  'teal-2': '#0f8c7f',
  'on-teal': '#ffffff',
  star: '#17213f',
  grid: 'rgb(23 33 63 / .1)',
  glow: 'rgb(184 137 47 / .25)',
  'paper-op': '1',
  'stars-op': '.55',
  'code-bg': '#fbf6ea',
  'code-fg': '#1d2647',
  'code-dim': '#8a8468',
  'code-rule': 'rgb(23 33 63 / .07)',
  'tk-k': '#7a4d00',
  'tk-s': '#0b6e64',
  'tk-n': '#a63d1d',
  'tk-c': '#77714f',
  'tk-f': '#234e9e',
  'tk-p': '#555c78',
  ok: '#146c43',
  bad: '#b3261e',
  'i-navy': '#2b3d78',
  'i-navy-2': '#1c2a5a',
  'i-brass': '#b8892f',
  'i-brass-2': '#e3c37a',
  'i-brass-3': '#7a5718',
  'i-teal': '#0f8c7f',
  'i-cream': '#fff8e6',
  'i-line': '#1b2446',
  'i-star': '#1b2446',
  'i-glass': '#4aa8c8',
  'i-shadow': 'rgb(40 30 10 / .18)',
  'i-sky': '#e7dcc2',
  'i-bad': '#c0392b',
  'i-pupil': '#121a3a',
};

// Monsoon tokens that the page uses, mapped onto ours.
const monsoon = {
  background: 'var(--bg)',
  foreground: 'var(--ink)',
  'muted-foreground': 'var(--ink-2)',
  surface: 'var(--bg-3)',
  border: 'var(--rule)',
  primary: 'var(--teal)',
  'primary-foreground': 'var(--on-teal)',
  ring: 'var(--brass)',
};

const decl = (o) => Object.entries(o).map(([k, v]) => `--${k}: ${v};`).join(' ');

/** CSS for both schemes. Selectors outrank Monsoon's own token rules. */
export function themeCss() {
  const n = decl(night);
  return [
    `:root:root { ${decl(day)} ${decl(monsoon)} color-scheme: only light; }`,
    `:root:root[data-theme='light'] { color-scheme: only light; }`,
    `:root:root[data-theme='dark'] { ${n} color-scheme: only dark; }`,
    `@media (prefers-color-scheme: dark) { :root:root:not([data-theme='light']) { ${n} color-scheme: only dark; } }`,
  ].join('\n');
}

/** The illustration tokens of one scheme, as a CSS declaration list for standalone SVG files. */
export function illusVars(isDark) {
  const o = isDark ? night : day;
  return decl(Object.fromEntries(Object.entries(o).filter(([k]) => k.startsWith('i-'))));
}
