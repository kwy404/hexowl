// Page logic. The build puts the real hexowl source (src/pure.js and
// src/index.js), the chart code and the BENCH, LANGS and T constants in
// front of this file, all in one module. Interactive parts are Voodoo.js
// islands: each factory below returns the state and methods of one island.

const U8A = /** @type {any} */ (Uint8Array);
const hasNative = typeof U8A.fromBase64 === 'function' && typeof U8A.prototype.setFromHex === 'function';
const $ = (id) => document.getElementById(id);
// Timers rather than animation frames, so this also works in background tabs.
const later = (fn) => setTimeout(fn, 20);
/** Focuses an element once Voodoo has shown it (retries for a few frames). */
function focusSoon(id, tries = 20) {
  const el = $(id);
  if (el && el.offsetParent !== null) {
    el.focus();
    if (document.activeElement === el) return;
  }
  if (tries > 0) setTimeout(() => focusSoon(id, tries - 1), 16);
}

document.body.classList.remove('no-js');

// ---------------------------------------------------------------- playground

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function showBytes(bytes) {
  const list = Array.from(bytes.slice(0, 48)).join(', ');
  return `Uint8Array(${bytes.length}) [${list}${bytes.length > 48 ? ', ...' : ''}]`;
}

function outcome(fn) {
  try {
    const v = fn();
    if (v instanceof Uint8Array) return { text: showBytes(v), key: 'ok:' + Array.from(v).join(','), err: false };
    if (typeof v === 'string') return { text: JSON.stringify(v), key: 'ok:' + v, err: false };
    return { text: v.text, key: 'ok:' + v.key, err: false };
  } catch (e) {
    return { text: `${e.name}: ${e.message}`, key: 'err:' + e.name, err: true };
  }
}

/** Highlights whitespace, padding and invalid characters of the input. */
function highlight(op, input, alphabet) {
  if (op === 'toBase64' || op === 'toHex') return esc(input) + ' ';
  const hexMode = op === 'fromHex';
  const valid = hexMode ? /[0-9a-fA-F]/ : alphabet === 'base64url' ? /[A-Za-z0-9_-]/ : /[A-Za-z0-9+/]/;
  let html = '';
  // Characters are kept as they are so the overlay lines up with the textarea.
  for (const ch of input) {
    if (valid.test(ch)) html += esc(ch);
    else if (!hexMode && ch === '=') html += '<span class="hl-pad">=</span>';
    else if (!hexMode && ch === '\n') html += '\n';
    else if (!hexMode && /[ \t\f\r]/.test(ch)) html += `<span class="hl-ws">${ch}</span>`;
    else html += `<span class="hl-bad">${esc(ch)}</span>`;
  }
  return html + ' ';
}

function opts(o) {
  const parts = Object.entries(o)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v}'` : v}`);
  return parts.length ? `, { ${parts.join(', ')} }` : '';
}

function run(op, input, alphabet, omitPadding, lch, target) {
  const lines = Array.from({ length: Math.max(1, input.split('\n').length) }, (_, i) => i + 1).join('\n');
  const bytes = new TextEncoder().encode(input);
  const alpha = alphabet === 'base64url' ? alphabet : undefined;
  const mode = lch === 'loose' ? undefined : lch;
  let ours;
  let native = null;
  let call = '';
  let meta = '';
  if (op === 'toBase64') {
    const o = { alphabet: alpha, omitPadding: omitPadding || undefined };
    call = `toBase64(bytes${opts(o)})`;
    meta = `${bytes.length} ${T.pgBytes}`;
    ours = outcome(() => toBase64Pure(bytes, o));
    if (hasNative) native = outcome(() => bytes.toBase64(o));
  } else if (op === 'toHex') {
    call = 'toHex(bytes)';
    meta = `${bytes.length} ${T.pgBytes}`;
    ours = outcome(() => toHexPure(bytes));
    if (hasNative) native = outcome(() => bytes.toHex());
  } else if (op === 'fromBase64') {
    const o = { alphabet: alpha, lastChunkHandling: mode };
    call = `fromBase64(string${opts(o)})`;
    meta = `${input.length} ${T.pgChars}`;
    ours = outcome(() => fromBase64Pure(input, o));
    if (hasNative) native = outcome(() => U8A.fromBase64(input, o));
  } else if (op === 'fromHex') {
    call = 'fromHex(string)';
    meta = `${input.length} ${T.pgChars}`;
    ours = outcome(() => fromHexPure(input));
    if (hasNative) native = outcome(() => U8A.fromHex(input));
  } else {
    const o = { alphabet: alpha, lastChunkHandling: mode };
    call = `setFromBase64(new Uint8Array(${target}), string${opts(o)})`;
    meta = `${input.length} ${T.pgChars}`;
    const setRun = (fn) => {
      const t = new Uint8Array(target);
      try {
        const r = fn(t);
        return { text: `{ read: ${r.read}, written: ${r.written} }\n${showBytes(t)}`, key: `${r.read},${r.written},${t}` };
      } catch (e) {
        // Bytes decoded before the error are already in the target.
        e.message += `\n${showBytes(t)}`;
        throw e;
      }
    };
    ours = outcome(() => setRun((t) => setFromBase64Pure(t, input, o)));
    if (hasNative) native = outcome(() => setRun((t) => t.setFromBase64(input, o)));
  }
  return {
    call,
    meta,
    lines,
    hl: highlight(op, input, alphabet),
    ours: ours.text,
    oursErr: ours.err,
    native: native ? native.text : null,
    nativeErr: native ? native.err : false,
    same: native ? native.key === ours.key : null,
  };
}

