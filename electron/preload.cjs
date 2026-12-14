const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopApp', {
  isDesktop: true,
  platform: process.platform,
  getInfo: () => ipcRenderer.invoke('desktop:get-info'),
  toggleFullscreen: () => ipcRenderer.invoke('desktop:toggle-fullscreen'),
  setFullscreen: (enabled) => ipcRenderer.invoke('desktop:set-fullscreen', Boolean(enabled)),
  quitApp: () => ipcRenderer.invoke('desktop:quit'),
  loadSettings: () => ipcRenderer.invoke('desktop:load-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('desktop:save-settings', settings),
  onFullscreenChanged: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, isFullscreen) => callback(Boolean(isFullscreen));
    ipcRenderer.on('desktop:fullscreen-changed', listener);
    return () => {
      ipcRenderer.removeListener('desktop:fullscreen-changed', listener);
    };
  },
});
