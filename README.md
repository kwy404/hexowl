<p align="center"><a href="https://github.com/sponsors/kwy404"><img src="https://img.shields.io/badge/Sponsor-kwy404-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="Sponsor kwy404 on GitHub"></a></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
    <img src="assets/banner-light.svg" alt="hexowl: Bytes to base64 and hex, the way the spec says." width="880">
  </picture>
</p>

<p align="center">
  <b>English</b> &middot; <a href="i18n/README.pt.md">Português</a> &middot; <a href="i18n/README.es.md">Español</a> &middot; <a href="i18n/README.ja.md">日本語</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/hexowl"><img src="https://img.shields.io/npm/v/hexowl?color=0d9488&label=npm" alt="npm version"></a>
  <a href="https://bundlephobia.com/package/hexowl"><img src="https://img.shields.io/bundlephobia/minzip/hexowl?color=0d9488&label=size" alt="bundle size"></a>
  <a href="https://github.com/kwy404/hexowl/actions/workflows/ci.yml"><img src="https://github.com/kwy404/hexowl/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0d9488" alt="MIT license"></a>
</p>

**hexowl** is a spec exact ponyfill and polyfill for the ES2026 `Uint8Array` base64, base64url and hex methods (`toBase64`, `fromBase64`, `setFromBase64`, `toHex`, `fromHex`, `setFromHex`) in every runtime, with the exact behavior the ECMAScript specification defines: the same output, the same `TypeError` and `SyntaxError` cases, the same whitespace and padding rules, the same partial writes. When the runtime already has the native methods, hexowl calls them. When it does not, a fast pure JavaScript implementation runs (and in Node.js, large inputs go through `Buffer` whenever the result is provably identical). About 4 KiB gzipped, zero dependencies, ESM and CommonJS, fully typed.

