// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh game, steered by a simple autopilot:
// weave the longest unused word the board holds, send it, repeat. The
// play scene stops mid-round with a word half-traced so the thread line
// shows; the end scene plays until the round ends. The same seed always
// gives the same frame.

import { findWords } from './board.js';
import {
  SCREEN_TITLE,
  addCell,
  dealRound,
  startGame,
  submitWord,
} from './game.js';

const PLAY_WORDS = 6;

/** The longest word on the board the game has not woven yet. */
function nextWord(game) {
  // No cap short of the whole list: the search stops early once it has
  // found `maxWords`, and the longest words may come late in its order.
  const words = findWords(game.letters, 1000);
  for (const entry of words) {
    if (!game.usedWords.has(entry.word)) return entry;
  }
  return null;
}

/** Play `maxWords` words (or until the round ends), longest first. */
function playWords(game, maxWords, scoreCap) {
  let played = 0;
  while (played < maxWords && game.screen === 'play' && game.score < scoreCap) {
    const entry = nextWord(game);
    if (!entry) break;
    let woven = true;
    for (const cell of entry.path) {
      if (!addCell(game, cell)) {
        woven = false;
        break;
      }
    }
    if (!woven) break;
    submitWord(game);
    played += 1;
  }
  return played;
}

/**
 * Set `game` to the named scene (start, play or end; any other name is
 * start) and leave it ready to paint.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    startGame(game);
    // Stop a little past half the target: a round plainly in progress,
    // with words woven, thread spent, and the target still ahead.
    playWords(game, PLAY_WORDS, game.target * 0.6);
    const entry = nextWord(game);
    if (entry && game.screen === 'play') {
      for (const cell of entry.path.slice(0, 3)) addCell(game, cell);
    }
    return game;
  }
  if (name === 'end') {
    startGame(game);
    playWords(game, Infinity, Infinity);
    return game;
  }
  dealRound(game);
  game.screen = SCREEN_TITLE;
  return game;
}
