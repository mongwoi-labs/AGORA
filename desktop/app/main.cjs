const { app, BrowserWindow, WebContentsView, ipcMain, session, shell } = require('electron');
const workspace = require('./workspace.cjs');
const { join } = require('node:path');
const { randomUUID } = require('node:crypto');
const startup = require('./startup.cjs');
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
const limit = 12;
let cursor = 0;
function full() {
  return panes.filter((p) => p.kind !== 'board').length >= limit;
}
// Limit embedded navigation to the registered site and its account providers.
for (const { id, name, officialUrl } of require('./services.json')) {
  if (Object.values(sources).some((s) => s[1] === officialUrl)) continue;
  const host = new URL(officialUrl).hostname;
  const related = Object.values(sources).find((s) => new URL(s[1]).hostname === host);
  const accounts = {
    'grok.com': ['accounts.x.ai', 'x.com'],
    'copilot.microsoft.com': ['login.live.com', 'login.microsoftonline.com'],
    'www.meta.ai': ['www.facebook.com', 'accountscenter.meta.com', 'www.instagram.com'],
  };
  sources[id] = [
    name,
    officialUrl,
    related?.[2] ?? [
      host,
      ...(accounts[host] ?? []),
      'accounts.google.com',
      'appleid.apple.com',
      'account.apple.com',
    ],
  ];
}
const choices = Object.entries(sources)
  .map(([id, [name]]) => ({ id, name }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));
