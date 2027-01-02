// This sandboxed preload runs in the local workspace alone. It never reads provider pages.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('agoraPanel', {
  chat: () => ipcRenderer.send('open-chat'),
  open: (url, slot, label) => ipcRenderer.invoke('agent-panel', url, slot, label),
});

// Report a laid-out workspace, not just a successful HTML response. No project content crosses IPC.
window.addEventListener('DOMContentLoaded', () => {
  // Only relay the local theme name. Provider panels have no preload.
  const palette = () =>
    ipcRenderer.send(
      'workspace-theme',
      document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
    );
  new MutationObserver(palette).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  palette();
  let sent = false;
  const observer = new MutationObserver(ready);
  function ready() {
    const view = document.querySelector('.desk .start-team, #root main.hero button');
    if (!view || sent) return;
    sent = true;
    observer.disconnect();
    requestAnimationFrame(() => {
      if (view.isConnected && view.getBoundingClientRect().width > 0)
        ipcRenderer.send('workspace-ready', view.matches('.start-team') ? 'board' : 'storage');
      else {
        sent = false;
        observer.observe(document.body, { childList: true, subtree: true });
        ready();
      }
    });
  }
  observer.observe(document.body, { childList: true, subtree: true });
  ready();
});