/** Roving radio group keyboard support (arrows, Home, End). */
function segKey(e, key) {
  const radios = Array.from(e.currentTarget.querySelectorAll('[role="radio"]'));
  const i = radios.indexOf(document.activeElement);
  if (i < 0) return;
  let j = i;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % radios.length;
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + radios.length) % radios.length;
  else if (e.key === 'Home') j = 0;
  else if (e.key === 'End') j = radios.length - 1;
  else return;
  e.preventDefault();
  this[key] = radios[j].dataset.value;
  later(() => radios[j].focus());
}

/**
 * Keyboard handling shared by the listboxes (WAI-ARIA select only combobox
 * style: a button that opens a listbox with aria-activedescendant).
 */
function listbox({ count, isOpen, setOpen, getActive, setActive, selected, pick, listId, buttonId }) {
  const open = () => {
    setActive(selected());
    setOpen(true);
    focusSoon(listId);
  };
  const close = (focusButton) => {
    if (!isOpen()) return;
    setOpen(false);
    if (focusButton) focusSoon(buttonId);
  };
  return {
    toggle: () => (isOpen() ? close(true) : open()),
    close,
    buttonKey(e) {
      // Keys that arrive before focus has moved into the open list act on it.
      if (isOpen() && e.key !== 'Enter' && e.key !== ' ') return this.listKey(e);
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        open();
      }
    },
    listKey(e) {
      const n = count();
      const a = getActive();
      if (e.key === 'ArrowDown') setActive(Math.min(n - 1, a + 1));
      else if (e.key === 'ArrowUp') setActive(Math.max(0, a - 1));
      else if (e.key === 'Home') setActive(0);
      else if (e.key === 'End') setActive(n - 1);
      else if (e.key === 'Enter' || e.key === ' ') pick(a);
      else if (e.key === 'Escape') close(true);
      else if (e.key === 'Tab') return close(false);
      else return;
      e.preventDefault();
    },
  };
}

const SAMPLES = {
  hello: { op: 'toBase64', input: 'Hello, owl!', alphabet: 'base64', lch: 'loose' },
  ws: { op: 'fromBase64', input: 'SGVs bG8s\n  b3ds IQ==\n', alphabet: 'base64', lch: 'loose' },
  bits: { op: 'fromBase64', input: 'SGl=', alphabet: 'base64', lch: 'strict' },
  url: { op: 'fromBase64', input: '_-8_-w', alphabet: 'base64url', lch: 'loose' },
  bad: { op: 'fromBase64', input: 'SGVsbG8*IQ==', alphabet: 'base64', lch: 'loose' },
};

function playground() {
  const state = {
    op: 'toBase64',
    alphabet: 'base64',
    omitPadding: false,
    lch: 'loose',
    modes: ['loose', 'strict', 'stop-before-partial'],
    lchOpen: false,
    lchActive: 0,
    target: 8,
    input: 'Hello, owl!',
    r: run('toBase64', 'Hello, owl!', 'base64', false, 'loose', 8),
    segKey,
    sample(name) {
      Object.assign(this, SAMPLES[name]);
    },
    sliderKey(e) {
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4, PageDown: -4 }[e.key];
      if (step) this.target = Math.min(24, Math.max(0, this.target + step));
      else if (e.key === 'Home') this.target = 0;
      else if (e.key === 'End') this.target = 24;
      else return;
      e.preventDefault();
    },
    sliderDown(e) {
      const el = e.currentTarget;
      const set = (ev) => {
        const rect = el.getBoundingClientRect();
        this.target = Math.round(Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width)) * 24);
      };
      set(e);
      el.focus();
      el.setPointerCapture(e.pointerId);
      const up = () => {
        el.removeEventListener('pointermove', set);
        el.removeEventListener('pointerup', up);
      };
      el.addEventListener('pointermove', set);
      el.addEventListener('pointerup', up);
    },
  };
  return state;
}

