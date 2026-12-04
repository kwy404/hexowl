// Renders the glyphfox icons used by the site into site/icons.json, so the
// page inlines them and makes no icon request at runtime. glyphfox is not a
// dependency of hexowl: install it anywhere and point GLYPHFOX_DIR at the
// folder that contains its node_modules, for example
//   npm i --prefix ../site-deps glyphfox@1.3.1
//   GLYPHFOX_DIR=../site-deps node scripts/fetch-icons.mjs
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = resolve(process.env.GLYPHFOX_DIR || root);
const require = createRequire(resolve(dir, 'package.json'));
const pkg = require('glyphfox/package.json');
const glyphfox = require('glyphfox');

export const ICONS = [
  'copy', 'check', 'brand-github', 'package', 'sun', 'moon', 'globe', 'zap', 'shield', 'feather', 'layers',
  'code', 'book-open', 'arrow-right', 'cpu', 'terminal', 'gauge', 'chart-bar', 'circle-check', 'circle-alert',
  'sparkles', 'swap-horizontal', 'chevron-down', 'external-link', 'heart', 'lock', 'search', 'git-branch',
];
const out = { glyphfox: pkg.version, icons: {} };
for (const name of ICONS) {
  out.icons[name] = glyphfox.toSvg(name, { size: 20 });
}
writeFileSync(root + 'site/icons.json', JSON.stringify(out, null, 1) + '\n');
console.log(`wrote ${ICONS.length} glyphfox ${pkg.version} icons to site/icons.json`);
