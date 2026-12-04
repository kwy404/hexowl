// Reports the size of the ESM entry (src/index.js plus src/pure.js joined):
// raw, with comments and indentation stripped (a light, safe minification
// that needs no bundler), and that stripped code gzipped at level 9.
// The stripped code is also loaded and run, to prove it is still valid.
import { gzipSync } from 'node:zlib';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { bundle, strip } from './bundle.mjs';

const { code, publicNames } = bundle();
const esm = code + '\nexport { ' + publicNames.join(', ') + ' };\n';
const min = strip(esm);
const dir = mkdtempSync(join(tmpdir(), 'hexowl-size-'));
writeFileSync(join(dir, 'min.mjs'), min);
const m = await import(pathToFileURL(join(dir, 'min.mjs')).href);
if (m.toHex(m.fromBase64('3q2+7w==')) !== 'deadbeef') throw new Error('stripped build is broken');

const kb = (n) => (n / 1024).toFixed(2) + ' KiB';
console.log('raw        ' + kb(Buffer.byteLength(esm)));
console.log('stripped   ' + kb(Buffer.byteLength(min)));
console.log('gzip -9    ' + kb(gzipSync(min, { level: 9 }).length) + ' (' + gzipSync(min, { level: 9 }).length + ' bytes)');
