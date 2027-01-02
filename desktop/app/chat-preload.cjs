const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('agoraChat', {
  post: (request) => ipcRenderer.invoke('chat-post', request),
  stop: () => ipcRenderer.send('chat-stop'),
  close: () => ipcRenderer.send('chat-close'),
});
