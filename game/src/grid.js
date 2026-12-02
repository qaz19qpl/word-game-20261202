// The letter web: a grid of tiles that the world fills, clears and refills.
// A tile is { letter, wild, gold, fresh } — fresh tiles are still falling in,
// which the renderer animates; wild is a star that stands for any letter.
import { GOLD_CHANCE, GRID_COLS, GRID_ROWS, LETTER_BAG, MIN_WORD, WILD_CHANCE } from './config.js';
import { WORDS } from './words.js';

/** One fresh tile from the bag. */
export function freshTile(random) {
  const roll = random.next();
  return {
    letter: LETTER_BAG[random.int(LETTER_BAG.length)],
    wild: roll < WILD_CHANCE,
    gold: roll >= WILD_CHANCE && roll < WILD_CHANCE + GOLD_CHANCE,
    fresh: true,
  };
}

/** A full grid of fresh tiles. */
export function createGrid(random) {
  const tiles = [];
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) tiles.push(freshTile(random));
  }
  return tiles;
}

/** Row/col of a flat index. */
export function rc(index) {
  return { row: Math.floor(index / GRID_COLS), col: index % GRID_COLS };
}

/** True when two tiles touch, including diagonally (Boggle adjacency). */
export function adjacent(a, b) {
  const ra = rc(a);
  const rb = rc(b);
  return Math.abs(ra.row - rb.row) <= 1 && Math.abs(ra.col - rb.col) <= 1 && a !== b;
}

/** The word a path of tile indexes spells; wild tiles read as null. */
export function pathLetters(tiles, path) {
  return path.map((i) => (tiles[i].wild ? null : tiles[i].letter.toLowerCase()));
}

/**
 * Find one playable word on the board: walk every dictionary word as a path
 * over adjacent tiles (depth-first, no tile twice). Returns { word, path } or
 * null. Longest-first, so the autopilot and the playability check find the
 * interesting words before the short ones.
 */
const BY_LENGTH = [...WORDS].filter((w) => w.length >= MIN_WORD).sort((a, b) => b.length - a.length);
export function findWord(tiles, random, exclude = null) {
  const used = new Array(tiles.length).fill(false);
  const path = [];
  function walk(word, at) {
    if (at === word.length) return true;
    for (let i = 0; i < tiles.length; i += 1) {
      if (used[i]) continue;
      const tile = tiles[i];
      if (!tile.wild && tile.letter.toLowerCase() !== word[at]) continue;
      if (path.length > 0 && !adjacent(path[path.length - 1], i)) continue;
      used[i] = true;
      path.push(i);
      if (walk(word, at + 1)) return true;
      path.pop();
      used[i] = false;
    }
    return false;
  }
  for (const word of BY_LENGTH) {
    if (exclude !== null && exclude.has(word)) continue;
    path.length = 0;
    used.fill(false);
    if (walk(word, 0)) return { word, path: [...path] };
  }
  return null;
}

/**
 * Drop fresh tiles into the cleared cells, column by column from the top, so
 * the board refills the way letters rain in: each cleared cell takes the
 * tile above it, and a fresh tile appears at the top of its column.
 */
export function refill(tiles, cleared, random) {
  const next = [...tiles];
  for (let col = 0; col < GRID_COLS; col += 1) {
    const column = [];
    for (let row = GRID_ROWS - 1; row >= 0; row -= 1) {
      const i = row * GRID_COLS + col;
      if (!cleared.has(i)) column.push(next[i]);
    }
    while (column.length < GRID_ROWS) column.push(freshTile(random));
    for (let row = GRID_ROWS - 1; row >= 0; row -= 1) {
      next[row * GRID_COLS + col] = column[GRID_ROWS - 1 - row];
    }
  }
  return next;
}
