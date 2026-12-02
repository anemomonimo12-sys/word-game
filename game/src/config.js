// Wordloom tuning: every number and colour in one place.
// The board is a fixed 5x5 grid of letter tiles; the renderer lays it out
// to fit the window, so no rule below depends on the screen size.

export const BOARD = { cols: 5, rows: 5 };

/** A word must be at least this long to count. */
export const MIN_WORD = 3;
/** A word at least this long is a "knot": it refunds its stitches. */
export const KNOT_LEN = 5;

/** Stitches of thread a round starts with. Every woven letter costs one. */
export const THREAD_START = 30;
/** Extra stitches an invalid word frays away, on top of its letters. */
export const FRAY_COST = 2;
/** Extra stitches a word holding the golden letter refunds. */
export const GOLD_REFUND = 2;

/** Points for a word of length n: n squared, doubled with the golden letter. */
export function wordPoints(len, golden) {
  return len * len * (golden ? 2 : 1);
}

/** The three rounds: target score, and the thread each one starts with. */
export const ROUNDS = [
  { target: 120, thread: 30 },
  { target: 160, thread: 30 },
  { target: 200, thread: 30 },
];

/** English letter frequencies (percent, rounded) used to deal the board. */
export const LETTER_FREQ =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

export const PALETTE = {
  backdrop: '#171310',
  felt: '#221a14',
  board: '#2b2118',
  tile: '#f3e6c8',
  tileInk: '#2c2114',
  tileGold: '#f7c948',
  tileUsed: '#8a6d3b',
  thread: '#e07840',
  threadKnot: '#7fb069',
  panel: '#2e241a',
  panelEdge: '#4a3823',
  text: '#f5ead2',
  muted: '#b8a888',
  good: '#8fce6e',
  bad: '#e5534b',
  gold: '#f7c948',
  accent: '#e07840',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_MONO = '"Courier New", ui-monospace, monospace';

/** Where the best total is kept between visits (this browser only). */
export const BEST_KEY = 'wordloom.best';
