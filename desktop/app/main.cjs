const { app, BrowserWindow, WebContentsView, ipcMain, session, shell } = require('electron');
const workspace = require('./workspace.cjs');
const { join } = require('node:path');
const { randomUUID } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const sources = {
  muse: [
    'Meta Muse',
    'https://muse.ai/',
    [
      'muse.ai',
      'meta.com',
      'facebook.com',
      'instagram.com',
      'accounts.google.com',
      'appleid.apple.com',
      'account.apple.com',
    ],
  ],
  manus: [
    'Manus',
    'https://manus.im/',
    ['manus.im', 'accounts.google.com', 'appleid.apple.com', 'account.apple.com'],
  ],
  claude: [
    'Claude',
    'https://claude.ai/',
    ['claude.ai', 'anthropic.com', 'accounts.google.com', 'appleid.apple.com', 'account.apple.com'],
  ],
  gpt: [
    'ChatGPT',
    'https://chatgpt.com/',
    [
      'chatgpt.com',
      'openai.com',
      'accounts.google.com',
      'appleid.apple.com',
      'account.apple.com',
      'login.microsoftonline.com',
    ],
  ],
  gemini: [
    'Gemini',
    'https://gemini.google.com/',
    ['gemini.google.com', 'accounts.google.com', 'myaccount.google.com'],
  ],
};
const file = pathToFileURL(join(__dirname, 'shell.html')).href;
const secure = {
  sandbox: true,
  contextIsolation: true,
  nodeIntegration: false,
  webSecurity: true,
  webviewTag: false,
  allowRunningInsecureContent: false,
  devTools: false,
};
let win,
  home = workspace.base,
  focus = null;
const panes = [];
let mode = 'grid',
  ratio = 55;
