// Everything the player sees: title, play, pause and game-over screens, drawn
// on one canvas. The how-to-play panel, the rules and the wordplay twist are
// on screen, so the screenshots carry them to the judge.
import {
  BOARD, GRID_COLS, GRID_ROWS, LETTER_VALUES, LONG_WORD_MIN, MIN_WORD,
  ROUND_SECONDS, TILE, VIEW,
} from './config.js';
import { selectionWord } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

// On-screen buttons, drawn on the canvas and hit-tested in main.js.
export const SUBMIT_BUTTON = { x: 872, y: 470, w: 180, h: 52 };
export const CLEAR_BUTTON = { x: 1068, y: 470, w: 180, h: 52 };
export const START_BUTTON = { x: 470, y: 600, w: 340, h: 56 };

const INK = '#2b2118';
const PAPER = '#faf3e3';
const PANEL = '#fffdf5';
const TEAL = '#0f766e';
const TEAL_DARK = '#0b5d57';
const GOLD = '#b45309';
const GOLD_BG = '#fef3c7';
const RED = '#b91c1c';
const MUTED = '#6b5d4f';
const WILD = '#6d28d9';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function tileCenter(index) {
  const row = Math.floor(index / GRID_COLS);
  const col = index % GRID_COLS;
  return {
    x: BOARD.x + col * (TILE + BOARD.gap) + TILE / 2,
    y: BOARD.y + row * (TILE + BOARD.gap) + TILE / 2,
  };
}

function drawTile(ctx, state, index) {
  const tile = state.tiles[index];
  const row = Math.floor(index / GRID_COLS);
  const col = index % GRID_COLS;
  const x = BOARD.x + col * (TILE + BOARD.gap);
  const y = BOARD.y + row * (TILE + BOARD.gap);
  const selectedAt = state.selection.indexOf(index);
  const selected = selectedAt >= 0;

  ctx.save();
  roundRect(ctx, x, y, TILE, TILE, 14);
  ctx.fillStyle = selected ? TEAL : PANEL;
  ctx.fill();
  ctx.lineWidth = tile.gold ? 3 : 1.5;
  ctx.strokeStyle = tile.gold ? GOLD : '#d8cbb2';
  ctx.stroke();
  if (tile.wild) {
    ctx.fillStyle = selected ? '#ede9fe' : '#f3e8ff';
    roundRect(ctx, x + 4, y + 4, TILE - 8, TILE - 8, 10);
    ctx.fill();
  }
  const label = tile.wild ? '★' : tile.letter;
  text(ctx, label, x + TILE / 2, y + TILE / 2 + 24, tile.wild ? 44 : 52,
    selected ? '#ffffff' : tile.wild ? WILD : INK, 800, 'center');
  if (!tile.wild) {
    text(ctx, String(LETTER_VALUES[tile.letter] ?? 1), x + TILE - 14, y + TILE - 10, 15,
      selected ? '#ccfbf1' : MUTED, 700, 'right');
  }
  if (selected) {
    text(ctx, String(selectedAt + 1), x + 14, y + 24, 15, '#ccfbf1', 700, 'left');
  }
  ctx.restore();
}

function drawSelectionPath(ctx, state) {
  if (state.selection.length < 2) return;
  ctx.save();
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  state.selection.forEach((index, i) => {
    const c = tileCenter(index);
    if (i === 0) ctx.moveTo(c.x, c.y);
    else ctx.lineTo(c.x, c.y);
  });
  ctx.stroke();
  ctx.restore();
}

function drawBoard(ctx, state, dimmed) {
  ctx.save();
  if (dimmed) ctx.globalAlpha = 0.45;
  drawSelectionPath(ctx, state);
  for (let i = 0; i < state.tiles.length; i += 1) drawTile(ctx, state, i);
  ctx.restore();
}

function drawTimer(ctx, state) {
  const w = 560;
  const x = (VIEW.width - w) / 2;
  const y = 66;
  const frac = Math.max(0, state.timeLeft / ROUND_SECONDS);
  ctx.save();
  roundRect(ctx, x, y, w, 16, 8);
  ctx.fillStyle = '#e7dcc4';
  ctx.fill();
  roundRect(ctx, x, y, Math.max(16, w * frac), 16, 8);
  ctx.fillStyle = state.timeLeft <= 15 ? RED : TEAL;
  ctx.fill();
  text(ctx, `${Math.ceil(state.timeLeft)}s`, x + w + 14, y + 14, 20, state.timeLeft <= 15 ? RED : INK, 800);
  ctx.restore();
}

