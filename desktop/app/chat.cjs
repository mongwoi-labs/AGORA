const { BrowserWindow, ipcMain, session } = require('electron');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const page = 'agora://chat/api-chat/index.html';
const files = new Map([
  [page, ['api-chat/index.html', 'text/html; charset=utf-8']],
  ['agora://chat/api-chat/chat.css', ['api-chat/chat.css', 'text/css']],
  ['agora://chat/api-chat/chat.js', ['api-chat/chat.js', 'text/javascript']],
  ['agora://chat/brand/symbol.svg', ['brand/symbol.svg', 'image/svg+xml']],
]);
// Only the packaged chat document has this IPC capability. No browser session or project data is sent.
module.exports = (secure) => {
  let chat, pending, isolated;
  const trusted = (e) =>
    chat &&
    !chat.isDestroyed() &&
    e.sender === chat.webContents &&
    e.senderFrame === e.sender.mainFrame &&
    e.senderFrame?.url === page;
  function stop() {
    pending?.abort();
    pending = null;
  }
  ipcMain.on('chat-stop', (e) => {
    if (trusted(e)) stop();
  });
  ipcMain.on('chat-close', (e) => {
    if (trusted(e)) chat.close();
  });
  ipcMain.handle('chat-post', async (e, request) => {
    if (!trusted(e) || pending || !request) return { status: 0 };
    const { url, body, claude, token } = request;
    if (
      typeof url !== 'string' ||
      url.length > 1100 ||
      !/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?\/[^\s?#\\]+$/i.test(url) ||
      typeof body !== 'string' ||
      Buffer.byteLength(body) > 400000 ||
      typeof token !== 'string' ||
      !/^[!-~]{1,4096}$/.test(token) ||
      typeof claude !== 'boolean'
    )
      return { status: 0 };
    const controller = new AbortController();
    pending = controller;
    const timeout = setTimeout(() => controller.abort(), 90000);
    try {
      const endpoint = new URL(url);
      if (
        endpoint.protocol !== 'https:' ||
        endpoint.username ||
        endpoint.password ||
        endpoint.href !== url
      )
        return { status: 0 };
      const auth = claude
        ? { 'x-api-key': token, 'anthropic-version': '2023-06-01' }
        : { Authorization: 'Bearer ' + token };
      const res = await fetch(endpoint, {
        method: 'POST',
        body,
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...auth },
        redirect: 'error',
        credentials: 'omit',
        cache: 'no-store',
      });
      if (!res.ok) {
        await res.body?.cancel();
        return { status: res.status };
      }
      let size = 0;
      const chunks = [];
      for await (const chunk of res.body) {
        if ((size += chunk.byteLength) > 1048576) {
          controller.abort();
          return { status: 413 };
        }
        chunks.push(chunk);
      }
      return { status: res.status, text: Buffer.concat(chunks).toString('utf8') };
    } catch {
      return { status: 0 };
    } finally {
      clearTimeout(timeout);
      if (pending === controller) pending = null;
    }
  });
  return (parent) => {
    if (chat && !chat.isDestroyed()) {
      chat.show();
      chat.focus();
      return;
    }
    if (!isolated) {
      isolated = session.fromPartition('agora-api-chat', { cache: false });
      isolated.protocol.handle('agora', async (req) => {
        const item = files.get(req.url);
        if (!item || req.method !== 'GET') return new Response(null, { status: 404 });
        return new Response(await readFile(join(__dirname, 'web', item[0])), {
          headers: {
            'Content-Type': item[1],
            'Cache-Control': 'no-store',
            'Content-Security-Policy': "connect-src 'none'; frame-ancestors 'none'",
          },
        });
      });
      isolated.setPermissionCheckHandler((_wc, p) => p === 'clipboard-sanitized-write');
      isolated.setPermissionRequestHandler((_wc, p, answer) =>
        answer(p === 'clipboard-sanitized-write'),
      );
      isolated.on('will-download', (e) => e.preventDefault());
    }
    chat = new BrowserWindow({
      parent,
      width: 980,
      height: 800,
      minWidth: 360,
      minHeight: 450,
      backgroundColor: '#0b0e0d',
      autoHideMenuBar: true,
      webPreferences: {
        ...secure,
        session: isolated,
        preload: join(__dirname, 'chat-preload.cjs'),
      },
    });
    chat.removeMenu();
    chat.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    chat.webContents.on('will-navigate', (e) => e.preventDefault());
    chat.webContents.on('will-redirect', (e) => e.preventDefault());
    chat.on('closed', () => {
      stop();
      chat = null;
    });
    void chat.loadURL(page);
  };
};
