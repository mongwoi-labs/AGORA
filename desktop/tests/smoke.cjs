const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const { join } = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const profile = fs.mkdtempSync(join(os.tmpdir(), 'agora-packaged-'));
app.setPath('userData', profile);
const nap = (t) => new Promise((r) => setTimeout(r, t));
async function until(test, timeout = 15000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await test()) return;
    await nap(100);
  }
  throw Error('Timeout waiting for ' + test.toString().slice(0, 120));
}
app.on('web-contents-created', (_, wc) => {
  // Test the panel host offline. No provider should receive test traffic.
  wc.session.webRequest.onBeforeRequest({ urls: ['https://*/*', 'http://*/*'] }, (_details, done) =>
    done({ cancel: true }),
  );
  wc.on('console-message', (info) => {
    if (info.level === 'error' || info.level === 'warning')
      console.log(info.level, info.message?.slice(0, 200));
  });
  wc.on('did-fail-load', (_e, c, d, u) => console.log('load', c, d, u.slice(0, 90)));
});
require(process.env.AGORA_ASAR ? join(process.env.AGORA_ASAR, 'main.cjs') : '../app/main.cjs');
async function exercise() {
  await app.whenReady();
  await until(() => BrowserWindow.getAllWindows()[0]?.contentView.children.length);
  const win = BrowserWindow.getAllWindows()[0];
  const panes = () => win.contentView.children;
  const shell = (code) => win.webContents.executeJavaScript(code, true);
  const main = panes()[0].webContents;
  const js = (code) => main.executeJavaScript(code, true);
  await nap(1000);
  console.log('Workspace', main.getURL(), await js('document.body.innerText.slice(0,170)'));
  await until(() => js('document.querySelectorAll(".station").length===3'));
  await until(() => shell('document.querySelector("header img").naturalWidth > 0'));
  await until(() => js('document.querySelectorAll(".team-map .agent-node").length === 3'));
  assert.equal(await js('document.querySelector(".word") === null'), true);
  await js('document.documentElement.dataset.theme="light"');
  await until(() => shell('document.documentElement.dataset.theme === "light"'));
  await js('document.documentElement.dataset.theme="dark"');
  await until(() => shell('document.documentElement.dataset.theme === "dark"'));
  console.log('Passed desktop logo, live agent map and toolbar theme sync');
  await js('document.querySelector(".api-chat").click()');
  await until(() =>
    BrowserWindow.getAllWindows().some(
      (w) =>
        w.webContents.getURL() === 'agora://chat/api-chat/index.html' && !w.webContents.isLoading(),
    ),
  );
  const chat = BrowserWindow.getAllWindows().find((w) => w !== win);
  assert(chat && chat.webContents.session !== main.session);
  assert.equal(
    await chat.webContents.executeJavaScript(
      "typeof window.agoraChat.post+' '+typeof window.agoraPanel+' '+document.getElementById('start').textContent.trim()",
    ),
    'function undefined Start chat →',
  );
  assert.equal(
    await chat.webContents.executeJavaScript(
      "window.agoraChat.post({url:'http://invalid.example'}).then(r=>r.status)",
    ),
    0,
  );
  const originalFetch = global.fetch;
  let transmitted;
  try {
    global.fetch = async (url, options) => {
      transmitted = { url: url.href, options };
      return Response.json({ choices: [{ message: { content: 'Reply from test adapter' } }] });
    };
    const run = (code) => chat.webContents.executeJavaScript(code, true);
    await run(
      "document.getElementById('endpoint').value='https://example.test/v1/chat/completions';document.getElementById('model').value='test';document.getElementById('token').value='fixture-token';document.getElementById('start').click();document.getElementById('draft').value='Hello';document.getElementById('send').click()",
    );
    await until(() =>
      run("document.querySelector('article.assistant p')?.textContent==='Reply from test adapter'"),
    );
    assert.equal(transmitted.url, 'https://example.test/v1/chat/completions');
    assert.equal(transmitted.options.headers.Authorization, 'Bearer fixture-token');
    assert.equal(transmitted.options.redirect, 'error');
    assert.deepEqual(JSON.parse(transmitted.options.body).messages, [
      { role: 'user', content: 'Hello' },
    ]);
  } finally {
    global.fetch = originalFetch;
  }
  chat.close();
  await until(() => BrowserWindow.getAllWindows().length === 1);
  console.log('Isolated API chat window, restricted endpoint and close passed');
  const launchTeam = async () => {
    await js('document.querySelector(".open-team").click()');
    await until(() => js('document.querySelectorAll(".kit input:checked").length===3'));
    await js('document.querySelector(".kit button.primary").click()');
    await until(() => panes().length === 4);
    await until(() => js('!document.querySelector(".dialog")'));
  };
  await launchTeam();
  const profiles = panes()
    .slice(1)
    .map((p) => p.webContents.session);
  assert.equal(new Set(profiles).size, 3);
  await launchTeam();
  assert(
    panes()
      .slice(1)
      .every((p, i) => p.webContents.session === profiles[i]),
  );
  assert.equal(await js("document.querySelector('.usage-ring strong').textContent"), '0');
  await shell('window.confirm=()=>true;true');
  for (let n = 4; n > 1; n--) {
    await shell(
      'document.querySelector(\'button[aria-label^="Close panel"]:not([aria-label*=Workspace])\').click()',
    );
    await until(() => panes().length === n - 1);
  }
  console.log(
    'Passed Open team, repeat launch with stable sessions, zero false usage and panel close',
  );
  await js('document.querySelector(".open-library").click()');
  await until(() => js('document.querySelectorAll(".catalog-item").length===51'));
  await js('document.querySelector(".catalog-item").click()');
  await until(() => js('!!document.querySelector(".catalog-go")'));
  await js('document.querySelector(".catalog-go").click()');
  await until(() =>
    js('document.querySelector(".briefbox textarea").value.includes("troubleshoot")'),
  );
  console.log('Prompt library loaded from desktop bundle and applied');
  assert.equal(await js('typeof require'), 'undefined');
  assert.equal(await js('typeof window.agora'), 'undefined');
  assert.equal(await js('window.isSecureContext'), true);
  assert.equal(await js('fetch("/AGORA/main.cjs").then(r=>r.status)'), 404);
  await js('document.querySelector("button[aria-label*=Export]").click()');
  let downloaded;
  main.session.once('will-download', (event, item) => {
    console.log('download', item.getURL().slice(0, 55), item.getFilename(), event.defaultPrevented);
    if (!event.defaultPrevented) {
      const dest = join(profile, 'board.json');
      item.setSavePath(dest);
      item.once('done', (_, state) => {
        downloaded =
          state === 'completed' &&
          JSON.parse(fs.readFileSync(dest, 'utf8')).plan.slots.length === 3;
      });
    }
  });
  await nap(180);
  await js(
    '[...document.querySelectorAll("button")].find(b=>b.textContent.includes("restorable JSON")).click()',
  );
  await until(() => downloaded === true, 5000);
  await js('document.querySelector("[aria-label*=Close]").click()');
  console.log('Export and local asset checks passed');
  if (process.env.AGORA_TEST_GGUF) {
    await js('document.querySelector(".engine").click()');
    await nap(200);
    main.debugger.attach();
    try {
      const { root } = await main.debugger.sendCommand('DOM.getDocument');
      const { nodeId } = await main.debugger.sendCommand('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: 'input[type=file]',
      });
      await main.debugger.sendCommand('DOM.setFileInputFiles', {
        nodeId,
        files: [process.env.AGORA_TEST_GGUF],
      });
    } finally {
      main.debugger.detach();
    }
    await until(() => js('document.body.innerText.includes("Use file on all cards")'));
    await js(
      '[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Use file on all cards")).click()',
    );
    await nap(200);
    await js('document.querySelectorAll(".station")[0].querySelector("textarea").focus()');
    await js('document.activeElement.select()');
    main.insertText('What is the capital of France? Answer in one word.');
    await nap(200);
    await js('document.querySelector(".launch").click()');
    await until(
      () =>
        js(
          'document.querySelector(".foot select").value==="Done"||!!document.querySelector("[role=alert]")',
        ),
      90000,
    );
    console.log(
      'Model result',
      await js('document.querySelectorAll(".station textarea")[1].value.slice(0,130)'),
      await js('document.querySelector("[role=alert]")?.textContent'),
    );
    assert.equal(await js('document.querySelector(".foot select").value'), 'Done');
  }
  if (process.env.AGORA_TEST_GGUF)
    assert.equal(await js("document.querySelector('.usage-ring strong').textContent"), '1');
  const openBound = (slot, label, url = 'https://muse.ai/') =>
    js(
      'window.agoraPanel.open(' + [url, slot, label].map((x) => JSON.stringify(x)).join(',') + ')',
    );
  const roleA = 'slot_demo_1234567890abcdef',
    roleB = 'slot_demo_9876543210fedcba';
  assert.equal(await openBound(roleA, 'Work', 'https://example.org/'), 'blocked');
  assert.equal(await openBound(roleA, 'Work'), 'opened');
  assert.equal(await openBound(roleA, 'Work'), 'existing');
  assert.equal(panes().length, 2);
  assert.equal(await openBound(roleB, 'Personal'), 'opened');
  assert.equal(await openBound(roleA, 'Personal'), 'opened');
  assert.equal(await openBound(roleA, 'Work'), 'existing');
  assert.notEqual(panes()[1].webContents.session, panes()[3].webContents.session);
  console.log(
    'Passed local usage, panel reuse, label separation, provider allowlist and panel cap',
  );

  await until(() => panes().length === 4);
  const a = panes()[1].webContents,
    b = panes()[2].webContents;
  assert.notEqual(a.session, b.session);
  assert(!a.session.isPersistent() && !b.session.isPersistent());
  assert(!a.getLastWebPreferences().nodeIntegration && a.getLastWebPreferences().sandbox);
  await shell("document.querySelector('button[aria-label*=focus]').click()");
  await nap(200);
  assert.equal(panes().filter((p) => p.getVisible()).length, 1);
  await shell("window.agora.command('grid')");
  assert.equal(panes().filter((p) => p.getVisible()).length, 4);
  await shell("window.agora.command('open','board')");
  assert.equal(panes().filter((p) => p.getVisible()).length, 1);
  await shell("window.agora.command('layout','lead')");
  await shell("window.agora.command('ratio',60)");
  assert(panes()[0].getBounds().width > panes()[1].getBounds().width);
  const checkLayout = () => {
    const boxes = panes().map((p) => p.getBounds());
    for (const [i, b] of boxes.entries())
      for (const other of boxes.slice(i + 1))
        assert(
          b.x >= other.x + other.width ||
            b.y >= other.y + other.height ||
            other.x >= b.x + b.width ||
            other.y >= b.y + b.height,
        );
  };
  checkLayout();
  for (const mode of ['columns', 'grid']) {
    await shell("window.agora.command('layout','" + mode + "')");
    checkLayout();
  }
  console.log('Passed three native layouts and resizing');
  for (let i = 0; i < 9; i++)
    assert.equal(await openBound(roleB, 'Session ' + i, 'https://chatgpt.com/'), 'opened');
  assert.equal(panes().length, 13);
  await until(() => shell("document.querySelector('#service').disabled"));
  assert(await shell("document.querySelector('#count').value === '12 / 12 tabs'"));
  assert.equal(
    new Set(
      panes()
        .slice(1)
        .map((p) => p.webContents.session),
    ).size,
    12,
  );
  assert.equal(await openBound(roleB, 'Work'), 'full');
  assert.equal(await openBound(roleA, 'Work'), 'existing');
  await until(() => shell("document.querySelector('#tabs').options.length===14"));
  await shell("window.agora.command('page',12)");
  assert(panes()[12].getVisible());
  assert(!panes()[0].getVisible());
  await shell("window.agora.command('open','board')");
  assert(panes()[0].getVisible());
  console.log('Passed 12 AI tabs, partition isolation and group switching');
}
exercise()
  .then(() => app.exit(0))
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
