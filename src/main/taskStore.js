// Everything about the task file lives here, so the file watcher
// (next milestone) can be added in one place.
//
// File: %USERPROFILE%\ClaudeBuddy\tasks.json
// Shape: an array of task objects, e.g.
// [
//   {
//     "id": "task-123",
//     "name": "Test task",
//     "schedule": "Daily at 9:00 AM",
//     "nextRun": "2026-12-17T09:00:00-05:00",
//     "createdAt": "2026-12-16T14:00:00-05:00",
//     "type": "local",            // "local" or "cloud"
//     "summary": "What the task does",
//     "status": "scheduled"
//   }
// ]

const fs = require('fs');
const os = require('os');
const path = require('path');

const TASKS_DIR = path.join(os.homedir(), 'ClaudeBuddy'); // os.homedir() = %USERPROFILE% on Windows
const TASKS_FILE = path.join(TASKS_DIR, 'tasks.json');

const FIELDS = ['id', 'name', 'schedule', 'nextRun', 'createdAt', 'type', 'summary', 'status'];
const TYPES = ['local', 'cloud'];

function ensureFolder() {
  try {
    fs.mkdirSync(TASKS_DIR, { recursive: true });
  } catch (err) {
    console.error('Could not create', TASKS_DIR, err);
  }
}

// Fill in missing fields so the rest of the app can rely on the shape.
function normalizeTask(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const task = {};
  for (const f of FIELDS) task[f] = raw[f] == null ? '' : String(raw[f]);
  if (!task.id) return null;
  if (!TYPES.includes(task.type)) task.type = 'local';
  return task;
}

// Read and parse tasks.json. Returns [] if it doesn't exist or is broken.
function readTasks() {
  let text;
  try {
    text = fs.readFileSync(TASKS_FILE, 'utf8');
  } catch {
    return [];
  }
  try {
    const data = JSON.parse(text.replace(/^\uFEFF/, '')); // strip BOM some Windows editors add
    const list = Array.isArray(data) ? data : Array.isArray(data?.tasks) ? data.tasks : [];
    return list.map(normalizeTask).filter(Boolean);
  } catch (err) {
    console.error('tasks.json is not valid JSON yet:', err.message);
    return [];
  }
}

// The fake task used by the tray's "Test alert".
function makeTestTask() {
  const now = new Date();
  const next = new Date(now);
  next.setHours(9, 0, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  return {
    id: 'test-' + now.getTime(),
    name: 'Test task',
    schedule: 'Daily at 9:00 AM',
    nextRun: next.toISOString(),
    createdAt: now.toISOString(),
    type: 'local',
    summary: 'A pretend task to check that alerts work.',
    status: 'scheduled',
  };
}

// TODO (next milestone): watch TASKS_FILE, compare old vs new lists, and call
// onEvent({ kind: 'task-created', task }) for new ids and
// onEvent({ kind: 'task-ran', task }) when a task's status/lastRun changes.
// main.js will forward those events to the robot on the 'buddy:alert' channel,
// the same way testAlert() does today.
function watchTasks(_onEvent) {
  return () => {}; // returns a "stop watching" function
}

module.exports = {
  TASKS_DIR,
  TASKS_FILE,
  FIELDS,
  ensureFolder,
  normalizeTask,
  readTasks,
  makeTestTask,
  watchTasks,
};
