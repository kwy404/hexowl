// Renders docs/og.svg to docs/og.png (1200 x 630) with a Chromium based
// browser that is already installed, because many social platforms ignore
// SVG previews. Nothing is downloaded. Set BROWSER to the executable if it
// is not in a usual place. Run after scripts/build-brand.mjs.
import { existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const candidates = [
  process.env.BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);
const browser = candidates.find((p) => existsSync(p));
if (!browser) {
  console.error('og-png: no Chromium based browser found, set BROWSER=/path/to/chrome');
  process.exit(1);
}
const out = root + 'docs/og.png';
execFileSync(browser, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--window-size=1200,630',
  `--screenshot=${out}`,
  pathToFileURL(root + 'docs/og.svg').href,
], { stdio: 'ignore' });
console.log(`og-png: wrote docs/og.png (${statSync(out).size} bytes) with ${browser}`);
