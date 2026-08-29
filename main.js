const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const path = require('path');
const { encodePng } = require('./pngIcon');

let win;
let tray;

app.disableHardwareAcceleration();

function buildTrayIconBuffer() {
  const T = null;
  const B = '#2b1d0e';
  const O = '#ffcb47';
  const K = '#2b1d0e';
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
}

function createTray() {
  const icon = nativeImage.createFromBuffer(buildTrayIconBuffer());
  tray = new Tray(icon);
  tray.setToolTip('Tama');

  const menu = Menu.buildFromTemplate([
    { label: 'Füttern', click: () => win.webContents.send('action', 'feed') },
    { label: 'Spielen', click: () => win.webContents.send('action', 'play') },
    { label: 'Streicheln', click: () => win.webContents.send('action', 'pet') },
    { type: 'separator' },
    {
      label: 'Verstecken/Anzeigen',
      click: () => (win.isVisible() ? win.hide() : win.show()),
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
