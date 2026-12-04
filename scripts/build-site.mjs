// Builds the landing page in four languages from site/template.html and
// site/i18n/*.json, inlining the real hexowl source so the playground never
// drifts from the published code. Also writes 404.html, robots.txt,
// sitemap.xml and .nojekyll, then validates the output.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { bundle, strip } from './bundle.mjs';
import { owl } from './owl.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(root + p, 'utf8');
const SITE = 'https://kwy404.github.io/hexowl/';
const FONTS = 'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;500;600&family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600&family=Martian+Mono:wght@400;600&display=swap';
// Date of the last commit, so rebuilding does not change the sitemap.
const LASTMOD = (() => {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cs'], { cwd: root, encoding: 'utf8' }).trim() || new Date().toISOString().slice(0, 10);
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
})();
const COVERAGE = '100%';
const LANGS = [
  { code: 'en', hreflang: 'en', dir: '' },
  { code: 'pt', hreflang: 'pt-BR', dir: 'pt/' },
  { code: 'es', hreflang: 'es', dir: 'es/' },
  { code: 'ja', hreflang: 'ja', dir: 'ja/' },
];

const strings = Object.fromEntries(LANGS.map((l) => [l.code, JSON.parse(read(`site/i18n/${l.code}.json`))]));
const icons = JSON.parse(read('site/icons.json')).icons;
const bench = JSON.parse(read('site/bench.json'));
const { benchSvg } = await import(pathToFileURL(root + 'site/chart.mjs').href);
const { themeCss } = await import(pathToFileURL(root + 'site/theme.mjs').href);
const art = await import(pathToFileURL(root + 'site/illus.mjs').href);

// Every language must have exactly the keys of English.
for (const { code } of LANGS) {
  const missing = Object.keys(strings.en).filter((k) => !(k in strings[code]));
  const extra = Object.keys(strings[code]).filter((k) => !(k in strings.en));
  if (missing.length || extra.length) throw new Error(`${code}.json: missing ${missing} extra ${extra}`);
}

// ------------------------------------------------------------------ size

const { code: libCode, publicNames } = bundle();
const stripped = strip(libCode + '\nexport { ' + publicNames.join(', ') + ' };\n');
const gz = gzipSync(stripped, { level: 9 }).length;
const kib = (n) => (n / 1024).toFixed(1) + ' KiB';

// ------------------------------------------------------------- highlighter

