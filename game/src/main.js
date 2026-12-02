// Boot and the one loop: Wordloom has no animation loop — the board only
// changes when the player acts, so every action repaints. The game moves
// between four screens: title, play, round end and game over.
//
// ?seed=N fixes the dealt boards. ?shot=start|play|end (with &seed=N)
// stages that scene instead of starting play, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY } from './config.js';
import {
  addCell,
  advance,
  clearPath,
  createGame,
  dealRound,
  startGame,
  submitWord,
  undoCell,
} from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(seed);
dealRound(game);
let best = readBest();

const renderer = createRenderer(document.body, {
  onTile(i) {
    if (game.screen !== 'play') return;
    if (game.path.length > 0 && game.path[game.path.length - 1] === i) undoCell(game);
    else addCell(game, i);
    renderer.draw(game, best);
  },
  onSend() {
    submitWord(game);
    saveBestIfBeaten();
    renderer.draw(game, best);
  },
  onUndo() {
    undoCell(game);
    renderer.draw(game, best);
  },
  onClear() {
    clearPath(game);
    renderer.draw(game, best);
  },
  onStart() {
    startGame(game);
    renderer.draw(game, best);
  },
  onAdvance() {
    advance(game);
    saveBestIfBeaten();
    renderer.draw(game, best);
  },
  onRestart() {
    startGame(game);
    renderer.draw(game, best);
  },
});
const input = createInput(renderer.tiles, {
  onTile(i) {
    if (game.screen !== 'play') return;
    if (game.path.length > 0 && game.path[game.path.length - 1] === i) undoCell(game);
    else addCell(game, i);
    renderer.draw(game, best);
  },
  onSend() {
    submitWord(game);
    saveBestIfBeaten();
    renderer.draw(game, best);
  },
  onUndo() {
    undoCell(game);
    renderer.draw(game, best);
  },
  onClear() {
    clearPath(game);
    renderer.draw(game, best);
  },
});

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBestIfBeaten() {
  if (game.total > best) {
    best = game.total;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Storage can be off (private windows): the best then lasts this visit only.
    }
  }
}

if (shot) {
  stageShot(shot, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  renderer.draw(game, best);
}
