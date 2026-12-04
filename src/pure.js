// Pure JavaScript implementation of the ECMAScript "Uint8Array to/from base64
// and hex" algorithms (ECMA-262, sections on Uint8Array.fromBase64,
// Uint8Array.prototype.toBase64 and friends, originally the TC39 proposal
// https://tc39.es/proposal-arraybuffer-base64/spec/).
//
// Every function in this file follows the spec step order, including the
// order in which option properties are read and the moment errors are thrown.
// It never calls user code except through option property getters, exactly
// like the spec.

const STD_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const URL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const HEX_CHARS = '0123456789abcdef';

// Decode tables: 0..63 is a sextet value, -1 invalid, -2 ASCII whitespace,
// -3 the padding character "=".
const INVALID = -1;
const PAD = -3;

/** @param {string} chars */
function makeDecodeTable(chars) {
  const table = new Int8Array(256).fill(INVALID);
  for (let i = 0; i < 64; i++) table[chars.charCodeAt(i)] = i;
  // ASCII whitespace as defined by the spec: TAB, LF, FF, CR, SPACE.
  table[0x09] = table[0x0a] = table[0x0c] = table[0x0d] = table[0x20] = -2;
  table[0x3d] = PAD;
  return table;
}

const DEC_STD = makeDecodeTable(STD_CHARS);
const DEC_URL = makeDecodeTable(URL_CHARS);

const DEC_HEX = new Int8Array(256).fill(INVALID);
for (let i = 0; i < 16; i++) {
  DEC_HEX[HEX_CHARS.charCodeAt(i)] = i;
  DEC_HEX[HEX_CHARS.toUpperCase().charCodeAt(i)] = i;
}

// Encode tables: char codes for single sextets, and 2 character strings for
// 12 bit pairs (base64) or a byte (hex), used by the string building path.
/** @param {string} chars */
function makePairs(chars) {
  const pairs = new Array(4096);
  for (let i = 0; i < 4096; i++) pairs[i] = chars[i >> 6] + chars[i & 63];
  return pairs;
}

/** @type {string[] | undefined} */
let pairsStd;
/** @type {string[] | undefined} */
let pairsUrl;
const HEX_PAIRS = new Array(256);
for (let i = 0; i < 256; i++) HEX_PAIRS[i] = HEX_CHARS[i >> 4] + HEX_CHARS[i & 15];

const CODES_STD = new Uint8Array(64);
const CODES_URL = new Uint8Array(64);
for (let i = 0; i < 64; i++) {
  CODES_STD[i] = STD_CHARS.charCodeAt(i);
  CODES_URL[i] = URL_CHARS.charCodeAt(i);
}
const HEX_CODES = new Uint8Array(16);
for (let i = 0; i < 16; i++) HEX_CODES[i] = HEX_CHARS.charCodeAt(i);

// Above this many input bytes, encoders write ASCII into a byte buffer and
// turn it into a string with TextDecoder, which beats string concatenation.
const ASCII_DECODE_MIN = 4096;
/** @type {TextDecoder | null | undefined} */
let latin1;
function getLatin1() {
  if (latin1 === undefined) {
    try {
      latin1 = new TextDecoder('latin1');
      /* node:coverage ignore next 3 */
    } catch {
      latin1 = null;
    }
  }
  return latin1;
}

// Intrinsic accessors, captured once so that user code (own properties,
// patched prototypes) cannot change what the algorithms observe.
const TypedArrayProto = Object.getPrototypeOf(Uint8Array.prototype);
/** @param {string} name */
const getter = (name) =>
  /** @type {(this: unknown) => any} */ (
    /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(TypedArrayProto, name)).get
  );
const getTag = /** @type {(this: unknown) => string | undefined} */ (
  /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(TypedArrayProto, Symbol.toStringTag)).get
);
const getLength = getter('length');
const getBuffer = getter('buffer');
const getByteOffset = getter('byteOffset');
const validateTypedArray = TypedArrayProto.keys;

export { getBuffer, getByteOffset };

