// The letter board: a 5x5 grid dealt from English letter frequencies,
// the round's golden letter, and the path search that finds the words a
// board actually holds (the autopilot and the playability check use it).

import { BOARD, LETTER_FREQ, MIN_WORD } from './config.js';
import { WORD_SET } from './words.js';
import { createRandom } from './random.js';

export const CELLS = BOARD.cols * BOARD.rows;

/** Row and column of a cell index. */
export function cellRow(i) {
  return Math.floor(i / BOARD.cols);
}
export function cellCol(i) {
  return i % BOARD.cols;
}

/** The cells next to `i`, including diagonals, in board order. */
export function neighbours(i) {
  const r = cellRow(i);
  const c = cellCol(i);
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= BOARD.rows || nc < 0 || nc >= BOARD.cols) continue;
      out.push(nr * BOARD.cols + nc);
    }
  }
  return out;
}

/** Deal a board: 25 letters drawn from the frequency string. */
export function dealBoard(seed) {
  const rng = createRandom(seed);
  const letters = [];
  for (let i = 0; i < CELLS; i += 1) {
    letters.push(LETTER_FREQ[rng.int(LETTER_FREQ.length)]);
  }
  return letters;
}

/** Pick the golden letter for a round: a letter that actually sits on the board. */
export function pickGolden(letters, rng) {
  const common = 'AEIOUSTRNL';
  const onBoard = letters.filter((l) => common.includes(l));
  const pool = onBoard.length > 0 ? onBoard : letters;
  return rng.pick(pool);
}

/**
 * Find words on a board: every dictionary word of 3 to 7 letters that a
 * path through neighbouring cells spells, each cell used at most once.
 * Returns [{ word, path }] with the longest words first. Caps the search
 * so a crowded board cannot run away.
 */
export function findWords(letters, maxWords = 400) {
  const found = [];
  const seen = new Set();
  const prefixes = new Set();
  for (const w of WORD_SET) {
    for (let n = 1; n < w.length; n += 1) prefixes.add(w.slice(0, n));
  }
  const used = new Array(CELLS).fill(false);
  const path = [];
  let word = '';

  function walk(cell) {
    if (found.length >= maxWords) return;
    used[cell] = true;
    path.push(cell);
    // Board letters are upper case; the dictionary is lower case.
    word += letters[cell].toLowerCase();
    if (word.length >= MIN_WORD && WORD_SET.has(word) && !seen.has(word)) {
      seen.add(word);
      found.push({ word, path: path.slice() });
    }
    if (word.length < 7 && prefixes.has(word)) {
      for (const next of neighbours(cell)) {
        if (!used[next]) walk(next);
      }
    }
    path.pop();
    word = word.slice(0, -1);
    used[cell] = false;
  }

  for (let start = 0; start < CELLS; start += 1) walk(start);
  found.sort((a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word));
  return found;
}

/** Deal a board that holds enough words to play on; try seeds in order. */
export function dealPlayableBoard(seed, minWords = 25) {
  let attempt = seed;
  let best = null;
  for (let tried = 0; tried < 500; tried += 1) {
    const letters = dealBoard(attempt);
    const words = findWords(letters, minWords + 1);
    if (words.length >= minWords) return { letters, words, seed: attempt };
    if (!best || words.length > best.words.length) best = { letters, words, seed: attempt };
    attempt += 1;
  }
  return best;
}
