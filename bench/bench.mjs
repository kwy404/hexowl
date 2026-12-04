// Throughput benchmark. Plain script: warmup, then several timed runs per
// case, reporting the median in MB/s of raw bytes processed.
//
// Competitors are optional and never installed into this project. Point
// HEXOWL_BENCH_DEPS at a folder whose node_modules has base64-js and
// js-base64, for example:
//   mkdir ../scratch && cd ../scratch && npm i base64-js js-base64
//   HEXOWL_BENCH_DEPS=../scratch node bench/bench.mjs
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import * as hexowl from '../src/index.js';
import * as pure from '../src/pure.js';

const g = /** @type {any} */ (globalThis);
const U8 = /** @type {any} */ (Uint8Array);
const runtime = g.Bun ? `Bun ${g.Bun.version}` : g.Deno ? `Deno ${g.Deno.version.deno}` : `Node.js ${process.version}`;

/** @type {Record<string, { enc64?: Function, dec64?: Function, encHex?: Function, decHex?: Function }>} */
const libs = {
  hexowl: { enc64: hexowl.toBase64, dec64: hexowl.fromBase64, encHex: hexowl.toHex, decHex: hexowl.fromHex },
  'hexowl (pure JS)': { enc64: pure.toBase64Pure, dec64: pure.fromBase64Pure, encHex: pure.toHexPure, decHex: pure.fromHexPure },
};
if (typeof U8.fromBase64 === 'function' && typeof U8.prototype.toHex === 'function') {
  libs.native = {
    enc64: (b) => b.toBase64(),
    dec64: (s) => U8.fromBase64(s),
    encHex: (b) => b.toHex(),
    decHex: (s) => U8.fromHex(s),
  };
}
if (typeof g.Buffer === 'function') {
  const B = g.Buffer;
  libs['Buffer'] = {
    enc64: (b) => B.from(b.buffer, b.byteOffset, b.length).toString('base64'),
    dec64: (s) => B.from(s, 'base64'),
    encHex: (b) => B.from(b.buffer, b.byteOffset, b.length).toString('hex'),
    decHex: (s) => B.from(s, 'hex'),
  };
}
const depsDir = process.env.HEXOWL_BENCH_DEPS;
if (depsDir) {
  const require = createRequire(resolve(depsDir, 'package.json'));
  const ver = (n) => require(n + '/package.json').version;
  const b64js = require('base64-js');
  libs[`base64-js ${ver('base64-js')}`] = { enc64: b64js.fromByteArray, dec64: b64js.toByteArray };
  const { Base64 } = require('js-base64');
  libs[`js-base64 ${ver('js-base64')}`] = { enc64: (b) => Base64.fromUint8Array(b), dec64: (s) => Base64.toUint8Array(s) };
}

const SIZES = [
  ['32 B', 32],
  ['1 KiB', 1024],
  ['1 MiB', 1 << 20],
];
const RUNS = Number(process.env.HEXOWL_BENCH_RUNS || 5);
const RUN_MS = Number(process.env.HEXOWL_BENCH_MS || 150);

function data(n) {
  const b = new Uint8Array(n);
  let x = 0x1234567;
  for (let i = 0; i < n; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    b[i] = x & 255;
  }
  return b;
}

let sink = 0;
/** Median MB/s over RUNS runs of about RUN_MS each. */
function measure(fn, input, bytes) {
  let iters = 1;
  // Warmup and calibration.
  for (;;) {
    const t = performance.now();
    for (let i = 0; i < iters; i++) sink ^= fn(input).length;
    if (performance.now() - t > RUN_MS / 4) break;
    iters *= 2;
  }
  const rates = [];
  for (let r = 0; r < RUNS; r++) {
    const t = performance.now();
    let n = 0;
    while (performance.now() - t < RUN_MS) {
      for (let i = 0; i < iters; i++) sink ^= fn(input).length;
      n += iters;
    }
    rates.push((n * bytes) / ((performance.now() - t) / 1000) / 1e6);
  }
  rates.sort((a, b) => a - b);
  return rates[rates.length >> 1];
}

console.log(`hexowl benchmark on ${runtime}, median of ${RUNS} runs, MB/s of raw bytes (higher is better)\n`);
for (const [op, label, prep] of [
  ['enc64', 'base64 encode', (b) => b],
  ['dec64', 'base64 decode', (b) => hexowl.toBase64(b)],
  ['encHex', 'hex encode', (b) => b],
  ['decHex', 'hex decode', (b) => hexowl.toHex(b)],
]) {
  const names = Object.keys(libs).filter((n) => libs[n][op]);
  console.log(`| ${label} | ${SIZES.map((s) => s[0]).join(' | ')} |`);
  console.log(`| --- | ${SIZES.map(() => '---:').join(' | ')} |`);
  for (const name of names) {
    const cells = SIZES.map(([, n]) => measure(libs[name][op], prep(data(n)), n).toFixed(0));
    console.log(`| ${name} | ${cells.join(' | ')} |`);
  }
  console.log('');
}
if (sink === 0.5) console.log(sink);