const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => escHtml(s).replace(/"/g, '&quot;');
const KEYWORDS = new Set(['import', 'from', 'const', 'let', 'for', 'await', 'of', 'new', 'return', 'require', 'true', 'false', 'if']);

/** A small JavaScript highlighter: comments, strings, keywords, numbers, calls, punctuation. */
export function highlight(src) {
  const re = /(\/\/[^\n]*)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|(\b\d+\b)|([A-Za-z_$][\w$]*)|([{}()[\];,.=+:<>*/-])/g;
  let out = '';
  let last = 0;
  for (let m; (m = re.exec(src)); ) {
    out += escHtml(src.slice(last, m.index));
    last = re.lastIndex;
    const [tok, comment, str, num, ident, punct] = m;
    let cls = '';
    if (comment) cls = 'tk-c';
    else if (str) cls = 'tk-s';
    else if (num) cls = 'tk-n';
    else if (ident) cls = KEYWORDS.has(ident) ? 'tk-k' : src[re.lastIndex] === '(' ? 'tk-f' : '';
    else if (punct) cls = 'tk-p';
    out += cls ? `<span class="${cls}">${escHtml(tok)}</span>` : escHtml(tok);
  }
  return out + escHtml(src.slice(last));
}

const SAMPLES = [
  [
    'codeTabBasics',
    `import { toBase64, fromBase64, toHex, fromHex } from 'hexowl';

const bytes = new TextEncoder().encode('Hello, owl!');

toBase64(bytes); // 'SGVsbG8sIG93bCE='
toBase64(bytes, { alphabet: 'base64url', omitPadding: true }); // 'SGVsbG8sIG93bCE'
toHex(bytes); // '48656c6c6f2c206f776c21'

fromBase64('SGVsbG8sIG93bCE='); // Uint8Array(11) [72, 101, ...]
fromHex('cafe'); // Uint8Array(2) [202, 254]
fromBase64('SGl=', { lastChunkHandling: 'strict' }); // throws SyntaxError`,
  ],
  [
    'codeTabStream',
    `import { setFromBase64, fromBase64 } from 'hexowl';

const out = new Uint8Array(64 * 1024);
let written = 0;
let pending = '';

for await (const piece of base64Pieces) {
  pending += piece;
  const r = setFromBase64(out.subarray(written), pending, {
    lastChunkHandling: 'stop-before-partial',
  });
  written += r.written;
  pending = pending.slice(r.read);
}
// The tail (if any) is a final, possibly unpadded chunk:
const tail = fromBase64(pending);`,
  ],
  [
    'codeTabPolyfill',
    `import { install } from 'hexowl';

install(); // adds only the methods this runtime lacks

new Uint8Array([1, 2, 3]).toBase64(); // 'AQID'
Uint8Array.fromHex('c0ffee'); // Uint8Array(3) [192, 255, 238]`,
  ],
  [
    'codeTabCjs',
    `const { toBase64, nativeSupport } = require('hexowl');

console.log(toBase64(new Uint8Array([104, 105]))); // 'aGk='
console.log(nativeSupport); // true in Bun, Deno and new browsers`,
  ],
];

const API = [
  ['toBase64(bytes, { alphabet, omitPadding }?)', 'string', 'TypeError'],
  ['fromBase64(string, { alphabet, lastChunkHandling }?)', 'Uint8Array', 'TypeError, SyntaxError'],
  ['setFromBase64(target, string, options?)', '{ read, written }', 'TypeError, SyntaxError'],
  ['toHex(bytes)', 'string', 'TypeError'],
  ['fromHex(string)', 'Uint8Array', 'TypeError, SyntaxError'],
  ['setFromHex(target, string)', '{ read, written }', 'TypeError, SyntaxError'],
  ['install()', 'string[]', ''],
  ['nativeSupport', 'boolean', ''],
];

// ------------------------------------------------------------------ module

function moduleSource(lang, t) {
  const { code } = bundle();
  const chart = read('site/chart.mjs').replace(/^export (function|const) /gm, '$1 ');
  const langs = LANGS.map((l) => ({
    code: l.code,
    href: lang.dir ? (l.dir ? '../' + l.dir : '../') : l.dir || './',
    current: l.code === lang.code,
  }));
  const T = { pgBytes: t.pgBytes, pgChars: t.pgChars, skyEmpty: t.skyEmpty };
  return [
    '// hexowl ' + JSON.parse(read('package.json')).version + ' (src/pure.js and src/index.js, inlined by scripts/build-site.mjs)',
    code,
    chart,
    `const BENCH = ${JSON.stringify(bench)};`,
    `const LANGS = ${JSON.stringify(langs)};`,
    `const T = ${JSON.stringify(T)};`,
    read('site/app.js'),
  ]
    .join('\n')
    .replace(/<\/script/gi, '<\\/script');
}

// ------------------------------------------------------------------ pages

/** Wraps each line of highlighted code in a list item (line numbers come from CSS). */
function lineItems(html) {
  const lines = html.split('\n');
  for (const l of lines) {
    const opens = (l.match(/<span/g) || []).length;
    const closes = (l.match(/<\/span>/g) || []).length;
    if (opens !== closes) throw new Error('a highlighted token spans lines: ' + l);
  }
  return lines.map((l) => `<li>${l || ' '}</li>`).join('');
}

const HERO_WORD = 'hexowl';
// Feature card micro chart: base64 encode at 1 KiB on the first run (Node.js).
const fastRows = (bench.runs[0].ops['base64 encode'] || []).filter((r) => /^(hexowl|base64-js|js-base64)/.test(r.name) && !/pure/.test(r.name));
const fastMax = Math.max(...fastRows.map((r) => +r['1 KiB']));
const fastBars = fastRows
  .map((r) => {
    const us = r.name.startsWith('hexowl');
    const w = ((100 * +r['1 KiB']) / fastMax).toFixed(1);
    return `<div class="mbar${us ? ' us' : ''}"><span>${escHtml(r.name.replace(/ .*/, ''))}</span><span class="t"><i style="--w: ${w}%"></i></span><span>${r['1 KiB']}</span></div>`;
  })
  .join('');

// Comparison: verified by running each option (see compareLead).
// y yes, n no, p partly. Columns: hexowl, Buffer, atob/btoa, base64-js, js-base64.
const COMPARE = [
  ['cmpU8', 'yyn yy'],
  ['cmpUrl', 'yynpy'],
  ['cmpStrict', 'ynynp'],
  ['cmpHex', 'yynnn'],
  ['cmpInto', 'yynnn'],
  ['cmpStd', 'ynnnn'],
  ['cmpAnywhere', 'ypyyy'],
].map(([k, m]) => [k, m.replace(/ /g, '')]);
let compareTable = '';
let footLangLinks = '';

const owlMini = `<svg width="18" height="18" viewBox="0 0 64 64" aria-hidden="true">${owl()}</svg>`;
const jsEsc = (s) => escAttr(s.replace(/\\/g, '\\\\').replace(/'/g, "\\'"));

function render(lang) {
  const t = strings[lang.code];
  const base = lang.dir ? '../' : '';
  const canonical = SITE + lang.dir;
  const icon = (name) => {
    if (!icons[name]) throw new Error('unknown icon ' + name);
    return icons[name];
  };
  const alternates = LANGS.map((l) => `<link rel="alternate" hreflang="${l.hreflang}" href="${SITE + l.dir}">`)
    .concat(`<link rel="alternate" hreflang="x-default" href="${SITE}">`)
    .join('\n');
  const langOptions = LANGS.map((l, i) => {
    const s = strings[l.code];
    return `          <li role="option" id="lang-opt-${i}" lang="${l.hreflang}" aria-selected="${l.code === lang.code}" :class="{ active: active === ${i} }" @click="pick(${i})" @mousemove="active = ${i}"><span>${s.langName}</span><span class="tick">${icon('check')}</span></li>`;
  }).join('\n');
  const ops = ['toBase64', 'fromBase64', 'setFromBase64', 'toHex', 'fromHex'];
  const opButtons = ops
    .map((o) => `              <button type="button" role="radio" data-value="${o}" :aria-checked="String(op === '${o}')" :tabindex="op === '${o}' ? 0 : -1" @click="op = '${o}'">${o}</button>`)
    .join('\n');
  const seg = (key, labels, initial) =>
    labels
      .map((label, i) => `              <button type="button" role="radio" data-value="${i}" :aria-checked="String(${key} === '${i}')" :tabindex="${key} === '${i}' ? 0 : -1" @click="${key} = '${i}'"${i === initial ? '' : ''}>${label}</button>`)
      .join('\n');
  const codeTabs = SAMPLES.map(
    ([key], i) =>
      `          <button type="button" role="tab" id="code-tab-${i}" aria-controls="code-panel-${i}" :aria-selected="String(sel === ${i})" :tabindex="sel === ${i} ? 0 : -1" @click="sel = ${i}">${t[key]}</button>`,
  ).join('\n');
  const FILES = ['basics.js', 'stream.js', 'polyfill.js', 'legacy.cjs'];
  const codePanels = SAMPLES.map(
    ([, src], i) =>
      `        <div class="code" role="tabpanel" id="code-panel-${i}" aria-labelledby="code-tab-${i}" v-show="sel === ${i}"${i ? ' style="display: none"' : ''}>
          <div class="win-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="win-tabs" aria-hidden="true"><span class="win-tab on">${FILES[i]}</span></span><span v-data="copier(${escAttr(JSON.stringify(src))})" style="margin-left: auto"><button type="button" class="copybtn" :class="{ 'is-done': done }" @click="copy()" aria-label="${escAttr(t.copy)}"><span v-show="!done">${icon('copy')}</span><span v-show="done" style="display: none">${icon('check')}</span></button></span></div>
          <ol class="lines" tabindex="0" v-pre>${lineItems(highlight(src))}</ol>
        </div>`,
  ).join('\n');
  const apiTable =
    `<thead><tr><th scope="col">API</th><th scope="col">${t.apiReturns}</th><th scope="col">${t.apiThrows}</th></tr></thead><tbody>` +
    API.map(([sig, ret, thr]) => {
      const name = sig.match(/^\w+/)[0];
      return `<tr><td><b style="color: var(--primary)">${name}</b>${escHtml(sig.slice(name.length))}</td><td>${escHtml(ret)}</td><td>${thr}</td></tr>`;
    }).join('') +
    '</tbody>';
  const faqItems = [1, 2, 3, 4, 5, 6]
    .map(
      (n, i) => `        <div class="box faq-item">
          <h3 style="margin: 0"><button type="button" class="faq-btn" id="faq-b-${i}" aria-controls="faq-p-${i}" :aria-expanded="String(open === ${i})" @click="open = open === ${i} ? -1 : ${i}"><span>${t['q' + n]}</span><span class="chev">${icon('chevron-down')}</span></button></h3>
          <div class="faq-panel" id="faq-p-${i}" role="region" aria-labelledby="faq-b-${i}" v-show="open === ${i}"${i ? ' style="display: none"' : ''}>${t['a' + n]}</div>
        </div>`,
    )
    .join('\n');
  // Atlas magnitude marks: a filled star, a half filled disc, an empty ring.
  const markIcon = {
    y: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 6.9 7.4.4-5.8 4.6 2 7.1L12 17l-6.2 4 2-7.1L2 9.3l7.4-.4Z" fill="currentColor"/></svg>',
    p: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 4.5a7.5 7.5 0 0 0 0 15Z" fill="currentColor"/></svg>',
    n: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  };
  const markText = { y: t.cmpYes, n: t.cmpNo, p: t.cmpPartial };
  const cols = ['hexowl', 'Buffer', 'atob / btoa', 'base64-js', 'js-base64'];
  compareTable =
    `<thead><tr><th scope="col">${t.cmpFeature}</th>` +
    cols.map((c, i) => (i ? `<th scope="col">${c}</th>` : `<th scope="col" class="us"><b>${owlMini}${c}</b></th>`)).join('') +
    '</tr></thead><tbody>' +
    COMPARE.map(
      ([k, m]) =>
        `<tr><th scope="row" style="font: 600 .92rem/1.4 var(--sans); text-transform: none; letter-spacing: 0; color: var(--text)">${t[k]}</th>` +
        [...m].map((c, i) => `<td${i ? '' : ' class="us"'}><span class="mark ${c}" title="${markText[c]}">${markIcon[c]}</span><span class="vh">${markText[c]}</span></td>`).join('') +
        '</tr>',
    ).join('') +
    '</tbody>';
  footLangLinks = LANGS.map((l) => {
    const href = lang.dir ? (l.dir ? '../' + l.dir : '../') : l.dir || './';
    return `      <li><a href="${href}" hreflang="${l.hreflang}" lang="${l.hreflang}"${l.code === lang.code ? ' aria-current="page"' : ''}>${strings[l.code].langName}</a></li>`;
  }).join('\n');
  const logo = `<svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">${owl()}</svg>`;
  const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const graph = [
    {
      '@type': 'SoftwareSourceCode',
      name: 'hexowl',
      description: t.description,
      url: canonical,
      codeRepository: 'https://github.com/kwy404/hexowl',
      programmingLanguage: 'JavaScript',
      runtimePlatform: ['Node.js', 'Bun', 'Deno', 'Web browsers'],
      license: 'https://opensource.org/licenses/MIT',
      inLanguage: lang.hreflang,
      author: { '@type': 'Person', name: 'Alexandre Kohler', url: 'https://github.com/kwy404' },
    },
    {
      '@type': 'FAQPage',
      inLanguage: lang.hreflang,
      mainEntity: [1, 2, 3, 4, 5, 6].map((n) => ({
        '@type': 'Question',
        name: plain(t['q' + n]),
        acceptedAnswer: { '@type': 'Answer', text: plain(t['a' + n]) },
      })),
    },
  ];
  if (lang.dir) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'hexowl', item: SITE },
        { '@type': 'ListItem', position: 2, name: t.langName, item: canonical },
      ],
    });
  }
  const jsonld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\u003c');

  const values = {
    ...t,
    base,
    home: base || './',
    canonical,
    alternates,
    isRoot: lang.dir ? 'false' : 'true',
    langOptions,
    opButtons,
    benchRtButtons: seg('rt', bench.runs.map((r) => r.runtime), 0),
    benchOpButtons: seg('op', [t.opB64Enc, t.opB64Dec, t.opHexEnc, t.opHexDec], 0),
    benchSizeButtons: seg('size', ['32 B', '1 KiB', '1 MiB'], 1),
    benchDefault: benchSvg(bench, 0, 0, 1),
    benchLead: t.benchLead.replace('{machine}', `${bench.machine} (${bench.date})`),
    codeTabs,
    codePanels,
    apiTable,
    faqItems,
    logo,
    themeCss: themeCss(),
    fonts: FONTS,
    heroOwl: art.sized(art.owlTelescope('ot', true)),
    ring: art.zodiacRing(),
    starfield: art.starfield(),
    illusEyepiece: art.sized(art.eyepiece()),
    illusArmillary: art.sized(art.armillary()),
    illusDome: art.sized(art.dome()),
    catalogChart: art.catalogChart(),
    dialSize: art.dial(Math.min(1, gz / 1024 / 10)),
    dialDeps: art.dial(0),
    dialCov: art.dial(1),
    dialMethods: art.dial(1),
    heroB64: Buffer.from(HERO_WORD).toString('base64'),
    heroWord: HERO_WORD,
    cmpLegendMarks: ['y', 'p', 'n'].map((c) => `<span class="lg"><span class="mark ${c}">${markIcon[c]}</span>${markText[c]}</span>`).join(''),
    fastBars,
    compareTable,
    footLangLinks,
    sizeGzipNum: (gz / 1024).toFixed(1),
    jsonld,
    sizeGzipShort: kib(gz),
    sizeGzip: kib(gz),
    sizeGzipLabel: t.sizeGzip,
    sizeStrippedValue: kib(Buffer.byteLength(stripped)),
    coverage: COVERAGE,
    module: moduleSource(lang, t),
  };
  let html = read('site/template.html');
  html = html.replace(/\{\{(js:|icon:)?([\w-]+)\}\}/g, (m, kind, key) => {
    if (kind === 'icon:') return icon(key);
    if (!(key in values)) throw new Error(`${lang.code}: no value for ${m}`);
    return kind === 'js:' ? jsEsc(values[key]) : values[key];
  });
  return html;
}

