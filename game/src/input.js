// Keyboard play: arrow keys move a cursor across the board, Space weaves
// the tile under it, Enter sends the word, Backspace unweaves one tile,
// Escape clears the path. Clicking a tile weaves it too (handled by the
// renderer); clicking the last woven tile unweaves it.

import { BOARD } from './config.js';
import { cellCol, cellRow } from './board.js';

/** Wire the keyboard to the game's actions. `tiles` are the board buttons. */
export function createInput(tiles, acts) {
  let cursor = 12; // the middle tile, where a keyboard player starts
  let shown = false;

  function showCursor() {
    for (const tile of tiles) tile.classList.remove('cursor');
    if (shown) tiles[cursor].classList.add('cursor');
  }

  function move(dr, dc) {
    shown = true;
    const r = Math.max(0, Math.min(BOARD.rows - 1, cellRow(cursor) + dr));
    const c = Math.max(0, Math.min(BOARD.cols - 1, cellCol(cursor) + dc));
    cursor = r * BOARD.cols + c;
    showCursor();
  }

  function onKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'ArrowUp') { move(-1, 0); event.preventDefault(); }
    else if (key === 'ArrowDown') { move(1, 0); event.preventDefault(); }
    else if (key === 'ArrowLeft') { move(0, -1); event.preventDefault(); }
    else if (key === 'ArrowRight') { move(0, 1); event.preventDefault(); }
    else if (key === ' ') { shown = true; acts.onTile(cursor); event.preventDefault(); }
    else if (key === 'Enter') { acts.onSend(); event.preventDefault(); }
    else if (key === 'Backspace') { acts.onUndo(); event.preventDefault(); }
    else if (key === 'Escape') { acts.onClear(); event.preventDefault(); }
  }

  window.addEventListener('keydown', onKey);
  showCursor();
  return {
    /** The tile the keyboard cursor sits on. */
    get cursor() {
      return cursor;
    },
    destroy() {
      window.removeEventListener('keydown', onKey);
    },
  };
}
