/**
 * hexowl: base64, base64url and hex for Uint8Array with the exact semantics
 * of the ECMAScript `Uint8Array` base64 and hex methods (ES2026).
 * @packageDocumentation
 */

/** Which base64 alphabet to use. `"base64url"` uses `-` and `_` (RFC 4648 section 5). */
export type Base64Alphabet = 'base64' | 'base64url';

/**
 * What to do with a final chunk that has fewer than 4 characters.
 * - `"loose"` (default): decode it, padding optional, extra bits ignored.
 * - `"strict"`: require full padding and zero extra bits, else SyntaxError.
 * - `"stop-before-partial"`: stop before it, so streaming input can resume.
 */
export type LastChunkHandling = 'loose' | 'strict' | 'stop-before-partial';

export interface ToBase64Options {
  /** Defaults to `"base64"`. Any other value than the two alphabets is a TypeError. */
  alphabet?: Base64Alphabet;
  /** Leave out the trailing `=` padding. Defaults to `false`. */
  omitPadding?: boolean;
}

export interface FromBase64Options {
  /** Defaults to `"base64"`. Characters of the other alphabet are a SyntaxError. */
  alphabet?: Base64Alphabet;
  /** Defaults to `"loose"`. */
  lastChunkHandling?: LastChunkHandling;
}

/** Result of the `setFrom*` functions. */
export interface SetFromResult {
  /** Number of characters of the input string that were consumed. */
  read: number;
  /** Number of bytes written into the target. */
  written: number;
}

/**
 * Encodes bytes as base64, like `Uint8Array.prototype.toBase64`.
 * @throws {TypeError} if `bytes` is not a Uint8Array, its buffer is detached,
 *   `options` is not an object, or `options.alphabet` is invalid.
 */
export function toBase64(bytes: Uint8Array, options?: ToBase64Options): string;

/**
 * Encodes bytes as lowercase hex, like `Uint8Array.prototype.toHex`.
 * @throws {TypeError} if `bytes` is not a Uint8Array or its buffer is detached.
 */
export function toHex(bytes: Uint8Array): string;

/**
 * Decodes base64 into a new Uint8Array, like `Uint8Array.fromBase64`.
 * ASCII whitespace (tab, line feed, form feed, carriage return, space) is skipped.
 * @throws {TypeError} if `string` is not a string or an option is invalid.
 * @throws {SyntaxError} if `string` is not valid base64 for the options.
 */
export function fromBase64(string: string, options?: FromBase64Options): Uint8Array;

/**
 * Decodes hex (either case, no whitespace) into a new Uint8Array, like `Uint8Array.fromHex`.
 * @throws {TypeError} if `string` is not a string.
 * @throws {SyntaxError} if the length is odd or a character is not a hex digit.
 */
export function fromHex(string: string): Uint8Array;

/**
 * Decodes base64 into `target`, like `Uint8Array.prototype.setFromBase64`.
 * Stops when `target` is full. On a SyntaxError, the bytes decoded before the
 * bad chunk are already written.
 * @throws {TypeError} for a bad target, string or option, or a detached target.
 * @throws {SyntaxError} if the input is invalid before the target is full.
 */
export function setFromBase64(target: Uint8Array, string: string, options?: FromBase64Options): SetFromResult;

/**
 * Decodes hex into `target`, like `Uint8Array.prototype.setFromHex`.
 * Stops when `target` is full. On a SyntaxError, the bytes decoded before the
 * bad pair are already written.
 * @throws {TypeError} for a bad target or string, or a detached target.
 * @throws {SyntaxError} if the length is odd or a bad pair is reached.
 */
export function setFromHex(target: Uint8Array, string: string): SetFromResult;

/**
 * Adds the native methods to `Uint8Array` and `Uint8Array.prototype`, each
 * only when missing. Returns the names that were added.
 */
export function install(): Array<'toBase64' | 'toHex' | 'setFromBase64' | 'setFromHex' | 'fromBase64' | 'fromHex'>;

/** `true` when the runtime has all six native methods and hexowl delegates to them. */
export const nativeSupport: boolean;
