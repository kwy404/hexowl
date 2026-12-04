// Tiny static file server for docs/ (no dependencies).
//   node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../docs/', import.meta.url));
const base = root.endsWith(sep) ? root : root + sep;
const port = Number(process.argv[2] || process.env.PORT || 8080);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
};

createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  // Serve the site under /hexowl/ too, like GitHub Pages does.
  let path = decodeURIComponent(url.pathname).replace(/^\/hexowl(?=\/|$)/, '');
  let file = normalize(join(root, path));
  if (!(file + sep).startsWith(base)) {
    res.writeHead(403).end();
    return;
  }
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch {
    const body = await readFile(join(root, '404.html')).catch(() => 'Not found');
    res.writeHead(404, { 'content-type': types['.html'] }).end(body);
  }
}).listen(port, () => console.log(`serving docs/ on http://localhost:${port}/`));
