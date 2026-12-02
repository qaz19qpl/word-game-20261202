// Mouse and keyboard: drag across tiles (or click them one by one) to weave a
// word, Enter or the Submit button to send it, Esc to clear the selection,
// R to restart, P to pause. Pointer coordinates are canvas pixels.
import { BOARD, GRID_COLS, GRID_ROWS, TILE, VIEW } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_SUBMIT = 2;
export const ACTION_CLEAR = 4;
export const ACTION_PAUSE = 8;
export const ACTION_RESTART = 16;

/** Which tile, if any, sits under canvas point (x, y). */
export function tileAt(x, y) {
  if (x < BOARD.x || y < BOARD.y) return -1;
  const col = Math.floor((x - BOARD.x) / (TILE + BOARD.gap));
  const row = Math.floor((y - BOARD.y) / (TILE + BOARD.gap));
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return -1;
  const withinX = x - BOARD.x - col * (TILE + BOARD.gap);
  const withinY = y - BOARD.y - row * (TILE + BOARD.gap);
  if (withinX > TILE || withinY > TILE) return -1;
  return row * GRID_COLS + col;
}

export function createInput(canvas, onTile, onSubmit) {
  let actions = 0;
  let dragging = false;

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = point(event);
    const tile = tileAt(p.x, p.y);
    dragging = true;
    if (tile >= 0) onTile(tile, true);
    else actions |= ACTION_CONFIRM; // a click off the board is a confirm
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const p = point(event);
    const tile = tileAt(p.x, p.y);
    if (tile >= 0) onTile(tile, false);
  });
  const stopDrag = () => { dragging = false; };
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);
  canvas.addEventListener('pointerleave', stopDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_SUBMIT;
    else if (event.code === 'Escape') actions |= ACTION_CLEAR;
    else if (event.code === 'KeyP') actions |= ACTION_PAUSE;
    else if (event.code === 'KeyR') actions |= ACTION_RESTART;
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
