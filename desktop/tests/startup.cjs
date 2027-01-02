// Exercise the installed archive with a disposable profile and no live provider requests.
const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const archive = process.env.AGORA_ASAR;
assert(archive);
const action = process.env.AGORA_BOOT_TEST || 'normal';
const user = process.env.AGORA_TEST_PROFILE || fs.mkdtempSync(join(os.tmpdir(), 'agora-startup-'));
app.setPath('userData', user);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const state = () => {
  try {
    return JSON.parse(fs.readFileSync(join(user, 'startup.json'), 'utf8'));
  } catch {
    return {};
  }
};
const until = async (f) => {
  const deadline = Date.now() + 33000;
  while (Date.now() < deadline) {
    if (await f()) return;
    await delay(100);
  }
  throw Error('Startup timed out with code ' + state().code);
};
let recovery;
dialog.showMessageBox = async (options) => {
  recovery = options;
  return new Promise(() => {});
};
if (action === 'drop-init') {
  const register = ipcMain.handle.bind(ipcMain);
  ipcMain.handle = (channel, fn) =>
    register(channel, (event, ...args) =>
      channel === 'command' && args[0] === 'init' ? undefined : fn(event, ...args),
    );
}
if (action === 'stalled') {
  const emit = ipcMain.emit.bind(ipcMain);
  ipcMain.emit = (channel, ...args) =>
    channel === 'workspace-ready' ? true : emit(channel, ...args);
}
if (action === 'toolbar-fail') {
  app.whenReady().then(() => {
    require('electron').session.defaultSession.webRequest.onBeforeRequest((details, cb) => {
      cb({ cancel: details.url === 'agora://shell/shell.js' });
    });
  });
}
require(join(archive, 'main.cjs'));
async function verify() {
  await app.whenReady();
  await until(() => BrowserWindow.getAllWindows()[0]?.contentView.children.length);
  const win = BrowserWindow.getAllWindows()[0],
    wc = win.contentView.children[0].webContents;
  const js = (code) => wc.executeJavaScript(code, true);
  if (action === 'stalled' || action === 'toolbar-fail') {
    await until(() => !!recovery);
    assert.equal(state().code, action === 'stalled' ? 'dashboard-timeout' : 'toolbar-script');
    assert.ok(recovery.buttons.includes('Compatibility mode'));
    assert.ok(recovery.buttons.includes('Restart AGORA'));
    console.log('Passed recovery for ' + action + ' with status ' + state().code + '.');
    return;
  }
  await until(() => state().code === 'dashboard-ready');
  assert.equal(
    await win.webContents.executeJavaScript('document.querySelectorAll("main section").length'),
    1,
  );
  assert.equal(await js('document.querySelectorAll(".station").length'), 3);
  assert.equal(
    await js("document.querySelector('.desk .start-team').getBoundingClientRect().width>0"),
    true,
  );
  assert.equal(await js('typeof require'), 'undefined');
  assert.equal(await js('fetch("agora://shell/shell.js").then(r=>r.status).catch(()=>403)'), 403);
  assert.equal(
    (await win.webContents.executeJavaScript(
      "fetch('agora://workspace/AGORA/').then(r=>r.status).catch(()=>403)",
    )) >= 400,
    true,
  );
  const data = state();
  assert.deepEqual(Object.keys(data).sort(), ['at', 'code', 'mode', 'version']);
  assert.equal(data.version, require('../app/package.json').version);
  if (action === 'compatibility') {
    assert.equal(data.mode, 'compatibility');
    assert.equal(app.isHardwareAccelerationEnabled(), false);
    assert.equal(
      await js("document.querySelector('.briefbox textarea').value"),
      'Saved project for restart',
    );
    await js("document.querySelector('.start-team').click()");
    await until(() => js("!!document.querySelector('.run-go')"));
    await js("document.querySelector('.run-modes button:last-child').click()");
    await js("document.querySelector('.run-go').click()");
    await until(() => js("!!document.querySelector('.run-work textarea')"));
    await js("document.querySelector('.run-work textarea').focus()");
    wc.insertText('Source notes');
    await until(() => js("!document.querySelector('.run-go').disabled"));
    await js("document.querySelector('.run-go').click()");
    await until(() => js("document.querySelector('.run-handoff p')?.textContent==='Source notes'"));
    console.log(
      'Passed software rendering, same profile restart, and team relay in compatibility mode.',
    );
  } else if (action === 'normal') {
    assert.equal(data.mode, 'normal');
    await js("document.querySelector('.briefbox textarea').focus()");
    wc.insertText('Saved project for restart');
    await until(() =>
      js(
        "Object.keys(localStorage).some(k=>k.startsWith('agora:board:1:')&&localStorage.getItem(k).includes('Saved project for restart'))",
      ),
    );
    await wc.session.flushStorageData();
    await delay(650);
    console.log(
      'Passed normal startup, toolbar, three visible cards, sandbox and origin separation.',
    );
  } else if (action === 'crash') {
    wc.forcefullyCrashRenderer();
    await until(() => !!recovery);
    assert.equal(state().code, 'dashboard-renderer');
    assert.ok(recovery.buttons.includes('Compatibility mode'));
    console.log(
      'Passed controlled dashboard renderer termination. Native recovery requested with a compatibility option.',
    );
  } else if (action === 'drop-init') {
    assert.equal(recovery, undefined);
    console.log(
      'Passed missing legacy toolbar init. A visible dashboard, three agents and responsive controls were verified.',
    );
  }
}
verify()
  .then(() => app.exit(0))
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
