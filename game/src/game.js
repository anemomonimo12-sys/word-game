// Wordloom's state: one game is three rounds on three boards. A round
// is won by reaching its target score before the thread runs out; the
// thread pays one stitch per letter of every word sent, knots and the
// golden letter pay stitches back. Nothing here touches the DOM: the
// renderer paints whatever this holds, and the tests play it headless.

import { MIN_WORD, ROUNDS } from './config.js';
import { dealPlayableBoard, neighbours, pickGolden } from './board.js';
import { isWord } from './words.js';
import { settleWord } from './thread.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND = 'round';
export const SCREEN_OVER = 'over';

/** A fresh game on a seed. Starts on the title screen. */
export function createGame(seed) {
  const game = {
    seed,
    round: 0,
    screen: SCREEN_TITLE,
    letters: [],
    golden: 'E',
    thread: ROUNDS[0].thread,
    target: ROUNDS[0].target,
    score: 0,
    total: 0,
    path: [],
    found: [],
    best: null,
    message: '',
    messageKind: '',
    roundWon: false,
    wonGame: false,
    usedWords: new Set(),
  };
  return game;
}

/** Deal the current round's board and golden letter. */
export function dealRound(game) {
  const dealt = dealPlayableBoard(game.seed + game.round * 7919);
  game.letters = dealt.letters;
  game.golden = pickGolden(dealt.letters, createRandom(game.seed + game.round * 104729 + 13));
  game.thread = ROUNDS[game.round].thread;
  game.target = ROUNDS[game.round].target;
  game.score = 0;
  game.path = [];
  game.found = [];
  game.usedWords = new Set();
  game.message = '';
  game.messageKind = '';
  return game;
}

/** Start (or restart) the whole game from the title screen. */
export function startGame(game) {
  game.round = 0;
  game.total = 0;
  game.best = null;
  game.wonGame = false;
  dealRound(game);
  game.screen = SCREEN_PLAY;
  game.message = `Round 1: reach ${game.target} points. Golden letter ${game.golden}.`;
  game.messageKind = 'info';
  return game;
}

/** The word the traced path spells right now (lower case, like the book). */
export function pathWord(game) {
  return game.path.map((i) => game.letters[i].toLowerCase()).join('');
}

/** Can cell `i` join the path? First cell anywhere; later ones adjacent and unused. */
export function canAdd(game, i) {
  if (game.screen !== SCREEN_PLAY) return false;
  if (game.path.includes(i)) return false;
  if (game.path.length === 0) return true;
  return neighbours(game.path[game.path.length - 1]).includes(i);
}

/** Weave cell `i` into the path; returns true when it joined. */
export function addCell(game, i) {
  if (!canAdd(game, i)) return false;
  game.path.push(i);
  return true;
}

/** Unweave the last cell of the path. */
export function undoCell(game) {
  game.path.pop();
  return game;
}

/** Clear the whole traced path (costs nothing; the thread pays at send). */
export function clearPath(game) {
  game.path = [];
  return game;
}

/** Send the traced word. Returns a short report of what happened. */
export function submitWord(game) {
  const word = pathWord(game);
  if (game.screen !== SCREEN_PLAY) return { ok: false, why: 'not-playing' };
  if (word.length < MIN_WORD) {
    game.message = `"${word || '…'}" is too short — weave at least ${MIN_WORD} letters.`;
    game.messageKind = 'bad';
    return { ok: false, why: 'short' };
  }
  if (game.usedWords.has(word)) {
    game.message = `"${word}" is already woven — find a fresh word.`;
    game.messageKind = 'bad';
    clearPath(game);
    return { ok: false, why: 'repeat' };
  }
  const valid = isWord(word);
  const result = settleWord(word, game.golden, game.thread, valid);
  game.thread = result.thread;
  clearPath(game);
  if (!valid) {
    game.message = `"${word}" is not in the wordbook — the thread frays, ${word.length + 2} stitches lost.`;
    game.messageKind = 'bad';
    return finishTurn(game, { ok: false, why: 'fray', word });
  }
  game.score += result.points;
  game.total += result.points;
  game.usedWords.add(word);
  const entry = { word, points: result.points, note: result.note, refund: result.refund };
  game.found.push(entry);
  if (!game.best || result.points > game.best.points) game.best = entry;
  if (result.note === 'knot-gold') {
    game.message = `KNOT + GOLD! "${word}" scores ${result.points} and knots back ${result.refund} stitches.`;
  } else if (result.note === 'knot') {
    game.message = `KNOT! "${word}" scores ${result.points} and knots back ${result.refund} stitches.`;
  } else if (result.note === 'gold') {
    game.message = `Golden! "${word}" scores ${result.points} (doubled) and returns ${result.refund} stitches.`;
  } else {
    game.message = `"${word}" scores ${result.points}.`;
  }
  game.messageKind = 'good';
  return finishTurn(game, { ok: true, word, points: result.points, note: result.note });
}

/** After a send, check whether the round ends, and end it if so. */
function finishTurn(game, report) {
  if (game.score >= game.target) {
    game.roundWon = true;
    game.screen = SCREEN_ROUND;
    game.message = `Round ${game.round + 1} complete — ${game.score} points, target ${game.target}.`;
    game.messageKind = 'good';
    return { ...report, roundEnd: true, won: true };
  }
  if (game.thread <= 0) {
    game.roundWon = false;
    game.screen = SCREEN_ROUND;
    game.message = `The thread ran out at ${game.score} of ${game.target} points.`;
    game.messageKind = 'bad';
    return { ...report, roundEnd: true, won: false };
  }
  return report;
}

/** Move on from a finished round: next round, or the end screen. */
export function advance(game) {
  if (game.screen !== SCREEN_ROUND) return game;
  if (!game.roundWon) {
    game.screen = SCREEN_OVER;
    game.wonGame = false;
    return game;
  }
  if (game.round + 1 >= ROUNDS.length) {
    game.screen = SCREEN_OVER;
    game.wonGame = true;
    return game;
  }
  game.round += 1;
  dealRound(game);
  game.screen = SCREEN_PLAY;
  game.message = `Round ${game.round + 1}: reach ${game.target} points. Golden letter ${game.golden}.`;
  game.messageKind = 'info';
  return game;
}