/**
 * ValidateUint8Array: throws a TypeError unless `value` is a real Uint8Array
 * (subclasses and arrays from other realms included).
 * @param {unknown} value
 * @param {string} where
 * @returns {asserts value is Uint8Array}
 */
export function validateUint8Array(value, where) {
  if (getTag.call(value) !== 'Uint8Array') {
    throw new TypeError(where + ': expected a Uint8Array');
  }
}

/**
 * Length of a validated Uint8Array, throwing a TypeError when its buffer is
 * detached or the view is out of bounds (IsTypedArrayOutOfBounds).
 * @param {Uint8Array} bytes
 * @param {string} where
 */
export function viewLength(bytes, where) {
  const length = getLength.call(bytes);
  if (length === 0) {
    // A detached or out of bounds view also reports 0; ValidateTypedArray
    // tells them apart from a genuinely empty array.
    try {
      validateTypedArray.call(bytes);
    } catch {
      throw new TypeError(where + ': the Uint8Array is detached or out of bounds');
    }
  }
  return length;
}

/**
 * GetOptionsObject.
 * @param {unknown} options
 * @param {string} where
 * @returns {Record<string, unknown> | undefined}
 */
function getOptions(options, where) {
  if (options === undefined) return undefined;
  if ((typeof options === 'object' && options !== null) || typeof options === 'function') {
    return /** @type {Record<string, unknown>} */ (options);
  }
  throw new TypeError(where + ': options must be an object');
}

/**
 * Reads and validates the "alphabet" option. Returns true for base64url.
 * @param {Record<string, unknown> | undefined} opts
 * @param {string} where
 */
function readAlphabet(opts, where) {
  if (opts === undefined) return false;
  const alphabet = opts.alphabet;
  if (alphabet === undefined || alphabet === 'base64') return false;
  if (alphabet === 'base64url') return true;
  throw new TypeError(where + ': alphabet must be "base64" or "base64url"');
}

const LOOSE = 0;
const STRICT = 1;
const STOP = 2;

/**
 * Reads and validates the "lastChunkHandling" option.
 * @param {Record<string, unknown> | undefined} opts
 * @param {string} where
 */
function readLastChunkHandling(opts, where) {
  if (opts === undefined) return LOOSE;
  const mode = opts.lastChunkHandling;
  if (mode === undefined || mode === 'loose') return LOOSE;
  if (mode === 'strict') return STRICT;
  if (mode === 'stop-before-partial') return STOP;
  throw new TypeError(where + ': lastChunkHandling must be "loose", "strict" or "stop-before-partial"');
}

/**
 * Parsed and validated toBase64 options: [isUrl, omitPadding].
 * @param {unknown} options
 * @param {string} where
 * @returns {[boolean, boolean]}
 */
export function readToBase64Options(options, where) {
  const opts = getOptions(options, where);
  const url = readAlphabet(opts, where);
  const omitPadding = opts !== undefined && !!opts.omitPadding;
  return [url, omitPadding];
}

/**
 * Parsed and validated fromBase64 options: [isUrl, lastChunkHandling].
 * @param {unknown} options
 * @param {string} where
 * @returns {[boolean, number]}
 */
export function readFromBase64Options(options, where) {
  const opts = getOptions(options, where);
  const url = readAlphabet(opts, where);
  return [url, readLastChunkHandling(opts, where)];
}

/**
 * @param {unknown} value
 * @param {string} where
 * @returns {asserts value is string}
 */
export function validateString(value, where) {
  if (typeof value !== 'string') throw new TypeError(where + ': expected a string');
}

// ---------------------------------------------------------------------------
// Encoding

/**
 * Encodes `length` bytes of `bytes` as base64.
 * @param {Uint8Array} bytes
 * @param {number} length
 * @param {boolean} url
 * @param {boolean} omitPadding
 * @returns {string}
 */
