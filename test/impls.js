// The implementations every conformance test runs against: the pure spec
// code, the public entry (Buffer accelerated in Node.js), and the CommonJS
// build. When the runtime has the native methods, they are tested too.
import { createRequire } from 'node:module';
import * as pure from '../src/pure.js';
import * as index from '../src/index.js';

const require = createRequire(import.meta.url);
const cjs = require('../dist/index.cjs');

/** @type {Record<string, any>} */
export const impls = {
  pure: {
    toBase64: pure.toBase64Pure,
    toHex: pure.toHexPure,
    fromBase64: pure.fromBase64Pure,
    fromHex: pure.fromHexPure,
    setFromBase64: pure.setFromBase64Pure,
    setFromHex: pure.setFromHexPure,
  },
  index,
  cjs,
};

const U8 = /** @type {any} */ (Uint8Array);
if (typeof U8.fromBase64 === 'function' && typeof U8.prototype.setFromHex === 'function') {
  impls.native = {
    toBase64: (b, o) => U8.prototype.toBase64.call(b, o),
    toHex: (b) => U8.prototype.toHex.call(b),
    fromBase64: (s, o) => U8.fromBase64(s, o),
    fromHex: (s) => U8.fromHex(s),
    setFromBase64: (t, s, o) => U8.prototype.setFromBase64.call(t, s, o),
    setFromHex: (t, s) => U8.prototype.setFromHex.call(t, s),
  };
}

/** Deterministic PRNG (mulberry32). @param {number} seed */
export function prng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** @param {ArrayLike<number>} a */
export const arr = (a) => Array.from(a);
