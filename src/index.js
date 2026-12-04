// hexowl: base64, base64url and hex for Uint8Array, the way ECMA-262 says.
//
// Each export follows the ECMAScript "Uint8Array to/from base64 and hex"
// semantics exactly. When the runtime ships the native methods, they are
// used. Otherwise a pure JavaScript implementation runs, and in Node.js large
// inputs are handed to Buffer, but only when the result is provably identical.

import {
  encodeBase64,
  encodeHex,
  fromBase64Core,
  fromBase64Pure,
  fromHexPure,
  getBuffer,
  getByteOffset,
  maxDecodedLength,
  readFromBase64Options,
  readToBase64Options,
  setFromBase64Pure,
  setFromHexPure,
  toBase64Pure,
  toHexPure,
  validateUint8Array,
  viewLength,
} from './pure.js';

const U8 = Uint8Array;
const proto = /** @type {any} */ (U8.prototype);
const ctor = /** @type {any} */ (U8);

// Native methods, captured before install() can add ours.
const nativeToBase64 = proto.toBase64;
const nativeToHex = proto.toHex;
const nativeSetFromBase64 = proto.setFromBase64;
const nativeSetFromHex = proto.setFromHex;
const nativeFromBase64 = ctor.fromBase64;
const nativeFromHex = ctor.fromHex;

/**
 * True when the runtime provides all six native methods, in which case every
 * export of this module delegates to them.
 */
export const nativeSupport =
  typeof nativeToBase64 === 'function' &&
  typeof nativeToHex === 'function' &&
  typeof nativeSetFromBase64 === 'function' &&
  typeof nativeSetFromHex === 'function' &&
  typeof nativeFromBase64 === 'function' &&
  typeof nativeFromHex === 'function';

// Node.js Buffer, only in Node.js itself (never a bundler shim).
const g = /** @type {any} */ (globalThis);
const NodeBuffer =
  !nativeSupport &&
  typeof g.process === 'object' &&
  g.process !== null &&
  typeof g.process.versions === 'object' &&
  g.process.versions !== null &&
  typeof g.process.versions.node === 'string' &&
  typeof g.Buffer === 'function' &&
  typeof g.Buffer.from === 'function'
    ? g.Buffer
    : null;

// Inputs at least this large go to Buffer in Node.js (smaller ones are faster
// in plain JavaScript because creating a Buffer view has a fixed cost).
const BUFFER_MIN_BYTES = 256;
const BUFFER_MIN_CHARS = 344;

/**
 * Encodes bytes as a base64 or base64url string, like
 * `Uint8Array.prototype.toBase64`.
 * @param {Uint8Array} bytes
 * @param {{ alphabet?: 'base64' | 'base64url', omitPadding?: boolean }} [options]
 * @returns {string}
 */
export function toBase64(bytes, options) {
  // Exercised by test/environments.test.js on a fresh copy, and natively in Bun.
  /* node:coverage ignore next */
  if (nativeSupport) return nativeToBase64.call(bytes, options);
  if (NodeBuffer === null) return toBase64Pure(bytes, options);
  validateUint8Array(bytes, 'toBase64');
  const [url, omitPadding] = readToBase64Options(options, 'toBase64');
  const length = viewLength(bytes, 'toBase64');
  if (length < BUFFER_MIN_BYTES) return encodeBase64(bytes, length, url, omitPadding);
  const view = NodeBuffer.from(getBuffer.call(bytes), getByteOffset.call(bytes), length);
  if (!url) {
    const s = view.toString('base64');
    if (!omitPadding) return s;
    const pad = length % 3 === 0 ? 0 : 3 - (length % 3);
    return pad === 0 ? s : s.slice(0, s.length - pad);
  }
  // Node's base64url never pads.
  const s = view.toString('base64url');
  if (omitPadding) return s;
  const rest = length % 3;
  return rest === 0 ? s : rest === 1 ? s + '==' : s + '=';
}

/**
 * Encodes bytes as a lowercase hex string, like `Uint8Array.prototype.toHex`.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function toHex(bytes) {
  // Exercised by test/environments.test.js on a fresh copy, and natively in Bun.
  /* node:coverage ignore next */
  if (nativeSupport) return nativeToHex.call(bytes);
  if (NodeBuffer === null) return toHexPure(bytes);
  validateUint8Array(bytes, 'toHex');
  const length = viewLength(bytes, 'toHex');
  if (length < BUFFER_MIN_BYTES) return encodeHex(bytes, length);
  return NodeBuffer.from(getBuffer.call(bytes), getByteOffset.call(bytes), length).toString('hex');
}

/**
 * Decodes a base64 or base64url string into a new Uint8Array, like
 * `Uint8Array.fromBase64`.
 * @param {string} string
 * @param {{ alphabet?: 'base64' | 'base64url', lastChunkHandling?: 'loose' | 'strict' | 'stop-before-partial' }} [options]
 * @returns {Uint8Array}
 */
