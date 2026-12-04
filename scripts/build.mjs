// Builds dist/index.cjs (CommonJS) and dist/index.d.cts from src.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundle } from './bundle.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const { code, publicNames } = bundle();
const cjs =
  "'use strict';\n\n" +
  code +
  '\n' +
  publicNames.map((n) => `exports.${n} = ${n};`).join('\n') +
  '\n';
mkdirSync(root + 'dist', { recursive: true });
writeFileSync(root + 'dist/index.cjs', cjs);
writeFileSync(root + 'dist/index.d.cts', readFileSync(root + 'index.d.ts', 'utf8'));
console.log('built dist/index.cjs (' + publicNames.join(', ') + ')');
