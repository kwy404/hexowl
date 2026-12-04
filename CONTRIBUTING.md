# Contributing to hexowl

Thanks for helping. Issues and pull requests are welcome.

## Ground rules

- hexowl follows the ECMAScript specification for `Uint8Array.fromBase64`,
  `Uint8Array.prototype.toBase64`, `setFromBase64`, `fromHex`, `toHex` and
  `setFromHex`. A behavior change must point to the spec text (or to the
  output of a native implementation that follows it).
- No runtime dependencies. Development tooling stays minimal: tests use
  `node:test`, scripts are plain Node.js.
- Plain ASCII prose in code comments and docs.

## Setup

```sh
git clone https://github.com/kwy404/hexowl.git
cd hexowl
npm test            # builds dist/ and runs every test
npm run coverage    # line, branch and function coverage of src/
npm run bench       # benchmarks (see bench/bench.mjs for competitors)
npm run size        # size of the ESM entry
npm run site        # rebuilds docs/ from site/ and src/
npm run serve       # serves docs/ on http://localhost:8080
```

To cross check against the native methods, run the tests with a runtime that
has them, for example `bun test ./test/spec.test.js ./test/native.test.js`.

## Layout

- `src/pure.js`: the spec algorithms in plain JavaScript.
- `src/index.js`: picks native, Buffer or pure code, and `install()`.
- `index.d.ts`: hand written types.
- `scripts/`: CommonJS build, size report, site build and a static server.
- `site/`: the landing page template and its translations.

## Pull requests

Add a test for every fix, keep `npm test` green, and describe the change in
`CHANGELOG.md` under an "Unreleased" heading.