app.enableSandbox();
app.setName('AGORA');
function layout() {
  if (!win || win.isDestroyed() || win.webContents.isDestroyed()) return;
  const [w, h] = win.getContentSize();
  const visible = panes.filter((p) => !focus || focus === p.id);
  const count = visible.length;
  const columns = mode === 'columns' && w >= count * 346;
  const lead = mode === 'lead' && count > 1;
  const cols = columns ? count : count > 1 ? 2 : 1;
  const rows = Math.ceil(count / cols) || 1;
  const W = w - 12,
    H = h - 66;
  const cut = Math.round((W * ratio) / 100);
  const state = panes.map((p) => {
    const index = visible.indexOf(p);
    const major = lead && index === 0;
    const wide = !lead && !columns && count === 3 && index === 2;
    const width = lead ? (major ? cut : W - cut) : wide ? W : Math.floor(W / cols);
    const height = lead ? (major ? H : Math.floor(H / (count - 1))) : Math.floor(H / rows);
    const x = 6 + (lead ? (major ? 0 : cut) : (index % cols) * width);
    const y = 60 + (lead ? (major ? 0 : index - 1) : Math.floor(index / cols)) * height;
    p.view.setVisible(index >= 0);
    if (index >= 0)
      p.view.setBounds({
        x: x + 4,
        y: y + 40,
        width: width - 8,
        height: height - 44,
      });
    return {
      id: p.id,
      title: p.title,
      kind: p.kind,
      domain: p.domain,
      message: p.message,
      shown: index >= 0,
      x,
      y,
      width,
    };
  });
  win.webContents.send('state', {
    panes: state,
    focus,
    mode,
    ratio,
    narrow: !columns && mode === 'columns',
  });
}
function open(kind) {
  if (!Object.hasOwn(sources, kind) && kind !== 'board') return;
  const local = kind === 'board';
  if (local && panes.some((p) => p.kind === 'board')) {
    focus = panes.find((p) => p.kind === 'board').id;
    layout();
    return;
  }
  if (panes.length >= 4) return;
  const id = randomUUID();
  const [name, url, domains] = local ? ['Workspace', home, []] : sources[kind];
  const partition = local ? 'persist:agora-local' : 'agora-' + id;
  const ses = session.fromPartition(partition);
  if (!local) {
    ses.setPermissionRequestHandler((_c, _p, answer) => answer(false));
    ses.setPermissionCheckHandler(() => false);
    ses.on('will-download', (e) => e.preventDefault());
  }
  const view = new WebContentsView({
    webPreferences: { ...secure, partition },
  });
  const wc = view.webContents;
  const p = {
    id,
    view,
    kind,
    title: name,
    domain: local ? 'Local' : new URL(url).hostname,
    message: '',
  };
  function safe(target) {
    try {
      const u = new URL(target);
      if (local) return u.href.split('#')[0] === home;
      return (
        u.protocol === 'https:' &&
        !u.port &&
        !u.username &&
        !u.password &&
        domains.some((d) => u.hostname === d || u.hostname.endsWith('.' + d))
      );
    } catch {
      return false;
    }
  }
  function blocked() {
    p.message = 'Navigation blocked · use browser ↗';
    layout();
  }
  for (const ev of ['will-navigate', 'will-redirect'])
    wc.on(ev, (e, target) => {
      if (!safe(target)) {
        e.preventDefault();
        blocked();
      }
    });
  wc.setWindowOpenHandler(({ url }) => {
    if (local) {
      const known = Object.keys(sources).find((k) => sources[k][1] === url);
      if (known && panes.length < 4) open(known);
      else void workspace.external(win, url);
    } else if (safe(url)) void wc.loadURL(url).catch(blocked);
    else blocked();
    return { action: 'deny' };
  });
  wc.on('did-navigate', (_, target) => {
    p.domain = local ? 'Local' : new URL(target).hostname;
    p.message = '';
    layout();
  });
  wc.on('did-fail-load', (_, code, _desc, _u, main) => {
    if (main && code !== -3) {
      p.message = 'Load failed · retry';
      layout();
    }
  });
  wc.on('render-process-gone', () => {
    p.message = 'Renderer stopped · retry';
    layout();
  });
  win.contentView.addChildView(view);
  panes.push(p);
  focus = null;
  layout();
  void wc.loadURL(url).catch(() => {
    p.message = 'Unavailable · retry';
    layout();
  });
}
function remove(p) {
  win.contentView.removeChildView(p.view);
  panes.splice(panes.indexOf(p), 1);
  p.view.webContents.close();
  focus = null;
  layout();
}
ipcMain.handle('command', (e, action, id) => {
  if (!win || e.sender !== win.webContents || e.senderFrame?.url !== file) return;
  if (action === 'init') {
    if (!panes.length) open('board');
    layout();
    return;
  }
  if (action === 'open') {
    open(id);
    return;
  }
  if (action === 'grid') {
    focus = null;
    layout();
    return;
  }
  if (action === 'layout' && ['grid', 'columns', 'lead'].includes(id)) {
    mode = id;
    focus = null;
    layout();
    return;
  }
  if (action === 'ratio' && Number.isInteger(id)) {
    ratio = Math.min(62, Math.max(38, id));
    layout();
    return;
  }
  const p = panes.find((p) => p.id === id);
  if (!p) return;
  if (action === 'lead') {
    panes.splice(panes.indexOf(p), 1);
    panes.unshift(p);
    mode = 'lead';
    focus = null;
    layout();
    return;
  }
  if (action === 'close') remove(p);
  if (action === 'focus') {
    focus = focus === id ? null : id;
    layout();
  }
  if (action === 'reload') {
    p.message = '';
    layout();
    p.view.webContents.reload();
  }
  if (action === 'external' && p.kind !== 'board') void shell.openExternal(sources[p.kind][1]);
});
app.setAppUserModelId('me.mongwoilabs.agora');
if (process.platform !== 'linux' && !app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    workspace.configure();
    win = new BrowserWindow({
      width: 1510,
      height: 990,
      minWidth: 900,
      minHeight: 640,
      title: 'AGORA',
      backgroundColor: '#090b14',
      autoHideMenuBar: true,
      webPreferences: { ...secure, preload: join(__dirname, 'preload.cjs') },
    });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (e) => e.preventDefault());
    win.on('resize', layout);
    win.on('close', () => {
      for (const p of [...panes]) remove(p);
    });
    win.on('closed', () => app.quit());
    void win.loadURL(file);
  });
}