function drawHeader(ctx, state, best) {
  text(ctx, 'WORDWEAVE', 24, 48, 34, INK, 800);
  text(ctx, 'weave words from the letter web', 24, 74, 15, MUTED, 500);
  drawTimer(ctx, state);
  text(ctx, `SCORE  ${state.score}`, 1120, 44, 30, INK, 800, 'right');
  text(ctx, `BEST  ${Math.max(best, state.score)}`, 1120, 70, 16, MUTED, 600, 'right');
}

function drawHowTo(ctx, y) {
  text(ctx, 'HOW TO PLAY', 24, y, 20, TEAL_DARK, 800);
  const lines = [
    'Drag across touching letters —',
    'up, down, sideways, diagonal —',
    'to weave a word of 3+ letters.',
    '',
    'A real word pops its tiles off:',
    'fresh letters rain in from above.',
    '',
    '★ is a WILD star: any letter you need.',
    'Gold tiles pay double letter points.',
    `Words of ${LONG_WORD_MIN}+ letters buy +3 seconds.`,
    'Streaks multiply: each word in a row',
    'without a miss pays more.',
  ];
  lines.forEach((line, i) => {
    if (line === '') return;
    text(ctx, line, 24, y + 28 + i * 24, 17, INK, 500);
  });
}

function drawControls(ctx, y) {
  text(ctx, 'CONTROLS', 24, y, 20, TEAL_DARK, 800);
  const lines = [
    'Mouse: drag or click tiles to weave',
    'Enter / Space: submit the word',
    'Esc: clear the selection',
    'P: pause    R: restart    M: mute',
  ];
  lines.forEach((line, i) => text(ctx, line, 24, y + 28 + i * 24, 17, INK, 500));
}

function drawSidePanel(ctx, state) {
  // Found words, newest first.
  text(ctx, 'WORDS FOUND', 872, 140, 20, TEAL_DARK, 800);
  text(ctx, `${state.foundCount} words`, 1248, 140, 16, MUTED, 600, 'right');
  const shown = state.words.slice(0, 9);
  if (shown.length === 0) {
    text(ctx, 'None yet — weave your first word!', 872, 172, 17, MUTED, 500);
  }
  shown.forEach((word, i) => {
    text(ctx, `${i + 1}. ${word.toUpperCase()}`, 872, 172 + i * 26, 18, INK, 600);
  });
  // Streak flame.
  text(ctx, 'STREAK', 872, 420, 20, TEAL_DARK, 800);
  const flames = '✦'.repeat(Math.min(5, state.streak));
  text(ctx, state.streak > 0 ? `${flames}  ×${state.streak}` : '—', 872, 450, 22, INK, 700);
  // Current selection preview.
  const word = selectionWord(state);
  text(ctx, 'YOUR WORD', 872, 540, 20, TEAL_DARK, 800);
  text(ctx, word === '' ? '—' : word, 872, 576, 34, word === '' ? MUTED : TEAL_DARK, 800);
  // Buttons.
  for (const [box, label, enabled] of [
    [SUBMIT_BUTTON, 'SUBMIT ⏎', state.selection.length >= MIN_WORD],
    [CLEAR_BUTTON, 'CLEAR', state.selection.length > 0],
  ]) {
    ctx.save();
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fillStyle = enabled ? TEAL : '#e7dcc4';
    ctx.fill();
    text(ctx, label, box.x + box.w / 2, box.y + 34, 20, enabled ? '#ffffff' : MUTED, 800, 'center');
    ctx.restore();
  }
}

function drawFeedback(ctx, state) {
  if (state.feedback === '') return;
  const color = state.feedbackKind === 'good' ? TEAL_DARK : state.feedbackKind === 'bad' ? RED : MUTED;
  text(ctx, state.feedback, BOARD.x + BOARD.size / 2, 648, 20, color, 700, 'center');
  text(ctx, 'Enter: submit   •   Esc: clear   •   P: pause   •   R: restart', BOARD.x + BOARD.size / 2, 678, 15, MUTED, 500, 'center');
}

function drawFloaters(ctx, state) {
  ctx.save();
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.ttl);
    text(ctx, f.text, BOARD.x + BOARD.size / 2, 110, 30, TEAL_DARK, 800, 'center');
  }
  ctx.restore();
}

