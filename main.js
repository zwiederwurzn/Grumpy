const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { encodePng, scalePixels } = require('./pngIcon');

let win;
let tray;

app.disableHardwareAcceleration();

const STATS_FILE = () => path.join(app.getPath('userData'), 'grumpy-stats.json');
const SETTINGS_FILE = () => path.join(app.getPath('userData'), 'grumpy-settings.json');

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

function loadSettings() {
  try {
    return JSON.parse(fs.readFileSync(SETTINGS_FILE(), 'utf8'));
  } catch {
    return null;
  }
}

function saveSettings(data) {
  try {
    fs.writeFileSync(SETTINGS_FILE(), JSON.stringify(data));
  } catch {
    // Speichern ist best-effort, wie bei den Stats.
  }
}

// Schreibt nur die übergebenen Felder, ohne andere gespeicherte Einstellungen zu überschreiben.
function updateSettings(partial) {
  const merged = { ...(loadSettings() || {}), ...partial };
  saveSettings(merged);
  return merged;
}

// Bounding-Box über alle angeschlossenen Displays, inkl. negativer Koordinaten für
// Monitore links/oberhalb des Hauptbildschirms.
function getVirtualBounds() {
  const displays = screen.getAllDisplays();
  const minX = Math.min(...displays.map((d) => d.bounds.x));
  const minY = Math.min(...displays.map((d) => d.bounds.y));
  const maxX = Math.max(...displays.map((d) => d.bounds.x + d.bounds.width));
  const maxY = Math.max(...displays.map((d) => d.bounds.y + d.bounds.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

function computeWindowBounds(multi) {
  return multi ? getVirtualBounds() : screen.getPrimaryDisplay().bounds;
}

// Nutzbare Größe fürs Renderer-seitige Physik-/Lauf-System. Einzelner Monitor: wie
// bisher taskleisten-bewusst über workArea. Mehrere Monitore: rohe Bounding-Box ohne
// Taskleisten-Korrektur — die genaue Taskleisten-Position ist über mehrere, evtl.
// unterschiedlich hohe Displays hinweg nicht zuverlässig bestimmbar, daher bewusst
// die einfachere, vorhersehbare Variante statt einer fehleranfälligen Annahme.
function computeUsableSize(multi) {
  if (!multi) {
    const { workArea } = screen.getPrimaryDisplay();
    return { width: workArea.width, height: workArea.height };
  }
  const { width, height } = getVirtualBounds();
  return { width, height };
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
  // 16x16 auf 32x32 hochskaliert, damit Windows das Icon bei UI-Skalierung >100%
  // nicht selbst (verschwommen/verzerrt wirkend) hochrechnen muss.
  return encodePng(scalePixels(rows, 2));
}

let multiMonitor = false;
const DEFAULT_WHEE_VOLUME = 0.3;
let wheeVolume = DEFAULT_WHEE_VOLUME;
const DEFAULT_WHEE_SOURCE = 'mp3';
let wheeSource = DEFAULT_WHEE_SOURCE; // 'mp3' (Aufnahme) | 'synth' (synthetisierter Sweep)

function applyMultiMonitor(enabled) {
  multiMonitor = enabled;
  updateSettings({ multiMonitor });
  const bounds = computeWindowBounds(multiMonitor);
  win.setBounds(bounds);
  win.webContents.send('screen-bounds', computeUsableSize(multiMonitor));
}

function applyWheeVolume(volume) {
  wheeVolume = volume;
  updateSettings({ wheeVolume });
  win.webContents.send('wheee-volume', wheeVolume);
}

function applyWheeSource(source) {
  wheeSource = source;
  updateSettings({ wheeSource });
  win.webContents.send('wheee-source', wheeSource);
}

function createWindow() {
  const settings = loadSettings() || {};
  multiMonitor = settings.multiMonitor || false;
  wheeVolume = typeof settings.wheeVolume === 'number' ? settings.wheeVolume : DEFAULT_WHEE_VOLUME;
  wheeSource = settings.wheeSource === 'synth' ? 'synth' : DEFAULT_WHEE_SOURCE;
  const bounds = computeWindowBounds(multiMonitor);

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
  // das Overlay wirklich den ganzen (virtuellen) Bildschirm abdeckt.
  win.setBounds(bounds);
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
  ipcMain.handle('get-screen-bounds', () => computeUsableSize(multiMonitor));
  ipcMain.handle('get-wheee-volume', () => wheeVolume);
  ipcMain.handle('get-wheee-source', () => wheeSource);
}

let trayWarn = false;
function setTrayWarn(warn) {
  if (warn === trayWarn || !tray) return;
  trayWarn = warn;
  tray.setImage(nativeImage.createFromBuffer(buildTrayIconBuffer(trayWarn)));
  tray.setToolTip(trayWarn ? 'Grumpy — braucht Aufmerksamkeit!' : 'Grumpy');
}

function toggleVisibility() {
  win.isVisible() ? win.hide() : win.show();
}

function sendDebug(action) {
  win.webContents.send('debug', action);
}

// Der Tray ist nur noch für Einstellungen zuständig — Füttern/Spielen/Streicheln
// laufen über das Rechtsklick-Panel direkt am Tier.
function createTray() {
  const icon = nativeImage.createFromBuffer(buildTrayIconBuffer());
  tray = new Tray(icon);
  tray.setToolTip('Grumpy');

  const menu = Menu.buildFromTemplate([
    { label: 'Verstecken/Anzeigen', click: toggleVisibility },
    {
      label: 'Autostart mit Windows',
      type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      // Greift nur bei einer gepackten .exe — im Dev-Modus (`electron .`) zeigt
      // der Login-Eintrag auf die Electron-Binary selbst, nicht auf diese App.
      click: (menuItem) => app.setLoginItemSettings({ openAtLogin: menuItem.checked }),
    },
    {
      label: 'Mehrere Bildschirme',
      type: 'checkbox',
      checked: multiMonitor,
      click: (menuItem) => applyMultiMonitor(menuItem.checked),
    },
    {
      label: 'Wheee-Lautstärke',
      submenu: [
        { label: 'Aus', type: 'radio', checked: wheeVolume === 0, click: () => applyWheeVolume(0) },
        { label: 'Leise', type: 'radio', checked: wheeVolume === 0.15, click: () => applyWheeVolume(0.15) },
        { label: 'Mittel', type: 'radio', checked: wheeVolume === 0.3, click: () => applyWheeVolume(0.3) },
        { label: 'Laut', type: 'radio', checked: wheeVolume === 0.5, click: () => applyWheeVolume(0.5) },
      ],
    },
    {
      label: 'Wheee-Sound',
      submenu: [
        { label: 'Aufnahme (MP3)', type: 'radio', checked: wheeSource === 'mp3', click: () => applyWheeSource('mp3') },
        { label: 'Synthese (Sweep)', type: 'radio', checked: wheeSource === 'synth', click: () => applyWheeSource('synth') },
      ],
    },
    {
      label: 'Debug',
      submenu: [
        { label: 'Füttern', click: () => sendDebug('feed') },
        { label: 'Spielen', click: () => sendDebug('play') },
        { label: 'Streicheln', click: () => sendDebug('pet') },
        { label: 'Werfen simulieren', click: () => sendDebug('throw') },
        { type: 'separator' },
        { label: 'Stats: kritisch (krank)', click: () => sendDebug('sick') },
        { label: 'Stats: voll (100%)', click: () => sendDebug('full') },
        { type: 'separator' },
        { label: 'Nacht/Tag erzwingen', click: () => sendDebug('toggle-night') },
        { label: 'Wachstum: nächste Stufe', click: () => sendDebug('grow') },
        { label: 'Level +1', click: () => sendDebug('level-up') },
        { type: 'separator' },
        { label: 'Hut umschalten', click: () => sendDebug('toggle-hat') },
        { label: 'Brille umschalten', click: () => sendDebug('toggle-glasses') },
        { label: 'Schal umschalten', click: () => sendDebug('toggle-scarf') },
        { label: 'Sonnenbrille umschalten', click: () => sendDebug('toggle-sunglasses') },
        { label: 'Krone umschalten', click: () => sendDebug('toggle-crown') },
        { type: 'separator' },
        { label: 'Alles zurücksetzen', click: () => sendDebug('reset') },
      ],
    },
    { type: 'separator' },
    { label: 'Beenden', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
  tray.on('click', toggleVisibility);
}

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('window-all-closed', () => {
  app.quit();
});
