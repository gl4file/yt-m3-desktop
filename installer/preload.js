const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('setupApi', {
  info: () => ipcRenderer.invoke('setup:info'),
  iconPath: () => ipcRenderer.invoke('setup:iconPath'),
  chooseDir: () => ipcRenderer.invoke('setup:chooseDir'),
  start: (opts) => ipcRenderer.send('setup:start', opts),
  uninstall: () => ipcRenderer.send('setup:uninstall'),
  launch: (dir) => ipcRenderer.send('setup:launch', dir),
  minimize: () => ipcRenderer.send('setup:minimize'),
  close: () => ipcRenderer.send('setup:close'),
  on: (channel, cb) => ipcRenderer.on(channel, (_e, data) => cb(data))
});
