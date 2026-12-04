// Property style tests with a fixed seed: round trips, agreement between the
// pure code and the public entry (including the Node.js Buffer fast paths),
// and agreement with Buffer for valid input.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { impls, prng, arr } from './impls.js';

const NodeBuffer = /** @type {any} */ (globalThis).Buffer;
const { pure, index } = impls;
const MODES = ['loose', 'strict', 'stop-before-partial'];

/** @param {() => number} rnd @param {number} max */
function randomBytes(rnd, max) {
  const n = Math.floor(rnd() * max);
  const b = new Uint8Array(n);
  for (let i = 0; i < n; i++) b[i] = Math.floor(rnd() * 256);
  return b;
}

/** Runs f and returns a comparable outcome. */
function outcome(f) {
  try {
    const v = f();
    return ['ok', v instanceof Uint8Array ? arr(v) : v];
  } catch (e) {
    return ['throws', /** @type {Error} */ (e).name];
  }
}

test('round trips for every option combination', () => {
  const rnd = prng(0x6e7f);
  for (let i = 0; i < 3000; i++) {
    const bytes = randomBytes(rnd, i < 2900 ? 64 : 5000);
    const expected = arr(bytes);
    for (const h of [pure, index]) {
      for (const alphabet of ['base64', 'base64url']) {
        for (const omitPadding of [false, true]) {
          const s = h.toBase64(bytes, { alphabet, omitPadding });
          assert.deepEqual(arr(h.fromBase64(s, { alphabet })), expected);
          if (!omitPadding || bytes.length % 3 === 0) {
            assert.deepEqual(arr(h.fromBase64(s, { alphabet, lastChunkHandling: 'strict' })), expected);
          }
          const target = new Uint8Array(bytes.length);
          assert.deepEqual(h.setFromBase64(target, s, { alphabet }), { read: s.length, written: bytes.length });
          assert.deepEqual(arr(target), expected);
        }
      }
      const hex = h.toHex(bytes);
      assert.deepEqual(arr(h.fromHex(hex)), expected);
      assert.deepEqual(arr(h.fromHex(hex.toUpperCase())), expected);
    }
  }
});

test('encoders agree with Buffer', { skip: !NodeBuffer && 'no Buffer' }, () => {
  const rnd = prng(42);
  for (let i = 0; i < 2000; i++) {
    const bytes = randomBytes(rnd, i % 10 === 0 ? 20000 : 600);
    const buf = NodeBuffer.from(bytes);
    for (const h of [pure, index]) {
      assert.equal(h.toBase64(bytes), buf.toString('base64'));
      assert.equal(h.toBase64(bytes, { alphabet: 'base64url', omitPadding: true }), buf.toString('base64url'));
      assert.equal(h.toHex(bytes), buf.toString('hex'));
    }
  }
});

test('decoders agree with Buffer on valid input', { skip: !NodeBuffer && 'no Buffer' }, () => {
  const rnd = prng(7);
  for (let i = 0; i < 2000; i++) {
    const bytes = randomBytes(rnd, i % 10 === 0 ? 20000 : 600);
    const b64 = NodeBuffer.from(bytes).toString('base64');
    const hex = NodeBuffer.from(bytes).toString('hex');
    for (const h of [pure, index]) {
      assert.deepEqual(arr(h.fromBase64(b64)), arr(NodeBuffer.from(b64, 'base64')));
      assert.deepEqual(arr(h.fromHex(hex)), arr(NodeBuffer.from(hex, 'hex')));
    }
  }
});

// Mutates a valid encoding with characters that exercise every branch.
const NOISE = ['', ' ', '\n', '=', '==', '!', '-', '_', '+', '/', 'A', '\u0130', '\u0161', '\u00e9', 'g', 'G', '\t', 'Q'];

/** @param {() => number} rnd @param {string} s */
function mutate(rnd, s) {
  const edits = Math.floor(rnd() * 3);
  for (let k = 0; k < edits; k++) {
    const at = Math.floor(rnd() * (s.length + 1));
    const del = rnd() < 0.5 ? 1 : 0;
    s = s.slice(0, at) + NOISE[Math.floor(rnd() * NOISE.length)] + s.slice(at + del);
  }
  return s;
}

test('public entry matches the pure spec code on noisy input', () => {
  const rnd = prng(1234);
  for (let i = 0; i < 6000; i++) {
    // Mostly long strings, so that the Buffer fast paths are attempted.
    const bytes = randomBytes(rnd, i % 3 === 0 ? 40 : 700);
    const alphabet = rnd() < 0.5 ? 'base64' : 'base64url';
    const omitPadding = rnd() < 0.3;
    const b64 = mutate(rnd, pure.toBase64(bytes, { alphabet, omitPadding }));
    const hex = mutate(rnd, rnd() < 0.5 ? pure.toHex(bytes) : pure.toHex(bytes).toUpperCase());
    for (const lastChunkHandling of MODES) {
      const opts = { alphabet, lastChunkHandling };
      assert.deepEqual(
        outcome(() => index.fromBase64(b64, opts)),
        outcome(() => pure.fromBase64(b64, opts)),
        JSON.stringify([b64.slice(-12), opts]),
      );
      const size = Math.floor(rnd() * (bytes.length + 4));
      const t1 = new Uint8Array(size);
      const t2 = new Uint8Array(size);
      assert.deepEqual(
        outcome(() => index.setFromBase64(t1, b64, opts)),
        outcome(() => pure.setFromBase64(t2, b64, opts)),
      );
      assert.deepEqual(arr(t1), arr(t2));
    }
    assert.deepEqual(outcome(() => index.fromHex(hex)), outcome(() => pure.fromHex(hex)));
  }
});

test('encoders give the same answer for every input size', () => {
  // Crosses the 256 byte Buffer threshold and the 4096 byte TextDecoder one.
  const rnd = prng(99);
  for (const n of [0, 1, 2, 3, 255, 256, 257, 4095, 4096, 4097, 9001]) {
    const bytes = new Uint8Array(n).map(() => Math.floor(rnd() * 256));
    for (const omitPadding of [false, true]) {
      for (const alphabet of ['base64', 'base64url']) {
        assert.equal(index.toBase64(bytes, { alphabet, omitPadding }), pure.toBase64(bytes, { alphabet, omitPadding }));
      }
    }
    assert.equal(index.toHex(bytes), pure.toHex(bytes));
    // Subarray views at an odd offset of a shared backing buffer.
    const view = new Uint8Array(n + 3).subarray(3);
    view.set(bytes);
    assert.equal(index.toBase64(view), pure.toBase64(bytes));
    assert.equal(index.toHex(view), pure.toHex(bytes));
  }
});