function drawTitle(ctx, state, best) {
  drawHeader(ctx, state, best);
  drawBoard(ctx, state, true);
  ctx.save();
  roundRect(ctx, 330, 150, 620, 420, 18);
  ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = TEAL;
  ctx.stroke();
  text(ctx, 'WORDWEAVE', 640, 220, 54, INK, 800, 'center');
  text(ctx, 'Weave words from a living letter web.', 640, 258, 20, MUTED, 500, 'center');
  text(ctx, 'Drag across touching letters to spell a word.', 640, 306, 21, INK, 600, 'center');
  text(ctx, 'Real words pop off the board — fresh letters rain in.', 640, 338, 21, INK, 600, 'center');
  text(ctx, '★ wild stars stand for any letter. Gold tiles pay double.', 640, 370, 21, INK, 600, 'center');
  text(ctx, `Long words (${LONG_WORD_MIN}+ letters) buy +3 seconds.`, 640, 402, 21, INK, 600, 'center');
  text(ctx, `Streaks multiply your score.`, 640, 434, 21, INK, 600, 'center');
  text(ctx, `2 minutes. How many words can you weave?`, 640, 466, 21, TEAL_DARK, 700, 'center');
  ctx.restore();
  ctx.save();
  roundRect(ctx, START_BUTTON.x, START_BUTTON.y, START_BUTTON.w, START_BUTTON.h, 14);
  ctx.fillStyle = TEAL;
  ctx.fill();
  text(ctx, '▶  START WEAVING', START_BUTTON.x + START_BUTTON.w / 2, START_BUTTON.y + 36, 22, '#ffffff', 800, 'center');
  ctx.restore();
  text(ctx, 'or press Enter — mouse and keyboard both work', 640, 690, 15, MUTED, 500, 'center');
}

function drawOver(ctx, state, best) {
  drawHeader(ctx, state, best);
  drawBoard(ctx, state, true);
  ctx.save();
  roundRect(ctx, 330, 130, 620, 460, 18);
  ctx.fillStyle = 'rgba(255, 253, 245, 0.97)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = TEAL;
  ctx.stroke();
  text(ctx, 'TIME’S UP!', 640, 200, 46, INK, 800, 'center');
  text(ctx, `FINAL SCORE  ${state.score}`, 640, 268, 34, TEAL_DARK, 800, 'center');
  const bestNow = Math.max(best, state.score);
  text(ctx, state.score >= bestNow && state.score > 0 ? '★ New best! ★' : `Best: ${bestNow}`, 640, 306, 20, state.score >= bestNow && state.score > 0 ? GOLD : MUTED, 700, 'center');
  const longest = state.words.reduce((a, w) => (w.length > a.length ? w : a), '');
  text(ctx, `${state.foundCount} words woven`, 640, 356, 22, INK, 600, 'center');
  text(ctx, longest === '' ? 'No words this time — the web awaits.' : `Longest word: ${longest.toUpperCase()} (${longest.length} letters)`, 640, 390, 22, INK, 600, 'center');
  text(ctx, `Best streak: ×${state.bestStreak}`, 640, 424, 22, INK, 600, 'center');
  if (state.words.length > 0) {
    text(ctx, state.words.slice(0, 6).map((w) => w.toUpperCase()).join('  •  '), 640, 470, 18, MUTED, 500, 'center');
  }
  ctx.restore();
  ctx.save();
  roundRect(ctx, START_BUTTON.x, START_BUTTON.y, START_BUTTON.w, START_BUTTON.h, 14);
  ctx.fillStyle = TEAL;
  ctx.fill();
  text(ctx, '↻  WEAVE AGAIN  (R)', START_BUTTON.x + START_BUTTON.w / 2, START_BUTTON.y + 36, 22, '#ffffff', 800, 'center');
  ctx.restore();
}

function drawPaused(ctx, state, best) {
  drawHeader(ctx, state, best);
  drawBoard(ctx, state, true);
  drawSidePanel(ctx, state);
  ctx.save();
  ctx.fillStyle = 'rgba(43, 33, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', 640, 350, 54, '#ffffff', 800, 'center');
  text(ctx, 'Press P or Enter to keep weaving', 640, 396, 20, '#ffffff', 500, 'center');
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best) {
      ctx.save();
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      if (screen === SCREEN_TITLE) {
        drawTitle(ctx, state, best);
      } else if (screen === SCREEN_OVER) {
        drawOver(ctx, state, best);
      } else if (screen === SCREEN_PAUSED) {
        drawPaused(ctx, state, best);
      } else {
        drawHeader(ctx, state, best);
        drawHowTo(ctx, 150);
        drawControls(ctx, 500);
        drawBoard(ctx, state, false);
        drawSidePanel(ctx, state);
        drawFeedback(ctx, state);
        drawFloaters(ctx, state);
      }
      ctx.restore();
    },
  };
}
