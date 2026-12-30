const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('agora', {
  command: (action, id) => ipcRenderer.invoke('command', action, id),
  onState: (callback) => ipcRenderer.on('state', (_, data) => callback(data)),
});