// The lastChunkHandling listbox lives in the playground scope; its methods
// are added once Voodoo has made the scope reactive (they need `this`).
function withListbox(target) {
  const lb = (self) =>
    listbox({
      count: () => self.modes.length,
      isOpen: () => self.lchOpen,
      setOpen: (v) => (self.lchOpen = v),
      getActive: () => self.lchActive,
      setActive: (v) => (self.lchActive = v),
      selected: () => self.modes.indexOf(self.lch),
      pick: (i) => {
        self.lch = self.modes[i];
        lb(self).close(true);
      },
      listId: 'lch-list',
      buttonId: 'lch-btn',
    });
  target.lchToggle = function () {
    lb(this).toggle();
  };
  target.lchClose = function (f) {
    lb(this).close(f);
  };
  target.lchButtonKey = function (e) {
    lb(this).buttonKey(e);
  };
  target.lchListKey = function (e) {
    lb(this).listKey(e);
  };
  target.lchPick = function (i) {
    this.lch = this.modes[i];
    lb(this).close(true);
  };
  return target;
}

// ------------------------------------------------------------------ header

function langMenu() {
  const current = LANGS.findIndex((l) => l.current);
  const go = (i) => {
    try {
      localStorage.setItem('hexowl-lang', LANGS[i].code);
    } catch {}
    location.href = LANGS[i].href + location.hash;
  };
  const state = { open: false, active: current };
  const lb = (self) =>
    listbox({
      count: () => LANGS.length,
      isOpen: () => self.open,
      setOpen: (v) => (self.open = v),
      getActive: () => self.active,
      setActive: (v) => (self.active = v),
      selected: () => current,
      pick: go,
      listId: 'lang-list',
      buttonId: 'lang-btn',
    });
  state.toggle = function () {
    lb(this).toggle();
  };
  state.close = function (f) {
    lb(this).close(f);
  };
  state.buttonKey = function (e) {
    lb(this).buttonKey(e);
  };
  state.listKey = function (e) {
    lb(this).listKey(e);
  };
  state.pick = go;
  return state;
}

function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

/** Sets the scheme that Monsoon and the page tokens read: data-theme on <html>. */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
}

function themeSwitch() {
  const state = {
    dark: isDark(),
    toggle() {
      this.dark = !this.dark;
      const t = this.dark ? 'dark' : 'light';
      applyTheme(t);
      try {
        localStorage.setItem('hexowl-theme', t);
      } catch {}
    },
  };
  return state;
}

// Without a stored choice, follow the OS when it changes.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  let stored = null;
  try {
    stored = localStorage.getItem('hexowl-theme');
  } catch {}
  if (stored) return;
  applyTheme(e.matches ? 'dark' : 'light');
  // The switch island listens for this and re-reads the attribute.
  document.querySelector('.themebtn')?.dispatchEvent(new Event('themechange'));
});

