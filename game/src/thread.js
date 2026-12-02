// The thread: Wordloom's one resource. Every letter woven costs a
// stitch; a long word knots the thread and pays its stitches back;
// a word with the golden letter pays back extra; a word that is not
// a word frays the thread further. All of it is pure arithmetic here
// so the game, the tests and the autopilot agree exactly.

import { FRAY_COST, GOLD_REFUND, KNOT_LEN, wordPoints } from './config.js';

/**
 * Settle one submitted word.
 * `word` is the woven letters, `golden` the round's golden letter,
 * `thread` the stitches left, `valid` whether the word is in the book.
 * Returns { thread, points, refund, note } where note names what happened:
 * 'knot' (long word, stitches back), 'gold' (golden letter, double points),
 * 'fray' (not a word), or 'woven' (a plain good word).
 */
export function settleWord(word, golden, thread, valid) {
  const len = word.length;
  const hasGold = word.toUpperCase().includes(String(golden).toUpperCase());
  if (!valid) {
    return {
      thread: thread - len - FRAY_COST,
      points: 0,
      refund: 0,
      note: 'fray',
    };
  }
  let refund = 0;
  let note = 'woven';
  if (len >= KNOT_LEN) {
    refund += len;
    note = 'knot';
  }
  if (hasGold) {
    refund += GOLD_REFUND;
    note = note === 'knot' ? 'knot-gold' : 'gold';
  }
  return {
    thread: thread - len + refund,
    points: wordPoints(len, hasGold),
    refund,
    note,
  };
}

/** Stitches one more woven letter costs: always one, whatever the word. */
export function stitchCost() {
  return 1;
}
