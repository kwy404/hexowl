<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
    <img src="../assets/banner-light.svg" alt="hexowl: バイトを base64 と hex へ、仕様のとおりに。" width="880">
  </picture>
</p>

<p align="center">
  <a href="../README.md">English</a> &middot; <a href="README.pt.md">Português</a> &middot; <a href="README.es.md">Español</a> &middot; <b>日本語</b>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/hexowl"><img src="https://img.shields.io/npm/v/hexowl?color=0d9488&label=npm" alt="npm のバージョン"></a>
  <a href="https://bundlephobia.com/package/hexowl"><img src="https://img.shields.io/bundlephobia/minzip/hexowl?color=0d9488&label=size" alt="バンドルサイズ"></a>
  <a href="https://github.com/kwy404/hexowl/actions/workflows/ci.yml"><img src="https://github.com/kwy404/hexowl/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/license-MIT-0d9488" alt="MIT ライセンス"></a>
</p>

**hexowl** は、ES2026 で追加された `Uint8Array` の base64 / hex メソッド (`toBase64`、`fromBase64`、`setFromBase64`、`toHex`、`fromHex`、`setFromHex`) を、ECMAScript 仕様が定めるとおりの挙動であらゆる実行環境に提供します。出力も、`TypeError` と `SyntaxError` になる条件も、空白とパディングの規則も、部分的な書き込みも同じです。実行環境にネイティブのメソッドがあれば hexowl はそれを呼び出し、なければ高速な純粋 JavaScript の実装が動きます (Node.js では、結果が同一だと証明できる場合に限り、大きな入力を `Buffer` で処理します)。gzip 後で約 4 KiB、依存ゼロ、ESM と CommonJS に対応し、型定義も完備しています。

