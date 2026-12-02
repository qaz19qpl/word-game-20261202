// Boot and the one loop: input is read every frame, the round advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and game over.
//
// ?seed=N fixes the board. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  ACTION_CLEAR, ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, ACTION_SUBMIT,
  createInput,
} from './input.js';
import {
  CLEAR_BUTTON, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  START_BUTTON, SUBMIT_BUTTON, createRenderer,
} from './render.js';
import {
  EVENT_BAD, EVENT_OVER, EVENT_WORD, createWorld, resetWorld,
  selectTile, stepWorld, submitSelection, undoTail,
} from './world.js';
import { stageShot } from './shots.js';
import { sound } from './sound.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const state = createWorld(random);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function inBox(p, box) {
  return p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h;
}

function runShot(name) {
  const scene = stageShot(name, state, random);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, state.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each word.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(state, random);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. ${state.timeLeft} seconds. Weave words from the letter web.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    sound.over();
    announce(`Time up. Final score ${state.score}. ${state.foundCount} words woven. Best ${best}.`);
  }

  function submitWord() {
    const before = state.selection.length;
    if (before === 0) return;
    const event = submitSelection(state, random);
    if (event & EVENT_WORD) {
      sound.good();
      announce(state.feedback);
    } else if (event & EVENT_BAD) {
      sound.bad();
      announce(state.feedback);
    }
  }

  const input = createInput(canvas, (tile, isTap) => {
    sound.unlock();
    if (screen !== SCREEN_PLAY) return;
    if (isTap && undoTail(state, tile)) return;
    const before = state.selection.length;
    selectTile(state, tile);
    if (state.selection.length > before) sound.select();
  }, submitWord);

  // Canvas buttons: START on title/over, SUBMIT/CLEAR while playing.
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const p = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (inBox(p, START_BUTTON)) {
        sound.unlock();
        startGame();
      }
    } else if (screen === SCREEN_PLAY) {
      if (inBox(p, SUBMIT_BUTTON)) submitWord();
      else if (inBox(p, CLEAR_BUTTON)) {
        state.selection = [];
        state.feedback = '';
      }
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') {
      const nowMuted = sound.toggleMute();
      announce(nowMuted ? 'Muted.' : 'Sound on.');
    }
  });

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_SUBMIT && screen === SCREEN_PLAY) submitWord();
    else if (actions & ACTION_SUBMIT && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (actions & ACTION_CLEAR && screen === SCREEN_PLAY) {
      state.selection = [];
      state.feedback = '';
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const events = stepWorld(state, STEP);
        accumulator -= STEP;
        if (events & EVENT_OVER) {
          endGame();
          break;
        }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Wordweave. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
