// Cross checks the pure spec code against the runtime's native methods, when
// the running engine has them (Bun, Deno, recent browsers, newer Node.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { impls, prng, arr } from './impls.js';

const native = impls.native;
const pure = impls.pure;
// JavaScriptCore deviates from the spec in setFromBase64 when the target
// fills up exactly (it validates or reads the rest of the string). Those
// cases are counted but not failed there.
const JSC = typeof (/** @type {any} */ (globalThis).Bun) !== 'undefined';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const EXTRA = '-_= \t\n\f\r!\u0130\u00e9\u000b';
const HEXCHARS = '0123456789abcdefABCDEF';

function outcome(f) {
  try {
    const v = f();
    return JSON.stringify(['ok', v instanceof Uint8Array ? arr(v) : v]);
  } catch (e) {
    return JSON.stringify(['throws', /** @type {Error} */ (e).name]);
  }
}

test('pure implementation matches the native methods', { skip: !native && 'runtime has no native base64 methods' }, () => {
  const rnd = prng(2026);
  const pick = (s) => s[Math.floor(rnd() * s.length)];
  let jscDeviations = 0;
  for (let i = 0; i < 40000; i++) {
    const len = Math.floor(rnd() * 14);
    let s = '';
    for (let j = 0; j < len; j++) s += rnd() < 0.85 ? pick(ALPHABET) : pick(EXTRA);
    let h = '';
    for (let j = 0; j < len; j++) h += rnd() < 0.92 ? pick(HEXCHARS) : pick(EXTRA);
    const opts = {
      alphabet: rnd() < 0.5 ? 'base64' : 'base64url',
      lastChunkHandling: pick(['loose', 'strict', 'stop-before-partial']),
    };
    const size = Math.floor(rnd() * 10);
    const bytes = new Uint8Array(len).map(() => Math.floor(rnd() * 256));

    assert.equal(outcome(() => pure.fromBase64(s, opts)), outcome(() => native.fromBase64(s, opts)), JSON.stringify([s, opts]));
    assert.equal(outcome(() => pure.fromHex(h)), outcome(() => native.fromHex(h)), JSON.stringify(h));
    assert.equal(outcome(() => pure.toBase64(bytes, { alphabet: opts.alphabet, omitPadding: size > 4 })), outcome(() => native.toBase64(bytes, { alphabet: opts.alphabet, omitPadding: size > 4 })));
    assert.equal(outcome(() => pure.toHex(bytes)), outcome(() => native.toHex(bytes)));

    const a = new Uint8Array(size).fill(7);
    const b = new Uint8Array(size).fill(7);
    const x = outcome(() => pure.setFromBase64(a, s, opts)) + arr(a);
    const y = outcome(() => native.setFromBase64(b, s, opts)) + arr(b);
    if (x !== y && JSC) jscDeviations++;
    else assert.equal(x, y, JSON.stringify([s, opts, size]));

    const c = new Uint8Array(size).fill(7);
    const d = new Uint8Array(size).fill(7);
    assert.equal(outcome(() => pure.setFromHex(c, h)) + arr(c), outcome(() => native.setFromHex(d, h)) + arr(d), JSON.stringify([h, size]));
  }
  if (jscDeviations) console.log(`# JavaScriptCore setFromBase64 deviations from the spec: ${jscDeviations} of 40000`);
});
