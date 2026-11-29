// Keyboard and mouse. Held keys walk and jump, the mouse aims, left click mines, right click places
// and Q binds an anchor. One-shot presses (start, restart, pause, craft, mute) are queued as bit flags
// and taken once by the loop.
export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_CRAFT = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

/** Keys the page must keep for the game (space and arrows would otherwise scroll). */
const SWALLOWED = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, dig: false, place: false };
  let actions = 0;
  let slot = -1;

  /** A pointer event in the canvas, in design-resolution pixels. */
  function toView(event) {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  }

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return; // leave browser shortcuts alone
    if (event.repeat) {
      if (SWALLOWED.has(event.code)) event.preventDefault();
      return;
    }
    if (event.code === 'Enter' || event.code === 'NumpadEnter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    if (event.code === 'KeyQ') actions |= ACTION_CRAFT;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
    if (/^Digit[1-3]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    held.add(event.code);
    if (SWALLOWED.has(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.dig = false;
    mouse.place = false;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', toView);
  canvas.addEventListener('pointerdown', (event) => {
    toView(event);
    if (event.button === 0) {
      mouse.dig = true;
      actions |= ACTION_CONFIRM;
    }
    if (event.button === 2) mouse.place = true;
    event.preventDefault();
  });

  return {
    mouse,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    takeSlot() {
      const taken = slot;
      slot = -1;
      return taken;
    },
    takeClicks() {
      const clicks = { dig: mouse.dig, place: mouse.place };
      mouse.dig = false;
      mouse.place = false;
      return clicks;
    },
    clearClicks() {
      mouse.dig = false;
      mouse.place = false;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
