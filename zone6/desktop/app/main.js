const { app, BrowserWindow, protocol, net, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const SITE = path.join(__dirname, 'site');
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const windowFile = () => path.join(app.getPath('userData'), 'window.json');
// the recorded voices come as one file, saved beside the exe and copied in by its launcher
const VOICES = path.join(path.dirname(process.execPath), '..', 'voices', 'zone6-voices.mp3');
const VOICE_PARTS = { crew: [0, 9380760], story: [9380760, 4616208], street: [13996968, 4694328] };
function voicePack(name) {
  const part = VOICE_PARTS[name];
  if (!part) return null;
  try {
    const all = fs.readFileSync(process.env.ZONE6_VOICES || VOICES);
    return all.length === 18691296 ? all.subarray(part[0], part[0] + part[1]) : null;
  } catch {
    return null;
  }
}
const readJson = (f) => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
};
const writeJson = (f, v) => {
  try {
    fs.writeFileSync(f, JSON.stringify(v));
  } catch {}
};

// laptops with two graphics chips: use the fast one
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// a fixed origin keeps saved games in one place between runs
protocol.registerSchemesAsPrivileged([
  { scheme: 'zone6', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

let win = null;

function createWindow() {
  const full = readJson(windowFile())?.fullscreen ?? true;
  win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 540,
    fullscreen: full,
    show: false,
    backgroundColor: '#07090d',
    title: 'Zone 6: ATL Trenches',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  win.setMenu(null);
  win.once('ready-to-show', () => win.show());
  const tell = (on) => {
    writeJson(windowFile(), { fullscreen: on });
    win?.webContents.send('fullscreen', on);
  };
  win.on('enter-full-screen', () => tell(true));
  win.on('leave-full-screen', () => tell(false));
  win.on('closed', () => (win = null));
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown' || k.isAutoRepeat) return;
    if (k.key === 'F11' || (k.key === 'Enter' && k.alt)) {
      e.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('zone6://')) e.preventDefault();
  });
  win.loadURL('zone6://game/index.html');
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(() => {
    protocol.handle('zone6', (req) => {
      const f = path.normalize(path.join(SITE, decodeURIComponent(new URL(req.url).pathname)));
      if (!f.startsWith(SITE + path.sep)) return new Response('', { status: 404 });
      if (!fs.existsSync(f)) {
        const v = voicePack(/^(crew|story|street)-[\w-]+\.mp3$/.exec(path.basename(f))?.[1]);
        return v ? new Response(v, { headers: { 'content-type': 'audio/mpeg' } }) : new Response('', { status: 404 });
      }
      return net.fetch(pathToFileURL(f).toString());
    });
    ipcMain.handle('info', () => ({
      isDesktop: true,
      platform: process.platform,
      version: app.getVersion(),
      isFullscreen: !!win?.isFullScreen(),
    }));
    ipcMain.handle('fullscreen', () => {
      const on = !win.isFullScreen();
      win.setFullScreen(on);
      return on;
    });
    ipcMain.handle('quit', () => app.quit());
    ipcMain.handle('load', () => readJson(settingsFile()));
    ipcMain.handle('save', (_e, s) => writeJson(settingsFile(), s));
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