export function encodeBase64(bytes, length, url, omitPadding) {
  const full = length - (length % 3);
  const rest = length - full;
  let out = '';
  const decoder = length >= ASCII_DECODE_MIN ? getLatin1() : null;
  if (decoder) {
    const codes = url ? CODES_URL : CODES_STD;
    const ascii = new Uint8Array(((length + 2) / 3) << 2);
    let j = 0;
    for (let i = 0; i < full; i += 3) {
      const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
      ascii[j] = codes[n >> 18];
      ascii[j + 1] = codes[(n >> 12) & 63];
      ascii[j + 2] = codes[(n >> 6) & 63];
      ascii[j + 3] = codes[n & 63];
      j += 4;
    }
    out = decoder.decode(ascii.subarray(0, j));
  } else {
    const pairs = url ? (pairsUrl ||= makePairs(URL_CHARS)) : (pairsStd ||= makePairs(STD_CHARS));
    for (let i = 0; i < full; i += 3) {
      const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
      out += pairs[n >> 12] + pairs[n & 4095];
    }
  }
  if (rest !== 0) {
    const chars = url ? URL_CHARS : STD_CHARS;
    const a = bytes[full];
    if (rest === 1) {
      out += chars[a >> 2] + chars[(a & 3) << 4];
      if (!omitPadding) out += '==';
    } else {
      const b = bytes[full + 1];
      out += chars[a >> 2] + chars[((a & 3) << 4) | (b >> 4)] + chars[(b & 15) << 2];
      if (!omitPadding) out += '=';
    }
  }
  return out;
}

/**
 * Encodes `length` bytes of `bytes` as lowercase hex.
 * @param {Uint8Array} bytes
 * @param {number} length
 * @returns {string}
 */
export function encodeHex(bytes, length) {
  const decoder = length >= ASCII_DECODE_MIN ? getLatin1() : null;
  if (decoder) {
    const ascii = new Uint8Array(length * 2);
    for (let i = 0, j = 0; i < length; i++, j += 2) {
      const b = bytes[i];
      ascii[j] = HEX_CODES[b >> 4];
      ascii[j + 1] = HEX_CODES[b & 15];
    }
    return decoder.decode(ascii);
  }
  let out = '';
  for (let i = 0; i < length; i++) out += HEX_PAIRS[bytes[i]];
  return out;
}

// ---------------------------------------------------------------------------
// Decoding. Results are reported through these module level slots to avoid
// allocating a record per call.

/** Number of input characters consumed (the spec's [[Read]]). */
let resRead = 0;
/** Number of bytes produced (length of the spec's [[Bytes]]). */
let resWritten = 0;
/** Error message, or "" for none (the spec's [[Error]]). */
let resError = '';

/**
 * @param {number} read
 * @param {number} written
 * @param {string} error
 */
function result(read, written, error) {
  resRead = read;
  resWritten = written;
  resError = error;
}

/**
 * @param {string} s
 * @param {number} index
 */
function skipWhitespace(s, index) {
  const length = s.length;
  while (index < length) {
    const c = s.charCodeAt(index);
    if (c === 0x20 || c === 0x0a || c === 0x0d || c === 0x09 || c === 0x0c) index++;
    else break;
  }
  return index;
}

/**
 * The spec's FromBase64 abstract operation, writing bytes straight into
 * `out` (which must have room for every byte that can be produced, at most
 * `maxLength`). Sets resRead, resWritten and resError.
 * @param {string} s
 * @param {Uint8Array} out
 * @param {number} maxLength
 * @param {boolean} url
 * @param {number} lastChunkHandling
 */