[Website and live playground](https://kwy404.github.io/hexowl/)

## Install

```sh
npm install hexowl
```

## Quick start

```js
import { toBase64, fromBase64, toHex, fromHex } from 'hexowl';

const bytes = new TextEncoder().encode('Hello, owl!');

toBase64(bytes); // 'SGVsbG8sIG93bCE='
toBase64(bytes, { alphabet: 'base64url', omitPadding: true }); // 'SGVsbG8sIG93bCE'
toHex(bytes); // '48656c6c6f2c206f776c21'

fromBase64('SGVsbG8sIG93bCE='); // Uint8Array(11) [72, 101, ...]
fromBase64(' SGVs bG8s\nIG93bCE= '); // whitespace is skipped, same bytes
fromHex('cafe'); // Uint8Array(2) [202, 254]

fromBase64('SGl=', { lastChunkHandling: 'strict' }); // throws SyntaxError (non zero padding bits)
fromBase64('SGVs!G8='); // throws SyntaxError (invalid character)
```

CommonJS works too:

```js
const { toBase64, fromHex } = require('hexowl');
```

Or add the methods to `Uint8Array` itself, only where they are missing (do this in applications, not in libraries):

```js
import { install } from 'hexowl';

install();
new Uint8Array([1, 2, 3]).toBase64(); // 'AQID'
Uint8Array.fromHex('c0ffee'); // Uint8Array(3) [192, 255, 238]
```

## API

Every function behaves like the native method it is named after. "Native" below means `Uint8Array.prototype.toBase64` and friends as specified in ECMA-262 (ES2026).

### `toBase64(bytes, options?)`

Encodes a `Uint8Array` as base64.

- `bytes`: a `Uint8Array` (subclasses such as `Buffer` are fine, other typed arrays are not).
- `options.alphabet`: `'base64'` (default, `+` and `/`) or `'base64url'` (`-` and `_`).
- `options.omitPadding`: `true` to leave out the trailing `=`. Defaults to `false`.
- Returns a `string`.
- Throws `TypeError` if `bytes` is not a `Uint8Array`, if `options` is not an object or `undefined`, if `alphabet` is not one of the two strings, or if the buffer is detached or the view is out of bounds.

### `fromBase64(string, options?)`

Decodes base64 into a new `Uint8Array`.

- `string`: must be a string (no coercion).
- `options.alphabet`: `'base64'` (default) or `'base64url'`. Characters of the other alphabet are errors.
- `options.lastChunkHandling`: what to do with a final chunk of fewer than 4 characters:
  - `'loose'` (default): decode it, padding optional, extra bits ignored. A single leftover character is still an error.
  - `'strict'`: require correct padding and zero padding bits.
  - `'stop-before-partial'`: ignore the incomplete chunk (useful for streaming).
- Returns a `Uint8Array` with its own, exactly sized `ArrayBuffer`.
- Throws `TypeError` for a non string or bad options, `SyntaxError` for invalid input.

### `setFromBase64(target, string, options?)`

Decodes base64 into an existing `Uint8Array`, writing from index 0 and stopping when it is full. Same options as `fromBase64`.

- Returns `{ read, written }`: characters consumed and bytes written. `read` lets you resume: keep `string.slice(read)` for the next call.
- A chunk that would not fit is not started, so `read` always ends on a chunk boundary.
- On a `SyntaxError`, the bytes decoded before the bad chunk are already written into `target`.
- Throws `TypeError` for a bad `target`, string or options, or a detached target.

### `toHex(bytes)`

Encodes a `Uint8Array` as lowercase hex. Returns a `string`. Throws `TypeError` like `toBase64`.

### `fromHex(string)`

Decodes hex (upper or lower case, no whitespace, even length) into a new `Uint8Array`. Throws `TypeError` for a non string and `SyntaxError` for an odd length or a non hex character.

### `setFromHex(target, string)`

Decodes hex into an existing `Uint8Array`, stopping when it is full. Returns `{ read, written }`. Bytes before an invalid pair are written before the `SyntaxError` is thrown. An odd length is always a `SyntaxError`, even for an empty target.

### `install()`

Defines `Uint8Array.fromBase64`, `Uint8Array.fromHex`, and `Uint8Array.prototype.toBase64`, `toHex`, `setFromBase64`, `setFromHex`, each only if missing, as non enumerable methods with the right `name` and `length`. Returns the names it added, for example `['toBase64', 'fromBase64', ...]`, or `[]`.

### `nativeSupport`

`true` when the runtime has all six native methods, in which case every function above delegates to them.

### Types

`index.d.ts` ships with the package and exports `Base64Alphabet`, `LastChunkHandling`, `ToBase64Options`, `FromBase64Options` and `SetFromResult`. `install()` does not augment the global `Uint8Array` type; TypeScript 5.9 and later already declare the methods in `lib.esnext`.

## Behavior notes and spec references

hexowl implements these parts of ECMA-262 (originally the TC39 proposal [Uint8Array to/from base64](https://github.com/tc39/proposal-arraybuffer-base64), now in ES2026): `Uint8Array.prototype.toBase64`, `Uint8Array.prototype.toHex`, `Uint8Array.fromBase64`, `Uint8Array.fromHex`, `Uint8Array.prototype.setFromBase64`, `Uint8Array.prototype.setFromHex`, and the abstract operations `FromBase64`, `FromHex`, `DecodeBase64Chunk`, `SkipAsciiWhitespace`, `GetOptionsObject` and `ValidateUint8Array`.

- **Order of checks.** The receiver or target is validated first, then the string, then options are read in spec order (`alphabet`, then `omitPadding` or `lastChunkHandling`), then the buffer is checked for detachment. A getter that detaches the buffer is caught.
- **Whitespace.** Only ASCII whitespace is skipped in base64: U+0009, U+000A, U+000C, U+000D and U+0020. Hex allows none.
- **Padding.** `=` is only valid after 2 or 3 characters of a chunk, and nothing but whitespace may follow it. `'AA='` (one `=` where two are needed) is an error, except in `stop-before-partial`, which stops before it.
- **Extra bits.** In `'strict'` mode the unused bits of the last chunk must be zero (`'SGk='` is fine, `'SGl='` is not). Other modes ignore them.
- **Full targets.** `setFromBase64` stops as soon as the target is full and does not look at the rest of the input. An empty target reads nothing at all, so even invalid input returns `{ read: 0, written: 0 }`.
- **Errors carry partial results.** `setFromBase64` and `setFromHex` write the bytes of every complete chunk before the error.
- **Error messages** are hexowl's own; the error types match the spec.

## Benchmarks

`npm run bench` (see [bench/bench.mjs](bench/bench.mjs)). Median of 5 runs, MB/s of raw bytes, higher is better. AMD Ryzen 7 7800X3D, Windows 10, 2026-12-04. Competitors were installed in a scratch folder, never in this package.

**Node.js 24.16.0** (no native methods: hexowl uses its own code, and Buffer for inputs of 256 bytes or more):

| base64 encode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 240 | 5400 | 4785 |
| hexowl (pure JS) | 191 | 263 | 649 |
| Buffer | 378 | 6065 | 4709 |
| base64-js 1.5.1 | 82 | 119 | 109 |
| js-base64 3.9.8 | 161 | 304 | 268 |

| base64 decode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 306 | 1082 | 1425 |
| hexowl (pure JS) | 312 | 428 | 480 |
| Buffer | 332 | 3395 | 5580 |
| base64-js 1.5.1 | 350 | 544 | 522 |
| js-base64 3.9.8 | 126 | 323 | 151 |

| hex encode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 221 | 3207 | 3152 |
| hexowl (pure JS) | 221 | 283 | 485 |
| Buffer | 360 | 3428 | 2647 |

| hex decode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 274 | 773 | 693 |
| hexowl (pure JS) | 267 | 297 | 306 |
| Buffer | 314 | 1623 | 1764 |

**Bun 1.3.14** (native methods present: hexowl delegates to them):

| base64 encode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 1051 | 7220 | 14562 |
| native | 1111 | 6996 | 15353 |
| hexowl (pure JS) | 235 | 367 | 1038 |
| Buffer | 245 | 3429 | 11387 |
| base64-js 1.5.1 | 49 | 58 | 59 |
| js-base64 3.9.8 | 629 | 5861 | 13651 |

| base64 decode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 451 | 3725 | 12130 |
| native | 452 | 3814 | 11218 |
| hexowl (pure JS) | 390 | 783 | 873 |
| Buffer | 185 | 4161 | 13610 |
| base64-js 1.5.1 | 519 | 820 | 890 |
| js-base64 3.9.8 | 176 | 643 | 389 |

Hex in Bun: hexowl and native are within 1 percent of each other (about 1350 MB/s encode and 3700 MB/s decode at 1 KiB).

What the numbers say, honestly:

- In Node.js, plain `Buffer` is still faster than hexowl at decoding. Buffer does no validation; hexowl only trusts Buffer's output after checking that it encodes back to the exact input, and that check costs time.
- For 32 byte inputs, everyone is dominated by call overhead, and Buffer wins in Node.js.
- The pure JavaScript decoder is a little slower than base64-js, which does not validate its input (see below).
- Where native methods exist, hexowl adds no measurable overhead.

## Size

`npm run size` joins the ESM entry (`src/index.js` and `src/pure.js`), strips comments and indentation, and gzips at level 9: **4.0 KiB** (4108 bytes; 15.8 KiB stripped, 27.6 KiB raw with comments). No minifier is used, so a bundler with one will ship less. Unused functions are tree shaken.

## Compatibility

| Runtime | What hexowl uses |
| --- | --- |
| Node.js 18, 20, 22, 24 | pure JavaScript, Buffer for large inputs |
| Bun 1.3 | native methods |
| Deno 2.x (recent releases) | native methods |
| Browsers with the methods (Chrome 140, Firefox 133, Safari 18.2) | native methods |
| Other browsers | pure JavaScript |

hexowl needs ES2020 and typed arrays. Detached and resizable buffers are handled where the runtime supports them. CI runs the tests on Node.js 18 to 24 (Linux, plus Windows and macOS on 24), on Bun with the native methods, and a smoke test on Deno.

A note on JavaScriptCore: the native `setFromBase64` in Bun 1.3.14 (and therefore likely Safari) deviates from the spec when the target fills up exactly. It throws when invalid characters follow the last chunk that fits, validates the input even for an empty target, and counts trailing whitespace in `read`. hexowl's own implementation follows the spec; where the engine has native methods, hexowl calls them and you get the engine's behavior. The test suite documents these cases.

## Why not X?

Facts below were checked against base64-js 1.5.1 and js-base64 3.9.8 installed from npm.

- **`Buffer`**: Node.js only (bundlers need a polyfill), and lenient: `Buffer.from('Zm9v!!!!', 'base64')` silently drops the bad characters, both alphabets are accepted, and non Latin-1 characters are truncated to bytes when decoding hex (`Buffer.from('\u0161\u0161', 'hex')` gives `<aa>`). hexowl uses Buffer internally only as an accelerator, after proving the result is the same.
- **`atob` / `btoa`**: work on binary strings rather than bytes, need a conversion loop on both sides, have no base64url, no hex and no streaming.
- **base64-js**: requires the input length to be a multiple of 4 (`'Zg'` throws), but decodes invalid characters as zero bits instead of failing (`'Zm9v!!!!'` gives 6 bytes). No base64url output, no hex.
- **js-base64**: drops invalid characters silently (`'Zm9v!!!!'` decodes to `foo`), accepts both alphabets in one string, and has no hex. It does offer many string helpers that hexowl does not.
- **Writing your own**: the spec has a dozen corner cases (padding after whitespace, the `stop-before-partial` boundary, partial writes before errors, extra bits). hexowl's tests port them.

hexowl's goal is narrow: behave exactly like the standard methods, so that you can delete it the day every runtime you support has them.

## FAQ

**Is it really identical to the native methods?** It follows the specification text. The test suite cross checks it against the native methods of the running engine (in CI: Bun) with 40,000 random inputs per method, and against Buffer for valid input. During development it was also compared with V8's implementation (Node.js 24 with `--js-base-64`, which has `fromBase64`, `fromHex`, `toBase64` and `toHex`) on 800,000 random cases, with no difference. The only differences found are the JavaScriptCore deviations described above.

**Why are error messages different from the native ones?** Engines word their messages differently from each other too. Only the error types are specified, and those match.

**Can I force the pure implementation?** Not through the public API. The functions pick native methods when present on purpose, so your code behaves the same with or without hexowl.

**How do I decode a stream?** Call `setFromBase64(target, pending, { lastChunkHandling: 'stop-before-partial' })`, keep `pending.slice(read)`, and decode the final remainder with `fromBase64`.

**Does `install()` change anything in Bun, Deno or new browsers?** No, it returns `[]` there.

## Website

The [website](https://kwy404.github.io/hexowl/) is built from `site/` by `npm run site`, with the real library inlined. It is built with [Monsoon](https://github.com/kwy404/monsoon) (CSS), [Voodoo.js](https://github.com/kwy404/Voodoo.js) (interactive islands) and [glyphfox](https://github.com/kwy404/glyphfox) (icons), and is available in English, Portuguese, Spanish and Japanese.

## Development

```sh
npm test            # builds dist/ and runs all tests (node:test)
npm run coverage    # 100% lines and functions in src/
npm run bench
npm run size
npm run site
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). Made by Alexandre Kohler ([GitHub](https://github.com/kwy404)).
