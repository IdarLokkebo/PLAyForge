// Small local web server: npm start, or PORT=9000 npm start
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {dirname, extname, join, normalize, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.json': 'application/json'};

export const serve = port => new Promise((ok, no) => {
  const s = createServer(async (q, r) => {
    try {
      const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = normalize(join(root, p === '/' ? 'index.html' : p));
      if (!f.startsWith(root + sep)) throw 0;
      const data = await readFile(f);
      r.writeHead(200, {'content-type': types[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache'}).end(data);
    } catch { r.writeHead(404).end('Not found'); }
  });
  s.on('error', no).listen(port, '127.0.0.1', () => ok(s));
});

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const s = await serve(+process.env.PORT || 8080);
  console.log(`Open http://localhost:${s.address().port}  (Ctrl+C stops it)`);
}