const file = workspace.chromeURL;
const secure = {
  sandbox: true,
  contextIsolation: true,
  nodeIntegration: false,
  webSecurity: true,
  webviewTag: false,
  allowRunningInsecureContent: false,
  devTools: false,
};
let shellLoaded = false;
let theme = 'dark';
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
  const capacity = mode === 'lead' ? 4 : w >= 1500 && h >= 960 ? 9 : w >= 1120 ? 6 : 4;
  cursor = Math.min(cursor, Math.max(0, panes.length - 1));
  const first = Math.floor(cursor / capacity) * capacity;
  const visible = focus
    ? panes.filter((p) => p.id === focus)
    : panes.slice(first, first + capacity);
  const count = visible.length;
  const columns = mode === 'columns' && w >= count * 346;
  const lead = mode === 'lead' && count > 1;
  const cols = columns ? count : count > 4 ? 3 : count > 1 ? 2 : 1;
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
  if (!shellLoaded) return;
  win.webContents.send('state', {
    theme,
    panes: state,
    limit,
    choices,
    first,
    capacity,
    focus,
    mode,
    ratio,
    narrow: !columns && mode === 'columns',
  });
}
function open(kind, binding = null) {
  if (!Object.hasOwn(sources, kind) && kind !== 'board') return;
  const local = kind === 'board';
  if (local && panes.some((p) => p.kind === 'board')) {
    cursor = panes.findIndex((p) => p.kind === 'board');
    focus = panes[cursor].id;
    layout();
    return;
  }
  if (!local && full()) return;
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
    webPreferences: {
      ...secure,
      partition,
      ...(local ? { preload: join(__dirname, 'panel.cjs') } : {}),
    },
  });
  const wc = view.webContents;
  view.setBackgroundColor('#0b0e0d');
  if (local) wc.on('preload-error', () => void startup.recover('dashboard-preload'));
  const p = {
    id,
    view,
    kind,
    binding,
    title: binding?.label ? name + ' · ' + binding.label : name,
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
      if (known && !full()) open(known);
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
      if (local) void startup.recover('dashboard-load');
      p.message = 'Load failed · retry';
      layout();
    }
  });
  wc.on('render-process-gone', () => {
    if (local && panes.includes(p)) void startup.recover('dashboard-renderer');
    p.message = 'Renderer stopped · retry';
    layout();
  });
  win.contentView.addChildView(view);
  panes.push(p);
  cursor = panes.length - 1;
  focus = null;
  layout();
  void wc.loadURL(url).catch(() => {
    if (local && panes.includes(p)) void startup.recover('dashboard-unavailable');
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
// Reopen an agent's panel instead of allocating a fresh login for each task.
// The workspace supplies no arbitrary destination, credential or remote page script.
const openChat = require('./chat.cjs')(secure);
ipcMain.on('open-chat', (event) => {
  const board = panes.find((p) => p.kind === 'board');
  if (
    board &&
    event.sender === board.view.webContents &&
    event.senderFrame === event.sender.mainFrame &&
    event.senderFrame?.url.split('#')[0] === home
  )
    openChat(win);
});
ipcMain.handle('agent-panel', (event, url, slot, label) => {
  const local = panes.find((p) => p.kind === 'board');
  if (
    !local ||
    event.sender !== local.view.webContents ||
    event.senderFrame !== event.sender.mainFrame ||
    event.senderFrame?.url.split('#')[0] !== home ||
    typeof slot !== 'string' ||
    !/^slot_[a-z0-9]+_[a-f0-9]{16}$/.test(slot) ||
    typeof label !== 'string' ||
    label.length > 32 ||
    /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(label)
  )
    return 'blocked';
  const kind = Object.keys(sources).find((k) => sources[k][1] === url);
  if (!kind) return 'blocked';
  const existing = panes.find(
    (p) => p.kind === kind && p.binding?.slot === slot && p.binding.label === label,
  );
  if (existing) {
    cursor = panes.indexOf(existing);
    focus = null;
    layout();
    existing.view.webContents.focus();
    return 'existing';
  }
  if (full()) return 'full';
  open(kind, { slot, label });
  return 'opened';
});
ipcMain.on('workspace-theme', (event, value) => {
  const board = panes.find((p) => p.kind === 'board');
  if (
    !board ||
    event.sender !== board.view.webContents ||
    event.senderFrame !== board.view.webContents.mainFrame ||
    event.senderFrame?.url.split('#')[0] !== home ||
    (value !== 'light' && value !== 'dark') ||
    value === theme
  )
    return;
  theme = value;
  layout();
});
ipcMain.on('workspace-ready', (event, state) => {
  const board = panes.find((p) => p.kind === 'board');
  if (
    !board ||
    event.sender !== board.view.webContents ||
    event.senderFrame !== event.sender.mainFrame ||
    event.senderFrame?.url.split('#')[0] !== home
  )
    return;
  if (state === 'board') startup.boardReady();
  if (state === 'storage') void startup.recover('storage-unavailable');
});
ipcMain.handle('command', (e, action, id) => {
  if (!win || e.sender !== win.webContents || e.senderFrame?.url !== file) return;
  if (action === 'open') {
    open(id);
    return;
  }
  if (action === 'page' && Number.isInteger(id) && id >= 0 && id < panes.length) {
    cursor = id;
    focus = null;
    layout();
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
    cursor = 0;
    mode = 'lead';
    focus = null;
    layout();
    return;
  }
  if (action === 'close') remove(p);
  if (action === 'focus') {
    cursor = panes.indexOf(p);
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
  app.on('second-instance', (_event, argv) => {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.focus();
      if (argv.includes('--agora-compatibility') && !startup.compatibility) {
        void require('electron')
          .dialog.showMessageBox({
            message: 'Restart in compatibility mode?',
            detail:
              'The app will reopen with graphics acceleration off. Save your work before restarting. Temporary provider sessions will close.',
            buttons: ['Cancel', 'Restart'],
            defaultId: 0,
            cancelId: 0,
          })
          .then(({ response }) => {
            if (response === 1) startup.relaunch(true);
          });
      }
    }
  });
  app
    .whenReady()
    .then(() => {
      startup.begin();
      workspace.configure();
      win = new BrowserWindow({
        width: 1510,
        height: 990,
        minWidth: 900,
        minHeight: 640,
        title: 'AGORA',
        backgroundColor: '#0b0e0d',
        autoHideMenuBar: true,
        webPreferences: { ...secure, preload: join(__dirname, 'preload.cjs') },
      });
      win.webContents.on('preload-error', () => void startup.recover('toolbar-preload'));
      win.webContents.on('render-process-gone', () => void startup.recover('toolbar-renderer'));
      win.webContents.on('did-start-loading', () => {
        shellLoaded = false;
      });
      win.webContents.on('did-finish-load', async () => {
        shellLoaded = true;
        layout();
        // Check the trusted shell directly. Dashboard creation and layout never wait on toolbar IPC.
        try {
          if (win.webContents.getURL() !== file) return;
          const connected = await win.webContents.executeJavaScript(
            "typeof window.agora?.command === 'function' && typeof document.getElementById('grid')?.onclick === 'function'",
          );
          if (!connected) return void startup.recover('toolbar-script');
          // An IPC message can race the first paint. Republish until the toolbar has a pane.
          for (let i = 0; i < 6; i++) {
            if (win.isDestroyed() || win.webContents.getURL() !== file) return;
            if (
              await win.webContents.executeJavaScript('!!document.querySelector("main section")')
            ) {
              startup.toolbarReady();
              return;
            }
            layout();
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
          void startup.recover('toolbar-empty');
        } catch {
          void startup.recover('toolbar-check');
        }
      });
      win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
      win.webContents.on('will-navigate', (e) => e.preventDefault());
      win.on('resize', layout);
      win.on('close', () => {
        startup.closing();
        for (const p of [...panes]) remove(p);
      });
      win.on('closed', () => app.quit());
      void win.loadURL(file).catch(() => startup.recover('toolbar-load'));
      // Start the project independently of the toolbar. Its IPC handshake can fail or arrive late.
      open('board');
    })
    .catch(() => startup.recover('application-start'));
}
