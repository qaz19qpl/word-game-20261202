// WORDWEAVE's tuning: one place for every number the rules use, so a balance
// change is a one-line edit and the renderer, world and shots all agree.
export const STEP = 1 / 60;
export const BEST_KEY = 'wordweave-best';

export const GRID_ROWS = 5;
export const GRID_COLS = 5;
export const MIN_WORD = 3;
export const MAX_WORD = 8;
export const ROUND_SECONDS = 120;
export const LONG_WORD_SECONDS = 3; // a word of 6+ letters buys this much time
export const LONG_WORD_MIN = 6;
export const WILD_CHANCE = 0.04; // a fresh tile is a wild star this often
export const GOLD_CHANCE = 0.10; // a fresh tile is a gold (double points) tile
export const REFILL_MS = 160; // stagger between falling replacement tiles

// Canvas and board geometry (the page is fixed at 1280 x 720).
export const VIEW = { width: 1280, height: 720 };
export const BOARD = { x: 330, y: 118, size: 480, gap: 8 };
export const TILE = (BOARD.size - BOARD.gap * (GRID_COLS - 1)) / GRID_COLS;

// Scrabble-like letter values; Q and Z are rare on the board, so they pay.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// Bag frequencies for fresh tiles: common letters show up most, so the board
// almost always holds a word, and rare letters feel like a lucky draw.
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';
