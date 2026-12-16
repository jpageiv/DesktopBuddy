// System tray icon and its right-click menu.

const { Tray, Menu, nativeImage } = require('electron');
const path = require('path');

function createTray(actions) {
  const icon = nativeImage.createFromPath(
    path.join(__dirname, '..', '..', 'assets', 'tray-icon.png')
  );
  const tray = new Tray(icon);
  tray.setToolTip('Claude Task Buddy');

  const rebuild = () => {
    const menu = Menu.buildFromTemplate([
      { label: 'Claude Task Buddy', enabled: false },
      { type: 'separator' },
      {
        label: 'Pause',
        type: 'checkbox',
        checked: actions.isPaused(),
        click: () => { actions.togglePause(); rebuild(); },
      },
      {
        label: actions.isVisible() ? 'Hide' : 'Show',
        click: () => { actions.toggleVisible(); rebuild(); },
      },
      { type: 'separator' },
      { label: 'Test alert', click: () => { actions.testAlert(); rebuild(); } },
      { type: 'separator' },
      { label: 'Quit', click: () => actions.quit() },
    ]);
    tray.setContextMenu(menu);
  };

  rebuild();
  // Left-click also opens the menu (Windows only shows it on right-click by default).
  tray.on('click', () => tray.popUpContextMenu());
  return tray;
}

module.exports = { createTray };
