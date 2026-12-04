// Tiny single purpose bundler: joins src/pure.js and src/index.js into one
// script body. It relies on the simple export style used in src (top level
// `export function` and `export const`, one import block from './pure.js').
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

/**
 * @returns {{ code: string, publicNames: string[], allNames: string[] }}
 */
export function bundle() {
  const pure = readFileSync(root + 'src/pure.js', 'utf8');
  const index = readFileSync(root + 'src/index.js', 'utf8');
  const names = (src) => [...src.matchAll(/^export (?:function|const) (\w+)/gm)].map((m) => m[1]);
  const publicNames = names(index);
  const allNames = [...new Set([...names(pure), ...publicNames, 'getBuffer', 'getByteOffset'])];
  const strip = (src) => src.replace(/^export \{[^}]*\};?\n/gm, '').replace(/^export (function|const) /gm, '$1 ');
  const indexBody = index.replace(/^import \{[^}]*\} from '\.\/pure\.js';\n/m, '');
  if (indexBody === index) throw new Error('bundle: import block not found in src/index.js');
  const code = strip(pure) + '\n' + strip(indexBody);
  if (/^\s*(import|export)\b/m.test(code)) throw new Error('bundle: unexpected import or export left');
  return { code, publicNames, allNames };
}

/** Removes comments and surrounding whitespace, respecting string literals. */
export function strip(code) {
  let out = '';
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (code[j] !== c) j += code.charCodeAt(j) === 92 ? 2 : 1;
      out += code.slice(i, j + 1);
      i = j;
    } else if (c === '/' && code[i + 1] === '*') {
      i = code.indexOf('*/', i + 2) + 1;
    } else if (c === '/' && code[i + 1] === '/') {
      while (i < code.length && code[i] !== '\n') i++;
      out += '\n';
    } else {
      out += c;
    }
  }
  return out
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
}
