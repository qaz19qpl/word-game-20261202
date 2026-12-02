// The round: score, timer, streak, the words already found, and what a
// submitted selection is worth. Pure logic — no canvas, no input — so the
// autopilot in shots.js plays by exactly the same rules as a person.
import {
  GOLD_CHANCE, GRID_COLS, GRID_ROWS, LETTER_VALUES, LONG_WORD_MIN,
  LONG_WORD_SECONDS, MAX_WORD, MIN_WORD, ROUND_SECONDS, WILD_CHANCE,
} from './config.js';
import { createGrid, findWord, pathLetters, refill } from './grid.js';
import { isWord, matchesWild } from './words.js';

export const EVENT_NONE = 0;
export const EVENT_WORD = 1; // a word was accepted
export const EVENT_BAD = 2; // a word was refused
export const EVENT_OVER = 4; // the timer ran out

/** A fresh round from a seeded random source. */
export function createWorld(random) {
  const state = {
    tiles: createGrid(random),
    score: 0,
    best: 0,
    streak: 0,
    bestStreak: 0,
    timeLeft: ROUND_SECONDS,
    words: [], // found words, newest first
    found: new Set(),
    foundCount: 0,
    selection: [], // tile indexes, in order
    feedback: '', // the line under the board: what just happened
    feedbackKind: '', // '', 'good' or 'bad'
    floaters: [], // { text, x, y, ttl } score popups over the board
    timeBonus: 0, // seconds added by the last long word, shown as a popup
    over: false,
    reshuffles: 0,
  };
  ensurePlayable(state, random);
  return state;
}

/** The word the current selection spells (wild tiles read as ★). */
export function selectionWord(state) {
  return state.selection
    .map((i) => (state.tiles[i].wild ? '★' : state.tiles[i].letter))
    .join('');
}

/** Points for a word on this board: letter values, gold doubles, length and streak. */
export function scoreWord(state, word, path) {
  let base = 0;
  for (let i = 0; i < path.length; i += 1) {
    const tile = state.tiles[path[i]];
    const value = tile.wild ? 2 : (LETTER_VALUES[tile.letter] ?? 1);
    base += tile.gold ? value * 2 : value;
  }
  base += Math.max(0, word.length - 2) * 2; // longer words pay for their letters
  const streak = state.streak + 1;
  const mult = Math.min(3, 1 + 0.25 * (streak - 1));
  return { points: Math.round(base * mult), mult, streak };
}

/**
 * Submit the current selection. Returns an event flag. A word counts when it
 * is in the dictionary (a wild star stands for any letter), is long enough,
 * and has not been found yet this round; otherwise the streak resets.
 */
export function submitSelection(state, random) {
  const path = [...state.selection];
  const spelled = path.map((i) => (state.tiles[i].wild ? '★' : state.tiles[i].letter)).join('');
  state.selection = [];
  if (path.length < MIN_WORD) {
    state.feedback = `Too short — words need ${MIN_WORD} letters or more.`;
    state.feedbackKind = 'bad';
    state.streak = 0;
    return EVENT_BAD;
  }
  if (path.length > MAX_WORD) {
    state.feedback = `Too long — words cap at ${MAX_WORD} letters.`;
    state.feedbackKind = 'bad';
    state.streak = 0;
    return EVENT_BAD;
  }
  const letters = pathLetters(state.tiles, path);
  const hasWild = letters.includes(null);
  let word = null;
  if (hasWild) word = matchesWild(letters);
  else {
    const spelled = letters.join('');
    if (isWord(spelled)) word = spelled;
  }
  if (word === null) {
    state.feedback = `“${spelled}” is not a word — streak lost.`;
    state.feedbackKind = 'bad';
    state.streak = 0;
    return EVENT_BAD;
  }
  if (state.found.has(word)) {
    state.feedback = `“${word.toUpperCase()}” already found — try another.`;
    state.feedbackKind = 'bad';
    state.streak = 0;
    return EVENT_BAD;
  }
  const { points, mult, streak } = scoreWord(state, word, path);
  state.streak = streak;
  state.bestStreak = Math.max(state.bestStreak, streak);
  state.score += points;
  state.found.add(word);
  state.words.unshift(word);
  state.foundCount += 1;
  let bonus = 0;
  if (word.length >= LONG_WORD_MIN) {
    bonus = LONG_WORD_SECONDS;
    state.timeLeft = Math.min(ROUND_SECONDS, state.timeLeft + bonus);
  }
  state.timeBonus = bonus;
  state.floaters.push({ text: `+${points}`, ttl: 1.1 });
  state.feedback = mult > 1
    ? `“${word.toUpperCase()}” +${points} — streak ×${mult.toFixed(2).replace(/\.?0+$/, '')}!`
    : `“${word.toUpperCase()}” +${points}!`;
  if (bonus > 0) state.feedback += ` +${bonus}s`;
  state.feedbackKind = 'good';
  const cleared = new Set(path);
  state.tiles = refill(state.tiles, cleared, random);
  for (const tile of state.tiles) tile.fresh = false;
  ensurePlayable(state, random);
  return EVENT_WORD;
}

/** Add a tile to the selection (tap or drag onto it). Never pops: a drag that
 * lingers over the tail tile must not undo it. Taps undo via undoTail. */
export function selectTile(state, index) {
  const at = state.selection.indexOf(index);
  if (at >= 0) return; // already in the word: ignore
  if (state.selection.length >= MAX_WORD) return;
  if (state.selection.length > 0) {
    const last = state.selection[state.selection.length - 1];
    const lr = Math.floor(last / GRID_COLS);
    const lc = last % GRID_COLS;
    const r = Math.floor(index / GRID_COLS);
    const c = index % GRID_COLS;
    if (Math.abs(r - lr) > 1 || Math.abs(c - lc) > 1) return; // must touch the tail
  }
  state.selection.push(index);
}

/** A tap on the tail tile steps the selection back one tile. */
export function undoTail(state, index) {
  if (state.selection.length > 0 && state.selection[state.selection.length - 1] === index) {
    state.selection.pop();
    return true;
  }
  return false;
}

/** Advance the round by dt seconds; returns EVENT_OVER when time runs out. */
export function stepWorld(state, dt) {
  if (state.over) return EVENT_NONE;
  state.timeLeft -= dt;
  for (const f of state.floaters) f.ttl -= dt;
  state.floaters = state.floaters.filter((f) => f.ttl > 0);
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.over = true;
    return EVENT_OVER;
  }
  return EVENT_NONE;
}

/** Reset for a new round, keeping the best score. */
export function resetWorld(state, random) {
  const best = Math.max(state.best, state.score);
  const fresh = createWorld(random);
  fresh.best = best;
  Object.assign(state, fresh);
}

/** If no dictionary word fits the board, deal fresh letters (never a dead board). */
function ensurePlayable(state, random) {
  let guard = 0;
  while (findWord(state.tiles, random) === null && guard < 8) {
    state.tiles = createGrid(random);
    state.reshuffles += 1;
    guard += 1;
  }
  if (guard > 0) state.feedback = 'No words on the board — fresh letters dealt.';
}

// Re-exported so the renderer and shots can read the tuning in one place.
export { GOLD_CHANCE, GRID_COLS, GRID_ROWS, WILD_CHANCE };