[Web サイトとライブ プレイグラウンド](https://kwy404.github.io/hexowl/ja/)

## インストール

```sh
npm install hexowl
```

## クイックスタート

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

CommonJS でも使えます。

```js
const { toBase64, fromHex } = require('hexowl');
```

足りないメソッドだけを `Uint8Array` 自体に追加することもできます (アプリケーションでのみ行い、ライブラリでは行わないでください)。

```js
import { install } from 'hexowl';

install();
new Uint8Array([1, 2, 3]).toBase64(); // 'AQID'
Uint8Array.fromHex('c0ffee'); // Uint8Array(3) [192, 255, 238]
```

## API

各関数は、同じ名前のネイティブメソッドと同じように動きます。ここでいう「ネイティブ」とは、ECMA-262 (ES2026) で定義された `Uint8Array.prototype.toBase64` などのメソッドのことです。

### `toBase64(bytes, options?)`

`Uint8Array` を base64 にエンコードします。

- `bytes`: `Uint8Array` (`Buffer` などのサブクラスも可。ほかの型付き配列は不可)。
- `options.alphabet`: `'base64'` (既定値、`+` と `/`) または `'base64url'` (`-` と `_`)。
- `options.omitPadding`: `true` にすると末尾の `=` を省きます。既定値は `false`。
- 戻り値は `string`。
- `bytes` が `Uint8Array` でない場合、`options` がオブジェクトでも `undefined` でもない場合、`alphabet` が 2 つの文字列のどちらでもない場合、バッファが切り離されている (detached) かビューが範囲外の場合は `TypeError` を投げます。

### `fromBase64(string, options?)`

base64 を新しい `Uint8Array` にデコードします。

- `string`: 文字列である必要があります (型変換はしません)。
- `options.alphabet`: `'base64'` (既定値) または `'base64url'`。もう一方のアルファベットの文字はエラーです。
- `options.lastChunkHandling`: 4 文字に満たない最後のチャンクの扱い:
  - `'loose'` (既定値): デコードします。パディングは任意で、余分なビットは無視します。ただし 1 文字だけ余った場合はエラーです。
  - `'strict'`: 正しいパディングと、ゼロのパディングビットを要求します。
  - `'stop-before-partial'`: 不完全なチャンクを無視します (ストリーミングに便利)。
- 戻り値は、ちょうどのサイズの専用 `ArrayBuffer` を持つ `Uint8Array`。
- 文字列以外や不正なオプションには `TypeError`、不正な入力には `SyntaxError` を投げます。

### `setFromBase64(target, string, options?)`

base64 を既存の `Uint8Array` にデコードします。インデックス 0 から書き込み、いっぱいになったところで止まります。オプションは `fromBase64` と同じです。

- 戻り値は `{ read, written }` で、読み取った文字数と書き込んだバイト数です。`read` を使えば続きから再開できます。次の呼び出しのために `string.slice(read)` を取っておいてください。
- 収まらないチャンクは書き始めないので、`read` は必ずチャンクの境界で終わります。
- `SyntaxError` のときも、不正なチャンクより前にデコードしたバイトはすでに `target` に書き込まれています。
- `target`、文字列、オプションが不正な場合や、書き込み先が切り離されている場合は `TypeError` を投げます。

### `toHex(bytes)`

`Uint8Array` を小文字の hex にエンコードします。戻り値は `string`。`toBase64` と同じ条件で `TypeError` を投げます。

### `fromHex(string)`

hex (大文字でも小文字でも可、空白なし、偶数長) を新しい `Uint8Array` にデコードします。文字列以外には `TypeError`、奇数長や hex 以外の文字には `SyntaxError` を投げます。

### `setFromHex(target, string)`

hex を既存の `Uint8Array` にデコードし、いっぱいになったところで止まります。戻り値は `{ read, written }`。不正なペアより前のバイトは、`SyntaxError` を投げる前に書き込まれます。奇数長は、書き込み先が空でも常に `SyntaxError` です。

### `install()`

`Uint8Array.fromBase64`、`Uint8Array.fromHex`、`Uint8Array.prototype.toBase64`、`toHex`、`setFromBase64`、`setFromHex` を、それぞれ存在しない場合に限り、正しい `name` と `length` を持つ列挙不可のメソッドとして定義します。追加した名前の配列 (たとえば `['toBase64', 'fromBase64', ...]`) か、`[]` を返します。

### `nativeSupport`

実行環境に 6 つのネイティブメソッドがすべてそろっていれば `true` で、その場合は上のすべての関数がネイティブに処理を任せます。

### 型

パッケージには `index.d.ts` が含まれ、`Base64Alphabet`、`LastChunkHandling`、`ToBase64Options`、`FromBase64Options`、`SetFromResult` をエクスポートしています。`install()` はグローバルな `Uint8Array` 型を拡張しません。TypeScript 5.9 以降では `lib.esnext` にすでにこれらのメソッドが宣言されています。

## 挙動のメモと仕様の参照先

hexowl が実装しているのは ECMA-262 の次の部分です (もとは TC39 の提案 [Uint8Array to/from base64](https://github.com/tc39/proposal-arraybuffer-base64) で、現在は ES2026 に含まれています): `Uint8Array.prototype.toBase64`、`Uint8Array.prototype.toHex`、`Uint8Array.fromBase64`、`Uint8Array.fromHex`、`Uint8Array.prototype.setFromBase64`、`Uint8Array.prototype.setFromHex`、および抽象操作 `FromBase64`、`FromHex`、`DecodeBase64Chunk`、`SkipAsciiWhitespace`、`GetOptionsObject`、`ValidateUint8Array`。

- **チェックの順序。** まずレシーバーまたは書き込み先を検証し、次に文字列を、続いて仕様の順序でオプションを読み (`alphabet`、次に `omitPadding` または `lastChunkHandling`)、最後にバッファが切り離されていないかを確認します。getter の中でバッファを切り離した場合も検出します。
- **空白。** base64 で読み飛ばすのは ASCII の空白 (U+0009、U+000A、U+000C、U+000D、U+0020) だけです。hex では空白を一切認めません。
- **パディング。** `=` はチャンクの 2 文字目か 3 文字目の後にしか置けず、その後には空白しか続けられません。`'AA='` (2 つ必要なところに `=` が 1 つ) はエラーですが、`stop-before-partial` ではその手前で止まります。
- **余分なビット。** `'strict'` モードでは、最後のチャンクの未使用ビットが 0 でなければなりません (`'SGk='` は可、`'SGl='` は不可)。ほかのモードでは無視します。
- **書き込み先が満杯のとき。** `setFromBase64` は書き込み先がいっぱいになった時点で止まり、残りの入力は見ません。空の書き込み先では何も読まないので、不正な入力でも `{ read: 0, written: 0 }` を返します。
- **エラー時も部分的な結果が残ります。** `setFromBase64` と `setFromHex` は、エラーの前にある完全なチャンクのバイトをすべて書き込みます。
- **エラーメッセージ**は hexowl 独自のものです。エラーの型は仕様どおりです。

## ベンチマーク

`npm run bench` ([bench/bench.mjs](../bench/bench.mjs) を参照)。5 回実行した中央値で、生のバイト数で見た MB/s (大きいほど高速) です。AMD Ryzen 7 7800X3D、Windows 10、2026-12-04 に計測。比較対象のライブラリは一時フォルダにインストールしたもので、このパッケージには含まれていません。

**Node.js 24.16.0** (ネイティブのメソッドなし。hexowl は自前のコードを使い、256 バイト以上の入力には Buffer を使います):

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

**Bun 1.3.14** (ネイティブのメソッドあり。hexowl はそれに処理を任せます):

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

Bun での hex: hexowl とネイティブの差は 1 パーセント以内です (1 KiB でエンコード約 1350 MB/s、デコード約 3700 MB/s)。

数字が示すことを正直に書くと:

- Node.js でのデコードは、素の `Buffer` のほうがまだ hexowl より速いです。Buffer は何も検証しません。hexowl は Buffer の出力を再エンコードして入力と完全に一致することを確かめてから使うので、その確認に時間がかかります。
- 32 バイトの入力では、どのライブラリも呼び出しの固定コストが支配的で、Node.js では Buffer が勝ちます。
- 純粋な JavaScript のデコーダーは、入力を検証しない base64-js より少し遅いです (後述)。
- ネイティブのメソッドがある環境では、hexowl による測定可能なオーバーヘッドはありません。

## サイズ

`npm run size` は ESM エントリ (`src/index.js` と `src/pure.js`) を結合し、コメントとインデントを取り除いてから gzip レベル 9 で圧縮します。結果は **4.0 KiB** (4108 バイト。コメント除去後 15.8 KiB、コメント込みの生のサイズ 27.6 KiB) です。minifier は使っていないので、minify するバンドラーならさらに小さくなります。使わない関数は tree shaking で取り除かれます。

## 対応環境

| 実行環境 | hexowl が使うもの |
| --- | --- |
| Node.js 18, 20, 22, 24 | 純粋な JavaScript、大きな入力には Buffer |
| Bun 1.3 | ネイティブのメソッド |
| Deno 2.x (最近のリリース) | ネイティブのメソッド |
| メソッドを持つブラウザ (Chrome 140, Firefox 133, Safari 18.2) | ネイティブのメソッド |
| そのほかのブラウザ | 純粋な JavaScript |

hexowl に必要なのは ES2020 と型付き配列です。切り離されたバッファやサイズ変更可能なバッファも、実行環境が対応していれば正しく扱います。CI では Node.js 18 から 24 (Linux、24 では Windows と macOS も)、ネイティブのメソッドを持つ Bun でテストを実行し、Deno ではスモークテストを実行します。

JavaScriptCore についての注意: Bun 1.3.14 (おそらく Safari も) のネイティブな `setFromBase64` は、書き込み先がちょうどいっぱいになる場合に仕様から外れます。収まる最後のチャンクの後に不正な文字があると例外を投げ、書き込み先が空でも入力を検証し、末尾の空白を `read` に含めます。hexowl 自身の実装は仕様に従いますが、エンジンにネイティブのメソッドがある場合はそれを呼ぶので、その環境ではエンジンの挙動になります。これらのケースはテストに記録してあります。

## ほかのライブラリではいけない理由

以下の事実は、npm からインストールした base64-js 1.5.1 と js-base64 3.9.8 で確認しました。

- **`Buffer`**: Node.js にしかなく (バンドラーでは polyfill が必要)、寛容すぎます。`Buffer.from('Zm9v!!!!', 'base64')` は不正な文字を黙って捨て、2 種類のアルファベットをどちらも受け入れ、hex のデコードでは Latin-1 以外の文字をバイトに切り詰めます (`Buffer.from('\u0161\u0161', 'hex')` は `<aa>` になります)。hexowl が内部で Buffer を使うのは、結果が同じだと確かめたうえで高速化する場合だけです。
- **`atob` / `btoa`**: バイトではなくバイナリ文字列を扱うので、両方向で変換ループが必要です。base64url、hex、ストリーミングにも対応していません。
- **base64-js**: 入力の長さが 4 の倍数であることを要求します (`'Zg'` は例外になります) が、不正な文字は失敗させずに 0 のビットとしてデコードします (`'Zm9v!!!!'` は 6 バイトになります)。base64url の出力と hex はありません。
- **js-base64**: 不正な文字を黙って捨て (`'Zm9v!!!!'` は `foo` にデコードされます)、1 つの文字列の中で 2 種類のアルファベットを混在させても受け入れ、hex はありません。その代わり、hexowl にはない文字列ユーティリティが豊富です。
- **自作する**: 仕様には十数個の境界ケースがあります (空白の後のパディング、`stop-before-partial` の境界、エラー前の部分書き込み、余分なビットなど)。hexowl のテストはそれらを網羅しています。

hexowl の目的はひとつに絞られています。標準のメソッドとまったく同じに振る舞うこと。そうすれば、サポートするすべての環境がそのメソッドを備えた日に、hexowl を削除できます。

## よくある質問

**本当にネイティブと同じですか？** 仕様の文面に従っています。テストでは、実行中のエンジンのネイティブメソッド (CI では Bun) とメソッドごとに 40,000 件のランダムな入力で比較し、有効な入力については Buffer とも比較しています。開発中には V8 の実装 (`--js-base-64` 付きの Node.js 24。`fromBase64`、`fromHex`、`toBase64`、`toHex` を備えています) とも 800,000 件のランダムなケースで比較し、違いはありませんでした。見つかった違いは、上に書いた JavaScriptCore の逸脱だけです。

**エラーメッセージがネイティブと違うのはなぜですか？** エンジン同士でもメッセージの文言は異なります。仕様で決まっているのはエラーの型だけで、それは一致しています。

**純粋な実装を強制できますか？** 公開 API ではできません。ネイティブのメソッドがあればそれを選ぶのは意図的で、hexowl の有無でコードの挙動が変わらないようにするためです。

**ストリームをデコードするには？** `setFromBase64(target, pending, { lastChunkHandling: 'stop-before-partial' })` を呼び、`pending.slice(read)` を取っておき、最後に残った部分を `fromBase64` でデコードします。

**Bun、Deno、新しいブラウザでも `install()` は何か変えますか？** いいえ、それらの環境では `[]` を返します。

## Web サイト

[Web サイト](https://kwy404.github.io/hexowl/ja/)は `npm run site` で `site/` から生成され、本物のライブラリが埋め込まれています。[Monsoon](https://github.com/kwy404/monsoon) (CSS)、[Voodoo.js](https://github.com/kwy404/Voodoo.js) (インタラクティブなアイランド)、[glyphfox](https://github.com/kwy404/glyphfox) (アイコン) で作られており、英語、ポルトガル語、スペイン語、日本語で読めます。

## 開発

```sh
npm test            # builds dist/ and runs all tests (node:test)
npm run coverage    # 100% lines and functions in src/
npm run bench
npm run size
npm run site
```

[CONTRIBUTING.md](../CONTRIBUTING.md) と [SECURITY.md](../SECURITY.md) もご覧ください。

## ライセンス

[MIT](../LICENSE)。作者は Alexandre Kohler ([GitHub](https://github.com/kwy404)) です。