function copier(text) {
  return {
    done: false,
    copy() {
      const ok = () => {
        this.done = true;
        setTimeout(() => (this.done = false), 1600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, () => {});
    },
  };
}

function tabs(count) {
  return {
    sel: 0,
    tabKey(e) {
      let j = this.sel;
      if (e.key === 'ArrowRight') j = (j + 1) % count;
      else if (e.key === 'ArrowLeft') j = (j - 1 + count) % count;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = count - 1;
      else return;
      e.preventDefault();
      this.sel = j;
      const tabsEls = e.currentTarget.querySelectorAll('[role="tab"]');
      later(() => tabsEls[j].focus());
    },
  };
}

function benchChart() {
  return { rt: '0', op: '0', size: '1', segKey, svg: (rt, op, size) => benchSvg(BENCH, rt, op, size) };
}

function accordion() {
  return {
    open: 0,
    faqKey(e) {
      const btns = Array.from(e.currentTarget.querySelectorAll('.faq-btn'));
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      let j = i;
      if (e.key === 'ArrowDown') j = (i + 1) % btns.length;
      else if (e.key === 'ArrowUp') j = (i - 1 + btns.length) % btns.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = btns.length - 1;
      else return;
      e.preventDefault();
      btns[j].focus();
    },
  };
}

const V = /** @type {any} */ (window).V;
Object.assign(V.config.globals, {
  run,
  playground: () => withListbox(playground()),
  langMenu,
  themeSwitch,
  isDark,
  copier,
  tabs,
  benchChart,
  accordion,
});

// ------------------------------------------------------------------ motion

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts a number up from zero once it is on screen. */
function countUp(el) {
  const to = parseFloat(el.dataset.to || '0');
  const dec = +(el.dataset.dec || 0);
  const t0 = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / 1100);
    el.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(dec);
    if (k < 1) setTimeout(step, 16);
  };
  step();
}

const io =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        (entries) => {
          for (const en of entries) {
            if (!en.isIntersecting) continue;
            en.target.classList.add('in');
            for (const c of en.target.querySelectorAll('.count')) countUp(c);
            io.unobserve(en.target);
          }
        },
        { rootMargin: '0px 0px -8% 0px' },
      )
    : null;
for (const el of document.querySelectorAll('.reveal')) {
  if (io && !reduced) io.observe(el);
  else el.classList.add('in');
}

// Sticky header condenses once the page scrolls; the hero drifts a little.
const topbar = $('topbar');
const stage = $('stage');
let ticking = false;
function onScroll() {
  ticking = false;
  const y = scrollY;
  topbar?.classList.toggle('condensed', y > 8);
  if (stage && !reduced && y < 1200) stage.style.setProperty('--sy', String(Math.min(1, y / 600)));
}
addEventListener(
  'scroll',
  () => {
    if (!ticking) {
      ticking = true;
      setTimeout(onScroll, 16);
    }
  },
  { passive: true },
);
onScroll();

// Pointer parallax on the hero layers, and the owl watches the pointer.
const owlEl = $('owl');
const pupils = owlEl ? owlEl.querySelectorAll('.pupil') : [];
if (!reduced) {
  addEventListener(
    'pointermove',
    (e) => {
      if (stage) {
        const r = stage.getBoundingClientRect();
        if (r.bottom > 0) {
          stage.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
          stage.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
        }
      }
      if (owlEl) {
        const r = owlEl.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height * 0.45);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 400) * 6;
        for (const p of pupils) p.setAttribute('transform', `translate(${((dx / d) * k).toFixed(2)} ${((dy / d) * k).toFixed(2)})`);
      }
    },
    { passive: true },
  );
}

// The hero code window types words and shows the real hexowl results.
const hw = {
  word: $('hw-word'),
  b64: $('hw-b64'),
  url: $('hw-url'),
  hex: $('hw-hex'),
  len: $('hw-len'),
  cells: $('hw-cells'),
};
function showWord(w, fresh) {
  const bytes = new TextEncoder().encode(w);
  hw.word.textContent = w;
  hw.b64.textContent = `'${toBase64(bytes)}'`;
  hw.url.textContent = `'${toBase64(bytes, { alphabet: 'base64url', omitPadding: true })}'`;
  hw.hex.textContent = `'${toHex(bytes)}'`;
  hw.len.textContent = String(bytes.length);
  hw.cells.innerHTML = Array.from(bytes.slice(0, 12), (b, i) => `<span${fresh && i === bytes.length - 1 ? ' class="new"' : ''}>${b.toString(16).padStart(2, '0')}</span>`).join('');
}
if (hw.word && !reduced) {
  const words = ['hexowl', 'Hello?', 'bytes!', 'ES2026', 'owl>_<'];
  let wi = 0;
  let pos = words[0].length;
  let deleting = true;
  const tick = () => {
    const w = words[wi];
    let wait = 110;
    if (deleting) {
      pos--;
      if (pos <= 0) {
        deleting = false;
        wi = (wi + 1) % words.length;
        wait = 400;
      } else wait = 55;
    } else {
      pos++;
      if (pos >= words[wi].length) {
        deleting = true;
        wait = 2600;
      }
    }
    showWord((deleting && pos === w.length ? w : words[wi]).slice(0, Math.max(0, pos)), !deleting);
    setTimeout(tick, wait);
  };
  setTimeout(tick, 2600);
}
