const { app, BrowserWindow, ipcMain, Menu, screen } = require('electron');
const fs = require('fs');
const path = require('path');

// Hardware-accelerated GPU flags for smooth 3D WebGL performance on Windows
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('enable-highres-timer');

const isDev = process.env.ELECTRON_DEV === 'true';
const SETTINGS_FILENAME = 'settings.json';

let mainWindow = null;

function getSettingsPath() {
  return path.join(app.getPath('userData'), SETTINGS_FILENAME);
}

function readSettings() {
  try {
    const filePath = getSettingsPath();
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeSettings(settings) {
  try {
    const filePath = getSettingsPath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(settings, null, 2), 'utf-8');
    return true;
  } catch {
    return false;
  }
}

function createMainWindow() {
  const { width: screenW, height: screenH } = screen.getPrimaryDisplay().workAreaSize;
  const winW = Math.min(1920, Math.max(1280, screenW));
  const winH = Math.min(1080, Math.max(720, screenH));

  mainWindow = new BrowserWindow({
    width: winW,
    height: winH,
    minWidth: 1024,
    minHeight: 640,
    fullscreenable: true,
    title: 'Zone 6: ATL Trenches',
    backgroundColor: '#090b10',
    autoHideMenuBar: true,
    show: false,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });

  // Remove default Electron top menu bar for clean game presentation
  Menu.setApplicationMenu(null);

  // Grant pointer lock & fullscreen cleanly inside the native .exe window
  mainWindow.webContents.session.setPermissionRequestHandler(
    (_webContents, permission, callback) => {
      if (permission === 'pointerLock' || permission === 'fullscreen') {
        callback(true);
        return;
      }
      callback(false);
    }
  );

  // F11 toggles native borderless fullscreen; block DevTools/reload accidents in packaged builds
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      event.preventDefault();
      if (mainWindow && !mainWindow.isDestroyed()) {
        const next = !mainWindow.isFullScreen();
        mainWindow.setFullScreen(next);
        mainWindow.webContents.send('desktop:fullscreen-changed', next);
      }
    } else if (!isDev && input.control && input.key.toLowerCase() === 'r') {
      event.preventDefault();
    }
  });

  mainWindow.on('enter-full-screen', () => {
    mainWindow?.webContents.send('desktop:fullscreen-changed', true);
  });

  mainWindow.on('leave-full-screen', () => {
    mainWindow?.webContents.send('desktop:fullscreen-changed', false);
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

// Single-instance lock so double-clicking the .exe focuses the running game
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    ipcMain.handle('desktop:get-info', () => ({
      isDesktop: true,
      platform: process.platform,
      version: app.getVersion(),
      isFullscreen: mainWindow ? mainWindow.isFullScreen() : false,
    }));

    ipcMain.handle('desktop:toggle-fullscreen', () => {
      if (!mainWindow || mainWindow.isDestroyed()) return false;
      const next = !mainWindow.isFullScreen();
      mainWindow.setFullScreen(next);
      return next;
    });

    ipcMain.handle('desktop:set-fullscreen', (_event, enabled) => {
      if (!mainWindow || mainWindow.isDestroyed()) return false;
      mainWindow.setFullScreen(Boolean(enabled));
      return mainWindow.isFullScreen();
    });

    ipcMain.handle('desktop:quit', () => {
      app.quit();
    });

    ipcMain.handle('desktop:load-settings', () => readSettings());

    ipcMain.handle('desktop:save-settings', (_event, settings) => {
      if (!settings || typeof settings !== 'object') return false;
      return writeSettings(settings);
    });

    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