export function decodeBase64(s, out, maxLength, url, lastChunkHandling) {
  if (maxLength === 0) return result(0, 0, '');
  const table = url ? DEC_URL : DEC_STD;
  const length = s.length;
  let read = 0;
  let written = 0;
  let index = 0;
  let chunk = 0;
  let chunkLength = 0;

  for (;;) {
    if (chunkLength === 0) {
      // Fast path: whole 4 character chunks with no whitespace or padding.
      const start = index;
      while (index + 4 <= length && maxLength - written >= 3) {
        const a = s.charCodeAt(index);
        const b = s.charCodeAt(index + 1);
        const c = s.charCodeAt(index + 2);
        const d = s.charCodeAt(index + 3);
        if ((a | b | c | d) > 255) break;
        const va = table[a];
        const vb = table[b];
        const vc = table[c];
        const vd = table[d];
        if ((va | vb | vc | vd) < 0) break;
        out[written] = (va << 2) | (vb >> 4);
        out[written + 1] = ((vb & 15) << 4) | (vc >> 2);
        out[written + 2] = ((vc & 3) << 6) | vd;
        written += 3;
        index += 4;
      }
      if (index !== start) {
        read = index;
        if (written === maxLength) return result(read, written, '');
      }
    }

    index = skipWhitespace(s, index);
    if (index === length) {
      if (chunkLength > 0) {
        if (lastChunkHandling === STOP) return result(read, written, '');
        if (lastChunkHandling === STRICT) {
          return result(read, written, 'the last chunk is incomplete and padding is required in strict mode');
        }
        if (chunkLength === 1) return result(read, written, 'a single base64 character cannot encode a byte');
        written = flushPartial(out, written, chunk, chunkLength);
      }
      return result(length, written, '');
    }

    const code = s.charCodeAt(index++);
    const value = code < 256 ? table[code] : INVALID;

    if (value === PAD) {
      if (chunkLength < 2) return result(read, written, 'unexpected padding at index ' + (index - 1));
      index = skipWhitespace(s, index);
      if (chunkLength === 2) {
        if (index === length) {
          if (lastChunkHandling === STOP) return result(read, written, '');
          return result(read, written, 'incomplete padding, expected a second "="');
        }
        if (s.charCodeAt(index) === 0x3d) index = skipWhitespace(s, index + 1);
      }
      if (index < length) return result(read, written, 'unexpected character after padding at index ' + index);
      if (lastChunkHandling === STRICT && (chunkLength === 2 ? chunk & 15 : chunk & 3) !== 0) {
        return result(read, written, 'non zero padding bits in strict mode');
      }
      written = flushPartial(out, written, chunk, chunkLength);
      return result(length, written, '');
    }

    if (value < 0) {
      return result(read, written, 'invalid base64 character at index ' + (index - 1));
    }

    const remaining = maxLength - written;
    if ((remaining === 1 && chunkLength === 2) || (remaining === 2 && chunkLength === 3)) {
      // The next byte would not fit: stop before this chunk.
      return result(read, written, '');
    }

    chunk = (chunk << 6) | value;
    if (++chunkLength === 4) {
      out[written] = chunk >> 16;
      out[written + 1] = (chunk >> 8) & 255;
      out[written + 2] = chunk & 255;
      written += 3;
      chunk = 0;
      chunkLength = 0;
      read = index;
      if (written === maxLength) return result(read, written, '');
    }
  }
}

/**
 * Writes the bytes of a 2 or 3 character chunk, ignoring the extra bits.
 * @param {Uint8Array} out
 * @param {number} written
 * @param {number} chunk
 * @param {number} chunkLength
 */
function flushPartial(out, written, chunk, chunkLength) {
  if (chunkLength === 2) {
    out[written] = chunk >> 4;
    return written + 1;
  }
  out[written] = chunk >> 10;
  out[written + 1] = (chunk >> 2) & 255;
  return written + 2;
}

/**
 * The spec's FromHex abstract operation, writing into `out`.
 * Sets resRead, resWritten and resError.
 * @param {string} s
 * @param {Uint8Array} out
 * @param {number} maxLength
 */
export function decodeHex(s, out, maxLength) {
  const length = s.length;
  if (length % 2 !== 0) return result(0, 0, 'hex string must have an even length');
  let read = 0;
  let written = 0;
  while (read < length && written < maxLength) {
    const a = s.charCodeAt(read);
    const b = s.charCodeAt(read + 1);
    const hi = a < 256 ? DEC_HEX[a] : INVALID;
    const lo = b < 256 ? DEC_HEX[b] : INVALID;
    if ((hi | lo) < 0) return result(read, written, 'invalid hex character at index ' + (hi < 0 ? read : read + 1));
    out[written++] = (hi << 4) | lo;
    read += 2;
  }
  return result(read, written, '');
}

/**
 * Upper bound of the bytes a base64 string can decode to.
 * @param {string} s
 */
