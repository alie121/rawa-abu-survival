// input.js — keyboard + mouse, translated into one plain state object.
// WASD/arrows move, Shift sprints, E gathers, Space/click attacks,
// Q toggles crafting, F places a building, 1-4 eat, M mutes.
export function createInput() {
  return {
    keys: { up: false, down: false, left: false, right: false, sprint: false },
    mouse: { x: 0, y: 0, wx: 0, wy: 0, active: false, clicked: false },
    pressed: new Set(),
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

export function bindInput(input, canvas, onAction) {
  window.addEventListener('keydown', (e) => {
    const k = KEYMAP[e.code];
    if (k) { input.keys[k] = true; e.preventDefault(); }
    if (e.repeat) return;
    input.pressed.add(e.code);
    onAction(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const k = KEYMAP[e.code];
    if (k) input.keys[k] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    input.mouse.active = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouse.clicked = true;
    onAction('MouseClick');
    e.preventDefault();
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(input.keys)) input.keys[k] = false;
  });
}

export function consumePress(input, code) {
  if (input.pressed.has(code)) { input.pressed.delete(code); return true; }
  return false;
}
