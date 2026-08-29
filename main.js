const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { encodePng } = require('./pngIcon');

let win;
let tray;

app.disableHardwareAcceleration();

const STATS_FILE = () => path.join(app.getPath('userData'), 'grumpy-stats.json');

function loadStats() {
  try {
    return JSON.parse(fs.readFileSync(STATS_FILE(), 'utf8'));
  } catch {
    return null;
  }
}

function saveStats(data) {
  try {
    fs.writeFileSync(STATS_FILE(), JSON.stringify(data));
  } catch {
    // Speichern ist best-effort — ein einzelner fehlgeschlagener Schreibvorgang soll die App nicht stören.
  }
}

function buildTrayIconBuffer(warn = false) {
  const T = null;
  const B = '#2b1d0e';
  const O = '#ffcb47';
  const K = '#2b1d0e';
  const R = '#e2574c';
  const rows = [
    [T, T, T, T, B, B, B, B, B, B, T, T, T, T, T, T],
    [T, T, B, B, O, O, O, O, O, O, B, B, T, T, T, T],
    [T, B, O, O, O, O, O, O, O, O, O, O, B, T, T, T],
    [B, O, O, O, O, O, O, O, O, O, O, O, O, B, T, T],
    [B, O, O, K, O, O, O, O, O, O, K, O, O, B, T, T],
    [B, O, O, O, O, O, O, O, O, O, O, O, O, B, T, T],
    [B, O, O, O, O, O, O, O, O, O, O, O, O, B, T, T],
    [B, O, O, O, O, O, O, O, O, O, O, O, O, B, T, T],
    [T, B, O, O, O, O, O, O, O, O, O, O, B, T, T, T],
    [T, T, B, B, O, O, O, O, O, O, B, B, T, T, T, T],
    [T, T, T, T, B, B, B, B, B, B, T, T, T, T, T, T],
    [T, T, T, T, T, T, T, T, T, T, T, T, T, T, T, T],
    [T, T, T, T, T, T, T, T, T, T, T, T, T, T, T, T],
    [T, T, T, T, T, T, T, T, T, T, T, T, T, T, T, T],
    [T, T, T, T, T, T, T, T, T, T, T, T, T, T, T, T],
    [T, T, T, T, T, T, T, T, T, T, T, T, T, T, T, T],
  ];
  if (warn) {
    // Kleines rotes Warn-Badge unten rechts, wenn ein Stat kritisch niedrig ist.
    rows[11][10] = R; rows[11][11] = R; rows[11][12] = R;
    rows[12][10] = R; rows[12][11] = R; rows[12][12] = R;
    rows[13][10] = R; rows[13][11] = R; rows[13][12] = R;
  }
  return encodePng(rows);
}

function createWindow() {
  const { bounds } = screen.getPrimaryDisplay();

  win = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    hasShadow: false,
    focusable: true,
    fullscreenable: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      backgroundThrottling: false,
    },
  });

  // Windows begrenzt die initialen Fenstermaße auf den Arbeitsbereich (ohne
  // Taskleiste); mit setBounds im Nachhinein lässt sich das umgehen, damit
  // das Overlay wirklich den ganzen Bildschirm abdeckt.
  win.setBounds({ x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  setInterval(() => win.setAlwaysOnTop(true, 'screen-saver'), 2000);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  ipcMain.on('set-ignore-mouse-events', (_event, ignore) => {
    win.setIgnoreMouseEvents(ignore, { forward: true });
  });

  ipcMain.handle('load-stats', () => loadStats());
  ipcMain.on('save-stats', (_event, data) => saveStats(data));
  ipcMain.on('stat-status', (_event, warn) => setTrayWarn(warn));
}

let trayWarn = false;
function setTrayWarn(warn) {
  if (warn === trayWarn || !tray) return;
  trayWarn = warn;
  tray.setImage(nativeImage.createFromBuffer(buildTrayIconBuffer(trayWarn)));
  tray.setToolTip(trayWarn ? 'Grumpy — braucht Aufmerksamkeit!' : 'Grumpy');
}

function createTray() {
  const icon = nativeImage.createFromBuffer(buildTrayIconBuffer());
  tray = new Tray(icon);
  tray.setToolTip('Grumpy');

  const menu = Menu.buildFromTemplate([
    { label: 'Füttern', click: () => win.webContents.send('action', 'feed') },
    { label: 'Spielen', click: () => win.webContents.send('action', 'play') },
    { label: 'Streicheln', click: () => win.webContents.send('action', 'pet') },
    { type: 'separator' },
    {
      label: 'Verstecken/Anzeigen',
      click: () => (win.isVisible() ? win.hide() : win.show()),
    },
    {
      label: 'Autostart mit Windows',
      type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      // Greift nur bei einer gepackten .exe — im Dev-Modus (`electron .`) zeigt
      // der Login-Eintrag auf die Electron-Binary selbst, nicht auf diese App.
      click: (menuItem) => app.setLoginItemSettings({ openAtLogin: menuItem.checked }),
    },
    { type: 'separator' },
    { label: 'Beenden', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
  tray.on('click', () => win.webContents.send('action', 'pet'));
}

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('window-all-closed', () => {
  app.quit();
});