export function maxDecodedLength(s) {
  let n = s.length;
  if (n > 0 && s.charCodeAt(n - 1) === 0x3d) n -= n > 1 && s.charCodeAt(n - 2) === 0x3d ? 2 : 1;
  return Math.floor(n / 4) * 3 + ((n % 4) * 3 >> 2);
}

/**
 * Copies `out` into an exactly sized Uint8Array when it is too long.
 * @param {Uint8Array} out
 * @param {number} written
 */
function exact(out, written) {
  return written === out.length ? out : out.slice(0, written);
}

// ---------------------------------------------------------------------------
// Public algorithms (pure JavaScript, no native or Buffer fast paths).

/**
 * Uint8Array.prototype.toBase64 semantics.
 * @param {Uint8Array} bytes
 * @param {{ alphabet?: 'base64' | 'base64url', omitPadding?: boolean }} [options]
 * @returns {string}
 */
export function toBase64Pure(bytes, options) {
  validateUint8Array(bytes, 'toBase64');
  const [url, omitPadding] = readToBase64Options(options, 'toBase64');
  return encodeBase64(bytes, viewLength(bytes, 'toBase64'), url, omitPadding);
}

/**
 * Uint8Array.prototype.toHex semantics.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function toHexPure(bytes) {
  validateUint8Array(bytes, 'toHex');
  return encodeHex(bytes, viewLength(bytes, 'toHex'));
}

/**
 * Uint8Array.fromBase64 semantics.
 * @param {string} string
 * @param {{ alphabet?: 'base64' | 'base64url', lastChunkHandling?: 'loose' | 'strict' | 'stop-before-partial' }} [options]
 * @returns {Uint8Array}
 */
export function fromBase64Pure(string, options) {
  validateString(string, 'fromBase64');
  const [url, lastChunkHandling] = readFromBase64Options(options, 'fromBase64');
  return fromBase64Core(string, url, lastChunkHandling);
}

/**
 * FromBase64 into a new, exactly sized Uint8Array, throwing its SyntaxError.
 * Options must already be validated.
 * @param {string} string
 * @param {boolean} url
 * @param {number} lastChunkHandling
 */
export function fromBase64Core(string, url, lastChunkHandling) {
  const out = new Uint8Array(maxDecodedLength(string));
  decodeBase64(string, out, Infinity, url, lastChunkHandling);
  if (resError !== '') throw new SyntaxError('fromBase64: ' + resError);
  return exact(out, resWritten);
}

/**
 * Uint8Array.fromHex semantics.
 * @param {string} string
 * @returns {Uint8Array}
 */
export function fromHexPure(string) {
  validateString(string, 'fromHex');
  const out = new Uint8Array(string.length >> 1);
  decodeHex(string, out, Infinity);
  if (resError !== '') throw new SyntaxError('fromHex: ' + resError);
  return out;
}

/**
 * Uint8Array.prototype.setFromBase64 semantics.
 * @param {Uint8Array} target
 * @param {string} string
 * @param {{ alphabet?: 'base64' | 'base64url', lastChunkHandling?: 'loose' | 'strict' | 'stop-before-partial' }} [options]
 * @returns {{ read: number, written: number }}
 */
export function setFromBase64Pure(target, string, options) {
  validateUint8Array(target, 'setFromBase64');
  validateString(string, 'setFromBase64');
  const [url, lastChunkHandling] = readFromBase64Options(options, 'setFromBase64');
  decodeBase64(string, target, viewLength(target, 'setFromBase64'), url, lastChunkHandling);
  // Bytes decoded before an error stay written, as in the spec.
  if (resError !== '') throw new SyntaxError('setFromBase64: ' + resError);
  return { read: resRead, written: resWritten };
}

/**
 * Uint8Array.prototype.setFromHex semantics.
 * @param {Uint8Array} target
 * @param {string} string
 * @returns {{ read: number, written: number }}
 */
export function setFromHexPure(target, string) {
  validateUint8Array(target, 'setFromHex');
  validateString(string, 'setFromHex');
  decodeHex(string, target, viewLength(target, 'setFromHex'));
  if (resError !== '') throw new SyntaxError('setFromHex: ' + resError);
  return { read: resRead, written: resWritten };
}