export function fromBase64(string, options) {
  // Exercised by test/environments.test.js on a fresh copy, and natively in Bun.
  /* node:coverage ignore next */
  if (nativeSupport) return nativeFromBase64(string, options);
  if (NodeBuffer === null || typeof string !== 'string' || string.length < BUFFER_MIN_CHARS) {
    return fromBase64Pure(string, options);
  }
  const [url, lastChunkHandling] = readFromBase64Options(options, 'fromBase64');
  // Node's decoder is lenient (it skips bad characters, accepts both
  // alphabets and truncates non Latin-1 characters), so its output is only
  // trusted when encoding it again gives back the input exactly. Canonical
  // input decodes the same way in every lastChunkHandling mode, except that
  // an unpadded partial last chunk is only accepted by "loose".
  const out = new U8(maxDecodedLength(string));
  const view = NodeBuffer.from(out.buffer, 0, out.length);
  const n = view.write(string, 'base64');
  if (n === out.length) {
    const padded = string.charCodeAt(string.length - 1) === 0x3d;
    let again = view.toString(url ? 'base64url' : 'base64');
    if (url && padded) again += n % 3 === 1 ? '==' : n % 3 === 2 ? '=' : '';
    if (again === string && (n % 3 === 0 || padded || lastChunkHandling === 0)) return out;
  }
  return fromBase64Core(string, url, lastChunkHandling);
}

/**
 * Decodes a hex string into a new Uint8Array, like `Uint8Array.fromHex`.
 * @param {string} string
 * @returns {Uint8Array}
 */
export function fromHex(string) {
  // Exercised by test/environments.test.js on a fresh copy, and natively in Bun.
  /* node:coverage ignore next */
  if (nativeSupport) return nativeFromHex(string);
  if (NodeBuffer === null || typeof string !== 'string' || string.length < BUFFER_MIN_CHARS) {
    return fromHexPure(string);
  }
  if (string.length % 2 === 0) {
    const out = new U8(string.length >> 1);
    const view = NodeBuffer.from(out.buffer, 0, out.length);
    // Node truncates non Latin-1 characters to one byte, so the result is
    // only trusted when it encodes back to the input (lowercase input).
    if (view.write(string, 'hex') === out.length && view.toString('hex') === string) return out;
  }
  return fromHexPure(string);
}

/**
 * Decodes a base64 or base64url string into an existing Uint8Array, like
 * `Uint8Array.prototype.setFromBase64`. Stops when the target is full.
 * @param {Uint8Array} target
 * @param {string} string
 * @param {{ alphabet?: 'base64' | 'base64url', lastChunkHandling?: 'loose' | 'strict' | 'stop-before-partial' }} [options]
 * @returns {{ read: number, written: number }}
 */
export function setFromBase64(target, string, options) {
  // Exercised by test/environments.test.js on a fresh copy, and natively in Bun.
  /* node:coverage ignore next */
  if (nativeSupport) return nativeSetFromBase64.call(target, string, options);
  return setFromBase64Pure(target, string, options);
}

/**
 * Decodes a hex string into an existing Uint8Array, like
 * `Uint8Array.prototype.setFromHex`. Stops when the target is full.
 * @param {Uint8Array} target
 * @param {string} string
 * @returns {{ read: number, written: number }}
 */
export function setFromHex(target, string) {
  // Exercised by test/environments.test.js on a fresh copy, and natively in Bun.
  /* node:coverage ignore next */
  if (nativeSupport) return nativeSetFromHex.call(target, string);
  return setFromHexPure(target, string);
}

// Polyfill bodies. Method shorthand gives them the right name, no prototype
// and no [[Construct]], like built in methods. Their length matches the spec.
const polyfills = {
  toBase64(/** @type {any} */ options = undefined) {
    return toBase64(/** @type {any} */ (this), options);
  },
  toHex() {
    return toHex(/** @type {any} */ (this));
  },
  setFromBase64(/** @type {any} */ string, /** @type {any} */ options = undefined) {
    return setFromBase64(/** @type {any} */ (this), string, options);
  },
  setFromHex(/** @type {any} */ string) {
    return setFromHex(/** @type {any} */ (this), string);
  },
  fromBase64(/** @type {any} */ string, /** @type {any} */ options = undefined) {
    return fromBase64(string, options);
  },
  fromHex(/** @type {any} */ string) {
    return fromHex(string);
  },
};

/**
 * Adds the six methods to `Uint8Array` and `Uint8Array.prototype`, each one
 * only when the runtime does not already have it. Safe to call many times.
 * @returns {string[]} names of the methods that were added, for example
 *   `["toBase64", "fromBase64"]`; empty when nothing was missing.
 */
export function install() {
  /** @type {string[]} */
  const added = [];
  const keys = /** @type {(keyof typeof polyfills)[]} */ (Object.keys(polyfills));
  for (const name of keys) {
    const host = name === 'fromBase64' || name === 'fromHex' ? ctor : proto;
    if (typeof host[name] === 'function') continue;
    Object.defineProperty(host, name, {
      value: polyfills[name],
      writable: true,
      enumerable: false,
      configurable: true,
    });
    added.push(name);
  }
  return added;
}
