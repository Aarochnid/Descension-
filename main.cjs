const { app, BrowserWindow, Menu } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

// Let the game's sound start without waiting for a click (the AudioContext is still created on first input).
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

let mainWin = null;

function statePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadWinState() {
  try {
    return JSON.parse(fs.readFileSync(statePath(), 'utf8'));
  } catch (e) {
    return { width: 1280, height: 800, maximized: false, fullScreen: false };
  }
}

function saveWinState(win) {
  if (!win || win.isDestroyed()) return;
  try {
    const bounds = win.isMaximized() || win.isFullScreen() ? loadWinState() : win.getBounds();
    const data = {
      width: bounds.width || 1280,
      height: bounds.height || 800,
      x: bounds.x,
      y: bounds.y,
      maximized: win.isMaximized(),
      fullScreen: win.isFullScreen()
    };
    fs.writeFileSync(statePath(), JSON.stringify(data));
  } catch (e) {}
}

function createWindow() {
  const st = loadWinState();
  const iconPath = path.join(__dirname, 'build', 'icon.ico');
  const win = new BrowserWindow({
    width: st.width || 1280,
    height: st.height || 800,
    x: typeof st.x === 'number' ? st.x : undefined,
    y: typeof st.y === 'number' ? st.y : undefined,
    minWidth: 800,
    minHeight: 520,
    title: 'Descension',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#080405',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  mainWin = win;

  if (st.maximized) win.maximize();
  if (st.fullScreen) win.setFullScreen(true);

  win.on('resize', () => saveWinState(win));
  win.on('move', () => saveWinState(win));
  win.on('close', () => saveWinState(win));

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && (input.key === 'F11' || (input.alt && input.key === 'Enter'))) {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    }
  });

  win.webContents.on('console-message', (event) => {
    if (event.level >= 2) console.error(`[renderer] ${event.message} (${event.sourceId}:${event.lineNumber})`);
  });
  win.webContents.on('render-process-gone', (_event, details) => {
    console.error('[renderer] process exited', details);
  });
  win.webContents.on('did-fail-load', (_event, code, description, url) => {
    console.error(`[renderer] failed to load ${url}: ${description} (${code})`);
  });
  win.loadFile(path.join(__dirname, 'index.html'));
}

app.on('second-instance', () => {
  if (mainWin) {
    if (mainWin.isMinimized()) mainWin.restore();
    mainWin.focus();
  }
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