function notFound() {
  const t = strings.en;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Not found | hexowl</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/hexowl/favicon.svg" type="image/svg+xml">
<script>
  (function () {
    var t = null;
    try { t = localStorage.getItem('hexowl-theme'); } catch (e) {}
    if (t !== 'dark' && t !== 'light') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    document.documentElement.style.colorScheme = 'only ' + t;
    var m = document.querySelector('meta[name="color-scheme"]');
    if (m) m.setAttribute('content', 'only ' + t);
  })();
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/monsooncss@0.2.0/dist/monsoon.min.css">
<style>
${themeCss()}
  :root { --seed: #0b6e64; --display: 'Cormorant Garamond', 'Hiragino Mincho ProN', 'Yu Mincho', serif; --mono: 'Martian Mono', ui-monospace, monospace; }
  body { min-height: 100vh; display: grid; place-items: center; overflow-x: hidden; color: var(--ink); font-family: 'Chakra Petch', ui-sans-serif, system-ui, sans-serif; background: var(--bg); }
  .sky { position: fixed; inset: 0; z-index: -1; fill: var(--star); opacity: var(--stars-op); }
  .sky svg { width: 100%; height: 100%; }
  main { text-align: center; padding: 2rem 1.25rem; }
  .art { width: min(420px, 88vw); height: auto; display: block; margin: 0 auto; }
  .tw { animation: tw 3.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
  .tw2 { animation-delay: -1.2s; } .tw3 { animation-delay: -2.1s; }
  @keyframes tw { 50% { opacity: .3; transform: scale(.7); } }
  .code { font: 600 .8rem/1 var(--mono); color: var(--brass); letter-spacing: .3em; margin-top: 1.5rem; }
  h1 { font: 700 clamp(2.4rem, 6vw, 4rem)/1 var(--display); margin-top: .7rem; }
  p.body { color: var(--ink-2); margin-top: .8rem; }
  a.back { display: inline-block; margin-top: 1.8rem; padding: .85rem 1.4rem; font: 600 .95rem/1 'Chakra Petch', sans-serif; letter-spacing: .08em; text-transform: uppercase; text-decoration: none; color: var(--brass-ink); background: var(--brass); border: 1px solid var(--brass); }
  a.back:hover { background: var(--brass-2); }
  a.back:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
  @media (prefers-reduced-motion: reduce) { .tw { animation: none; } }
</style>
</head>
<body class="antialiased">
<div class="sky" aria-hidden="true">${art.starfield(1600, 900, 160, 3)}</div>
<main>
  ${art.sized(art.dome({ lost: true })).replace('<svg ', '<svg class="art" ')}
  <p class="code">404</p>
  <h1>${t.notFoundTitle}</h1>
  <p class="body">${t.notFoundBody}</p>
  <a class="back" href="/hexowl/">${t.notFoundBack}</a>
</main>
</body>
</html>
`;
}

// ------------------------------------------------------------------ write

const pages = [];
for (const lang of LANGS) {
  const html = render(lang);
  mkdirSync(root + 'docs/' + lang.dir, { recursive: true });
  writeFileSync(root + 'docs/' + lang.dir + 'index.html', html);
  pages.push([lang, html]);
}
writeFileSync(root + 'docs/404.html', notFound());
writeFileSync(root + 'docs/.nojekyll', '');
writeFileSync(root + 'docs/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
const alt = LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${SITE + l.dir}"/>`).join('\n');
writeFileSync(
  root + 'docs/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map((l) => `  <url>\n    <loc>${SITE + l.dir}</loc>\n    <lastmod>${LASTMOD}</lastmod>\n${alt}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}"/>\n  </url>`).join('\n')}
</urlset>
`,
);

// ------------------------------------------------------------------ checks

const ALLOWED = [
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
  'https://cdn.jsdelivr.net/npm/monsooncss@0.2.0/',
  'https://cdn.jsdelivr.net/npm/voodoojs@1.1.0/',
];
const VOID = new Set(['meta', 'link', 'br', 'img', 'input', 'hr', 'source', 'area', 'base', 'col', 'embed', 'track', 'wbr']);
const tmp = mkdtempSync(join(tmpdir(), 'hexowl-site-'));
for (const [lang, html] of [...pages, [{ code: '404' }, notFound()]]) {
  const where = `docs/${lang.dir ?? ''}${lang.code === '404' ? '404.html' : 'index.html'}`;
  if (/\{\{[\w:-]+\}\}/.test(html.replace(/<script type="module">[\s\S]*?<\/script>/, ''))) throw new Error(where + ': unreplaced placeholder');
  if (lang.code !== '404') {
    const title = html.match(/<title>([^<]*)<\/title>/)[1];
    const desc = html.match(/<meta name="description" content="([^"]*)"/)[1];
    if (title.length > 60) throw new Error(`${where}: title is ${title.length} characters`);
    if (desc.length > 155) throw new Error(`${where}: description is ${desc.length} characters`);
    if ((html.match(/<h1[\s>]/g) || []).length !== 1) throw new Error(`${where}: expected exactly one h1`);
    if (!/<link rel="alternate" hreflang="x-default"/.test(html)) throw new Error(`${where}: no x-default`);
  }
  if (/[\u2013\u2014]/.test(html)) throw new Error(where + ': en or em dash found');
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(html)) throw new Error(where + ': emoji found');
  // Only the allowed external resources are loaded (src/href of link, script, img).
  for (const m of html.matchAll(/<(?:link|script|img)\b[^>]*?\s(?:src|href)="(https?:[^"]+)"/g)) {
    const isNav = /rel="(canonical|alternate)"/.test(m[0]);
    if (!isNav && !ALLOWED.some((a) => m[1].startsWith(a))) throw new Error(`${where}: external resource ${m[1]}`);
  }
  // Tag balance, outside script, style and pre contents.
  const body = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const stack = [];
  for (const m of body.matchAll(/<(\/?)([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/g)) {
    const [, close, name, self] = m;
    const tag = name.toLowerCase();
    if (VOID.has(tag) || self) continue;
    if (!close) stack.push(tag);
    else if (stack.pop() !== tag) throw new Error(`${where}: unbalanced </${tag}> near ${m.index}`);
  }
  if (stack.length) throw new Error(`${where}: unclosed ${stack.join(', ')}`);
  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.find((id, i) => ids.indexOf(id) !== i);
  if (dup) throw new Error(`${where}: duplicate id ${dup}`);
  // The inlined module must parse.
  const mod = html.match(/<script type="module">([\s\S]*?)<\/script>/);
  if (mod) {
    const f = join(tmp, `${lang.code}.mjs`);
    writeFileSync(f, mod[1]);
    execFileSync(process.execPath, ['--check', f]);
  }
}
console.log(`site built: ${LANGS.map((l) => 'docs/' + l.dir + 'index.html').join(', ')}, 404, robots, sitemap (library ${kib(gz)} gzipped)`);
