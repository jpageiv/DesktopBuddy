// The safe bridge between the page and the main process.
// The page can only use the functions listed here.

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('buddyApi', {
  setClickable: (clickable) => ipcRenderer.send('buddy:set-clickable', !!clickable),
  onPause: (fn) => ipcRenderer.on('buddy:pause', (_e, paused) => fn(paused)),
  onAlert: (fn) => ipcRenderer.on('buddy:alert', (_e, alert) => fn(alert)),
});
