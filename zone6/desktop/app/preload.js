const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktopApp', {
  isDesktop: true,
  getInfo: () => ipcRenderer.invoke('info'),
  toggleFullscreen: () => ipcRenderer.invoke('fullscreen'),
  quitApp: () => ipcRenderer.invoke('quit'),
  loadSettings: () => ipcRenderer.invoke('load'),
  saveSettings: (s) => ipcRenderer.invoke('save', s),
  onFullscreenChanged: (cb) => {
    const f = (_e, on) => cb(on);
    ipcRenderer.on('fullscreen', f);
    return () => ipcRenderer.removeListener('fullscreen', f);
  },
});
