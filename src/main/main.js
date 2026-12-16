// Main process: creates the see-through overlay window and the tray icon.
// Electron runs this file first (see "main" in package.json).

const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const { createTray } = require('./tray');
const taskStore = require('./taskStore');

let win = null;
let tray = null;
let paused = false;

// Only one copy of the buddy should run at a time.
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

function createWindow() {
  const { x, y, width, height } = screen.getPrimaryDisplay().workArea;

  win = new BrowserWindow({
    x, y, width, height,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    focusable: false, // never steal keyboard focus from what you're working on
    backgroundColor: '#00000000',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Stay above normal windows.
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true);

  // Let clicks fall through to the desktop. "forward" still sends mouse-move
  // events to the page so it can tell us when the pointer is over the robot.
  win.setIgnoreMouseEvents(true, { forward: true });

  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  win.once('ready-to-show', () => win.showInactive());
}

// Keep the window matched to the work area if the screen/taskbar changes.
function fitToWorkArea() {
  if (!win) return;
  win.setBounds(screen.getPrimaryDisplay().workArea);
}

// --- Messages from the page (renderer) ---

// The page tells us whether the pointer is over the robot.
ipcMain.on('buddy:set-clickable', (_event, clickable) => {
  if (!win) return;
  if (clickable) win.setIgnoreMouseEvents(false);
  else win.setIgnoreMouseEvents(true, { forward: true });
});

// --- Actions used by the tray menu ---

const actions = {
  isPaused: () => paused,
  isVisible: () => !!win && win.isVisible(),

  togglePause() {
    paused = !paused;
    win?.webContents.send('buddy:pause', paused);
  },

  toggleVisible() {
    if (!win) return;
    if (win.isVisible()) win.hide();
    else win.showInactive();
  },

  testAlert() {
    if (!win) return;
    if (!win.isVisible()) win.showInactive();
    // A fake task shaped exactly like an entry in tasks.json.
    const task = taskStore.makeTestTask();
    win.webContents.send('buddy:alert', { kind: 'task-created', task });
  },

  quit() {
    app.quit();
  },
};

app.whenReady().then(() => {
  createWindow();
  tray = createTray(actions);

  screen.on('display-metrics-changed', fitToWorkArea);
  screen.on('display-added', fitToWorkArea);
  screen.on('display-removed', fitToWorkArea);

  // Make sure %USERPROFILE%\ClaudeBuddy exists so the next milestone's
  // file watcher has somewhere to look. (Does not create tasks.json.)
  taskStore.ensureFolder();
});

// A tray app keeps running with no normal windows; quit only from the menu.
app.on('window-all-closed', () => {});
