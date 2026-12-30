// Serve only files listed in the compiled release. No install, uploads or directory browsing.
import { createServer } from 'node:http';
import { readFileSync, readdirSync, createReadStream } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, extname } from 'node:path';
import { spawn } from 'node:child_process';
const root = fileURLToPath(new URL('../', import.meta.url));
const host = '127.0.0.1';
const port = 47826;
const address = host + ':' + port;
const url = 'http://' + address + '/AGORA/';
const allowed = new Set([
  'sw.js',
  'precache.json',
  'THIRD-PARTY.txt',
  ...JSON.parse(readFileSync(join(root, 'precache.json'), 'utf8')).map((name) =>
    name.replace(/^\.\//, ''),
  ),
  ...readdirSync(join(root, 'assets'))
    .filter((name) => name.endsWith('.wasm'))
    .map((name) => 'assets/' + name),
]);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  const file = path === '/AGORA/' ? 'index.html' : path.slice(7);
  if (
    !['HEAD', 'GET'].includes(req.method) ||
    req.headers.host !== address ||
    !path.startsWith('/AGORA/') ||
    !allowed.has(file) ||
    file.includes('..') ||
    !/^[-a-zA-Z0-9_./]+$/.test(file)
  ) {
    res.writeHead(404);
    res.end();
    return;
  }
  const stream = createReadStream(join(root, file));
  stream.on('error', () => {
    res.statusCode = 404;
    res.end();
  });
  stream.on('open', () => {
    res.writeHead(200, {
      'Content-Type': types[extname(file)] ?? 'text/plain',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') {
      stream.destroy();
      res.end();
    } else stream.pipe(res);
  });
});
server.on('error', () => {
  console.error('AGORA could not start. Close any other AGORA Web preview and try again.');
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log('AGORA Web is ready at ' + url + '\nKeep this window open. Press Ctrl+C to stop.');
  if (process.argv.includes('--open')) {
    const [command, args] =
      process.platform === 'win32'
        ? ['explorer.exe', [url]]
        : process.platform === 'darwin'
          ? ['open', [url]]
          : ['xdg-open', [url]];
    spawn(command, args, { stdio: 'ignore' }).on('error', () =>
      console.log('Open the address above in your browser.'),
    );
  }
});
