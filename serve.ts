// Saltwind Corsairs — local dev server.
// Serves game/ at http://localhost:8080 with no build step, exactly as
// a plain static host would, so the game can be played and
// screenshotted in a desktop browser before it is handed in.
// Usage: node serve.ts   (or PORT=8123 node serve.ts)

import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(join(here, 'game'));
const port = Number(process.env.PORT ?? 8080);

function mimeFor(file) {
  switch (extname(file)) {
    case '.html': return 'text/html; charset=utf-8';
    case '.js': return 'text/javascript; charset=utf-8';
    case '.mjs': return 'text/javascript; charset=utf-8';
    case '.css': return 'text/css; charset=utf-8';
    case '.json': return 'application/json; charset=utf-8';
    case '.png': return 'image/png';
    case '.jpg': case '.jpeg': return 'image/jpeg';
    default: return 'application/octet-stream';
  }
}

// Map a request URL to a file under game/, refusing anything that
// would climb out of it.
function fileFor(urlPath) {
  const clean = decodeURIComponent(urlPath ?? '/');
  const rel = clean === '/' ? 'index.html' : clean.replace(/^\//, '');
  const file = resolve(join(root, rel));
  if (!file.startsWith(root + '/') && file !== root) return null;
  return file;
}

const server = createServer((req, res) => {
  const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
  const file = fileFor(pathname);
  if (!file || !existsSync(file)) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(`not found: ${pathname}`);
    return;
  }
  res.writeHead(200, { 'content-type': mimeFor(file) });
  res.end(readFileSync(file));
});

server.listen(port, () => {
  console.log(`Saltwind Corsairs at http://localhost:${port} — try ?shot=title|battle|port|victory&seed=1`);
});
