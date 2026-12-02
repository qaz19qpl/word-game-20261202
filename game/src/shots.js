// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh board for a fixed stretch, steered by a simple
// autopilot (find the longest word the board holds, weave it, submit, repeat),
// so every frame is what a short game really looks like and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { findWord } from './grid.js';
import { EVENT_OVER, selectTile, stepWorld, submitSelection } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 55;
const END_LIMIT_SECONDS = 600;

/** Play the autopilot in quarter-second chunks: find a word, weave it, submit, then let the clock run. */
function autoplay(state, random, seconds) {
  const CHUNK = 0.25;
  let elapsed = 0;
  while (elapsed < seconds) {
    const found = findWord(state.tiles, random, state.found);
    if (found !== null) {
      for (const index of found.path) selectTile(state, index);
      submitSelection(state, random);
    }
    const step = Math.min(CHUNK, seconds - elapsed);
    if (stepWorld(state, step) & EVENT_OVER) break;
    elapsed += step;
  }
}

/**
 * Set `state` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, state, random) {
  if (name !== 'play' && name !== 'end') {
    // Title scene: a fresh board with one word half-woven, so the cover shows
    // the twist at a glance.
    const found = findWord(state.tiles, random);
    if (found !== null) {
      for (let i = 0; i < Math.min(3, found.path.length); i += 1) selectTile(state, found.path[i]);
    }
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    autoplay(state, random, PLAY_SECONDS);
    // Leave one word half-woven so the frame shows a selection in progress.
    // Prefer a word not found yet; fall back to any word, then to the top row.
    const found = findWord(state.tiles, random, state.found)
      ?? findWord(state.tiles, random);
    if (found !== null) {
      for (let i = 0; i < Math.min(3, found.path.length); i += 1) selectTile(state, found.path[i]);
    } else {
      for (let i = 0; i < 3; i += 1) selectTile(state, i);
    }
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  // End scene: play to the end of the round.
  autoplay(state, random, END_LIMIT_SECONDS);
  return { screen: SCREEN_OVER };
}
