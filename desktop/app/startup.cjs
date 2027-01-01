const { app, dialog } = require('electron');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');

// Windows has a separate compatibility shortcut for machines with graphics driver issues.
// Keep the same partition, sandbox, web security and user data in both modes.
const compatibility = process.argv.includes('--agora-compatibility');
if (compatibility) app.disableHardwareAcceleration();

function status(code) {
  try {
    const entry = {
      version: require('./package.json').version,
      mode: compatibility ? 'compatibility' : 'normal',
      code,
      at: new Date().toISOString(),
    };
    writeFileSync(join(app.getPath('userData'), 'startup.json'), JSON.stringify(entry), {
      mode: 0o600,
    });
  } catch {
    // A diagnostic write must never prevent startup.
  }
}
function relaunch(safe) {
  const args = process.argv.slice(1).filter((arg) => arg !== '--agora-compatibility');
  if (safe) args.push('--agora-compatibility');
  app.relaunch({ args });
  app.quit();
}
let timer,
  shell = false,
  board = false,
  asking = false,
  closing = false;
app.on('before-quit', () => {
  closing = true;
  clearTimeout(timer);
});
async function recover(code) {
  if (closing || asking) return;
  asking = true;
  clearTimeout(timer);
  status(code);
  const choices = ['Restart AGORA', 'Compatibility mode', 'Close'];
  const detail =
    'Startup code ' +
    code +
    '. Compatibility mode turns off graphics acceleration and keeps your saved projects. Restarting closes temporary provider sessions. If this keeps happening, close AGORA and repair it with the latest installer.';
  try {
    const result = await dialog.showMessageBox({
      type: 'warning',
      title: 'AGORA • Startup recovery',
      message: 'The workspace could not finish opening.',
      buttons: choices,
      cancelId: 2,
      defaultId: 1,
      detail,
    });
    if (closing) return;
    if (result.response === 2) app.quit();
    else relaunch(result.response === 1);
  } catch {
    dialog.showErrorBox('AGORA • Startup recovery', detail);
    app.quit();
  }
}
function check() {
  if (!shell || !board || closing || asking) return;
  clearTimeout(timer);
  status('dashboard-ready');
}
function begin() {
  status('opening');
  timer = setTimeout(() => void recover(shell ? 'dashboard-timeout' : 'toolbar-timeout'), 20000);
  timer.unref();
}
module.exports = {
  begin,
  recover,
  compatibility,
  relaunch,
  toolbarReady() {
    shell = true;
    check();
  },
  boardReady() {
    board = true;
    check();
  },
  closing() {
    closing = true;
    clearTimeout(timer);
  },
};
