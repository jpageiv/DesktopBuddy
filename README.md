# Claude Task Buddy

A small robot that lives on your Windows desktop. It wanders along the bottom of the screen,
and it will (soon) tell you when Claude creates a scheduled task and when that task runs.

Personal project, built with [Electron](https://www.electronjs.org/).

## What works so far (milestone 1)

- A see-through, always-on-top window that covers your screen (minus the taskbar).
  Clicks go straight through to whatever is underneath, except on the robot.
- An original robot drawn in SVG. It idles (bobs, blinks, antenna glows) and walks around.
- A tray icon (bottom-right of the taskbar, near the clock) with:
  - **Pause**: the robot stops walking and its eyes dim. Click again to resume.
  - **Hide / Show**: hides or shows the robot.
  - **Test alert**: the robot walks out and says
    "New scheduled task: Test task - Daily at 9:00 AM".
  - **Quit**: closes the app.
- Click the robot to make it hop. Click it while it's talking to close the speech bubble.

## Install (one time)

1. Install **Node.js LTS** from https://nodejs.org (click the big "LTS" button, run the installer,
   accept the defaults).
2. Install **Git** from https://git-scm.com/download/win (accept the defaults) if you don't have it.
3. Open **PowerShell** (press the Windows key, type `powershell`, press Enter).
4. Download the project and its parts:

   ```powershell
   cd $HOME
   git clone https://github.com/jpageiv/DesktopBuddy.git
   cd DesktopBuddy
   git checkout claude/relaxed-ptolemy-l0ll92
   npm install
   ```

   `npm install` takes a minute; it downloads Electron into a `node_modules` folder.

## Run

In PowerShell:

```powershell
cd $HOME\DesktopBuddy
npm start
```

Leave the PowerShell window open while the buddy runs. To stop it, use **Quit** in the tray menu
(or press `Ctrl + C` in PowerShell).

> If you don't see the tray icon, click the small **^** arrow next to the clock. Windows sometimes
> tucks new icons in there. You can drag it out onto the taskbar.

## Project layout

```
DesktopBuddy/
├─ package.json          app name, the "npm start" command, Electron version
├─ assets/tray-icon.png  tray icon (made by scripts/make-icon.js)
├─ scripts/make-icon.js  redraws the tray icon if you want to change it
└─ src/
   ├─ main/              the "behind the scenes" part (Node.js)
   │  ├─ main.js         creates the window, handles click-through, starts the tray
   │  ├─ tray.js         tray icon and menu
   │  └─ taskStore.js    reads %USERPROFILE%\ClaudeBuddy\tasks.json (file watcher goes here next)
   ├─ preload.js         the safe bridge between the two halves
   └─ renderer/          the part you see (HTML/CSS/JS)
      ├─ index.html      the robot drawing (SVG) and speech bubble
      ├─ styles.css      colors and the idle/walk/hop animations
      └─ robot.js        the robot's brain: wandering, alerts, click-through detection
```

## The task file (for the next milestone)

The app creates the folder `%USERPROFILE%\ClaudeBuddy` when it starts
(for example `C:\Users\you\ClaudeBuddy`). The task file will be
`%USERPROFILE%\ClaudeBuddy\tasks.json`: a list with one entry per task:

```json
[
  {
    "id": "task-001",
    "name": "Test task",
    "schedule": "Daily at 9:00 AM",
    "nextRun": "2026-12-17T09:00:00-05:00",
    "createdAt": "2026-12-16T14:00:00-05:00",
    "type": "local",
    "summary": "What the task does",
    "status": "scheduled"
  }
]
```

`type` is `"local"` or `"cloud"`. `src/main/taskStore.js` can already read and check this file
(`readTasks()`). The next step is to fill in `watchTasks()` so a new entry sends a
`task-created` alert to the robot, the same alert the **Test alert** menu item sends today.
