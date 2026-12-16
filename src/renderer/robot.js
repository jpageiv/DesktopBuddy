// The robot's brain: wanders along the bottom of the screen, idles,
// and walks out to deliver alerts in a speech bubble.

(() => {
  const buddyEl = document.getElementById('buddy');
  const bubbleEl = document.getElementById('bubble');
  // window.buddyApi comes from preload.js. The fallback lets this page open in a normal browser for testing.
  const bridge = window.buddyApi || { setClickable() {}, onPause() {}, onAlert() {} };

  const ROBOT_WIDTH = 90;
  const WALK_SPEED = 70;        // pixels per second
  const ALERT_SPEED = 160;      // hurries when it has news
  const BUBBLE_SECONDS = 8;     // how long the speech bubble stays up

  let x = Math.random() * Math.max(0, window.innerWidth - ROBOT_WIDTH);
  let targetX = x;
  let state = 'idle';           // 'idle' | 'walking' | 'alert-walk' | 'talking'
  let stateUntil = 0;           // when the current idle/talking state ends (ms)
  let paused = false;
  let pendingAlert = null;
  const alertQueue = [];

  const now = () => performance.now();
  const rand = (min, max) => min + Math.random() * (max - min);
  const maxX = () => Math.max(0, window.innerWidth - ROBOT_WIDTH);

  // ---------- drawing ----------
  function setLook(look) {
    buddyEl.classList.remove('idle', 'walking', 'talking');
    buddyEl.classList.add(look);
  }

  function face(direction) {
    buddyEl.classList.toggle('face-left', direction < 0);
  }

  function draw() {
    buddyEl.style.transform = `translateX(${Math.round(x)}px)`;
  }

  // ---------- states ----------
  function goIdle() {
    state = 'idle';
    stateUntil = now() + rand(2000, 6000);
    setLook('idle');
  }

  function goWalk() {
    // Pick a spot at least 120px away so the walk is worth watching.
    const width = maxX();
    let next = rand(0, width);
    if (Math.abs(next - x) < 120) next = x < width / 2 ? Math.min(width, x + rand(120, 400)) : Math.max(0, x - rand(120, 400));
    targetX = next;
    state = 'walking';
    face(targetX - x);
    setLook('walking');
  }

  function startAlert(alert) {
    pendingAlert = alert;
    hideBubble();
    // Walk out toward the middle of the screen to deliver the news.
    targetX = maxX() / 2 + rand(-60, 60);
    state = 'alert-walk';
    face(targetX - x);
    setLook('walking');
  }

  function talk(alert) {
    state = 'talking';
    stateUntil = now() + BUBBLE_SECONDS * 1000;
    setLook('talking');
    showBubble(messageFor(alert));
  }

  function messageFor(alert) {
    const t = alert.task || {};
    if (alert.kind === 'task-created') return { title: 'New scheduled task:', text: `${t.name} - ${t.schedule}` };
    if (alert.kind === 'task-ran')     return { title: 'Task ran:', text: `${t.name}` };
    return { title: '', text: String(alert.message || '') };
  }

  // ---------- speech bubble ----------
  function showBubble({ title, text }) {
    bubbleEl.textContent = '';
    if (title) {
      const strong = document.createElement('span');
      strong.className = 'title';
      strong.textContent = title;
      bubbleEl.appendChild(strong);
    }
    bubbleEl.appendChild(document.createTextNode(text));
    bubbleEl.hidden = false;
  }

  function hideBubble() {
    bubbleEl.hidden = true;
  }

  // ---------- main loop ----------
  let last = now();
  function tick() {
    const t = now();
    const dt = Math.min(0.1, (t - last) / 1000); // seconds since last frame
    last = t;

    if (state === 'walking' || state === 'alert-walk') {
      const speed = state === 'alert-walk' ? ALERT_SPEED : WALK_SPEED;
      const step = speed * dt;
      const dist = targetX - x;
      if (Math.abs(dist) <= step) {
        x = targetX;
        if (state === 'alert-walk') talk(pendingAlert);
        else goIdle();
      } else {
        x += Math.sign(dist) * step;
      }
    } else if (state === 'talking' && t >= stateUntil) {
      hideBubble();
      if (alertQueue.length) startAlert(alertQueue.shift());
      else goIdle();
    } else if (state === 'idle' && alertQueue.length) {
      startAlert(alertQueue.shift());
    } else if (state === 'idle' && !paused && t >= stateUntil) {
      goWalk();
    }

    // Stay on screen if the window size changes.
    x = Math.min(Math.max(0, x), maxX());
    draw();
    requestAnimationFrame(tick);
  }

  // ---------- click-through ----------
  // The window ignores the mouse except when the pointer is over the robot or bubble.
  let clickable = false;
  function setClickable(value) {
    if (value === clickable) return;
    clickable = value;
    bridge.setClickable(value);
  }
  document.addEventListener('mousemove', (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    setClickable(!!el && buddyEl.contains(el));
  });
  document.addEventListener('mouseleave', () => setClickable(false));

  // Click the robot: dismiss the bubble, or give a little hop.
  buddyEl.addEventListener('click', () => {
    if (state === 'talking') {
      stateUntil = 0; // ends talking on the next frame
      return;
    }
    if (state === 'idle') {
      setLook('talking'); // reuse the hop animation
      setTimeout(() => { if (state === 'idle') setLook('idle'); }, 1200);
    }
  });

  // ---------- messages from the main process ----------
  bridge.onPause((isPaused) => {
    paused = isPaused;
    buddyEl.classList.toggle('paused', paused);
    if (paused && state === 'walking') goIdle(); // stop where it stands
    if (!paused && state === 'idle') stateUntil = now() + 800;
  });

  bridge.onAlert((alert) => {
    // Alerts still come through while paused: the robot walks out, talks, then rests again.
    if (state === 'alert-walk' || state === 'talking') alertQueue.push(alert);
    else startAlert(alert);
  });

  // For testing in a regular browser console: buddyTest()
  window.buddyTest = () => startAlert({
    kind: 'task-created',
    task: { name: 'Test task', schedule: 'Daily at 9:00 AM' },
  });

  draw();
  goIdle();
  requestAnimationFrame(tick);
})();
