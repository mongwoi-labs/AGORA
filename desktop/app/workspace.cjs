const { protocol, session, shell, dialog } = require('electron');
const { readFile } = require('node:fs/promises');
const { readFileSync, readdirSync } = require('node:fs');
const { join, extname } = require('node:path');
const base = 'agora://workspace/AGORA/';
const root = join(__dirname, 'web');
const partition = 'persist:agora-local';
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};
const chromeURL = 'agora://shell/index.html';
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'agora',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);
function configure() {
  // Serve just the local shell assets. Never depend on file URL spelling or Windows paths.
  session.defaultSession.protocol.handle('agora', async (req) => {
    if (req.method !== 'GET') return new Response(null, { status: 403 });
    const page = req.url === chromeURL;
    const css = req.url === 'agora://shell/shell.css';
    const mark = req.url === 'agora://shell/symbol.svg';
    if (!page && !css && !mark && req.url !== 'agora://shell/shell.js')
      return new Response(null, { status: 404 });
    try {
      return new Response(
        await readFile(
          mark
            ? join(root, 'brand/symbol.svg')
            : join(__dirname, page ? 'shell.html' : css ? 'shell.css' : 'shell.js'),
        ),
        {
          headers: {
            'Content-Type': mark
              ? mime['.svg']
              : page
                ? mime['.html']
                : css
                  ? mime['.css']
                  : mime['.js'],
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': 'no-store',
          },
        },
      );
    } catch {
      return new Response(null, { status: 404 });
    }
  });
  const allowed = new Set([
    ...JSON.parse(readFileSync(join(root, 'precache.json'), 'utf8')).map((x) => x.slice(2)),
    ...readdirSync(join(root, 'assets'))
      .filter((x) => x.endsWith('.wasm'))
      .map((x) => 'assets/' + x),
  ]);

  const local = session.fromPartition(partition);
  local.protocol.handle('agora', async (req) => {
    try {
      const target = new URL(req.url);
      if (req.method !== 'GET' || !target.href.startsWith(base))
        return new Response(null, { status: 403 });
      const asset = target.pathname.slice('/AGORA/'.length) || 'index.html';
      if (!allowed.has(asset) || !mime[extname(asset)]) return new Response(null, { status: 404 });
      return new Response(await readFile(join(root, asset)), {
        headers: {
          'Content-Type': mime[extname(asset)],
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
          'Cache-Control': 'no-store',
        },
      });
    } catch {
      return new Response(null, { status: 404 });
    }
  });
  local.setPermissionCheckHandler((_c, p) => p === 'clipboard-sanitized-write');
  local.setPermissionRequestHandler((_c, p, cb) => cb(p === 'clipboard-sanitized-write'));
  local.on('will-download', (event, item, contents) => {
    const name = item.getFilename();
    if (
      !contents ||
      !contents.getURL().startsWith(base) ||
      !item.getURL().startsWith('blob:agora://workspace/') ||
      !/\.(json|txt|md)$/i.test(name)
    )
      event.preventDefault();
  });
}
async function external(win, url) {
  try {
    const parsed = new URL(url);
    if (
      parsed.protocol !== 'https:' ||
      parsed.username ||
      parsed.password ||
      parsed.port ||
      parsed.href.length > 2048
    )
      return;
    const choice = await dialog.showMessageBox(win, {
      type: 'question',
      buttons: ['Cancel', 'Open website'],
      cancelId: 0,
      defaultId: 0,
      title: 'AGORA',
      message: 'Open ' + parsed.hostname + ' in your default browser?',
      detail: parsed.href,
    });
    if (choice.response === 1) await shell.openExternal(parsed.href);
  } catch {
    if (!win.isDestroyed())
      dialog.showErrorBox('AGORA', 'The browser could not open this address.');
  }
}
module.exports = { base, chromeURL, configure, external };
