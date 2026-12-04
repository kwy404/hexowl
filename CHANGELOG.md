# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## 0.1.1 - 2026-12-04

Fixed: the npm page shows the English README (translations moved to i18n/)

## [0.1.0] - 2026-12-04

### Added

- `toBase64`, `fromBase64`, `setFromBase64`, `toHex`, `fromHex` and `setFromHex`
  with the exact ECMAScript semantics, delegating to the native methods when
  the runtime has all of them.
- Pure JavaScript implementation with no dependencies, plus Buffer fast paths
  in Node.js that are only taken when the result is provably identical.
- `install()` to add any missing method to `Uint8Array` and its prototype.
- `nativeSupport` flag.
- ESM and CommonJS builds with TypeScript declarations.
