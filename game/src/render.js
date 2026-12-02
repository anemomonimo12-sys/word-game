// Wordloom's renderer: builds the page's DOM once, then paints the game
// state into it. The board is buttons in a grid; the woven thread is an
// SVG polyline drawn over the tiles; the panels are plain HTML overlays.

import { MIN_WORD, ROUNDS, wordPoints } from './config.js';
import { isWord } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND, SCREEN_TITLE, pathWord } from './game.js';

const HOW_TO = `
<p><b>Weave words</b> out of the letter board: click neighbouring tiles
(or steer with the arrow keys and press <b>Space</b>) to trace a word,
then <b>Send</b> it. Words must run through touching tiles — sides and
corners count — and no tile twice in one word.</p>
<p>The twist is the <b>thread</b>. Every letter you send costs <b>one
stitch</b>. A word of five letters or more is a <b>knot</b>: it knots its
stitches back into the thread. A word holding the round's <b>golden
letter</b> scores double and returns two extra stitches. A word that is
not in the wordbook <b>frays</b> the thread — it costs its letters plus
two more, and scores nothing.</p>
<ul>
<li>Reach the round's <b>target score</b> before the thread runs out.</li>
<li>Three rounds, three boards, three golden letters. The targets grow.</li>
<li>Points are the word's length squared — long words pay, and pay back.</li>
</ul>
<p class="keys">Mouse: click tiles to weave, click the last tile to unweave.
Keyboard: arrows move, Space weaves, Enter sends, Backspace unweaves,
Esc clears the path.</p>`;

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Build the page under `root`; `acts` are the callbacks the buttons call. */
export function createRenderer(root, acts) {
  const app = el('div');
  app.id = 'app';

  const header = el('header');
  const title = el('h1');
  title.innerHTML = 'WORD<span>LOOM</span>';
  header.appendChild(title);
  header.appendChild(el('span', 'tagline', 'Weave words. Mind your thread.'));
  const bestLine = el('span', '', '');
  bestLine.id = 'best';
  header.appendChild(bestLine);
  app.appendChild(header);

  const layout = el('div');
  layout.id = 'layout';

  const wrap = el('div');
  wrap.id = 'board-wrap';
  const board = el('div');
  board.id = 'board';
  wrap.appendChild(board);
  // The thread overlay, built as markup so the parser puts the elements
  // in the SVG namespace: no namespace string is needed in this file.
  wrap.insertAdjacentHTML('beforeend',
    '<svg id="thread-svg"><polyline id="thread-under"></polyline>' +
    '<polyline id="thread-line"></polyline><circle id="thread-dot" r="9"></circle></svg>');
  const lineUnder = wrap.querySelector('#thread-under');
  const line = wrap.querySelector('#thread-line');
  const dot = wrap.querySelector('#thread-dot');
  layout.appendChild(wrap);

  const side = el('div');
  side.id = 'side';
  side.appendChild(el('h2', '', 'Round'));
  const roundLine = el('div');
  roundLine.id = 'round-line';
  side.appendChild(roundLine);
  const meter = el('div', 'meter');
  const meterFill = el('div');
  meter.appendChild(meterFill);
  side.appendChild(meter);
  const threadLine = el('div');
  threadLine.id = 'thread-line';
  side.appendChild(threadLine);
  const scoreLine = el('div');
  scoreLine.id = 'score-line';
  side.appendChild(scoreLine);
  const wordLine = el('div');
  wordLine.id = 'word-line';
  side.appendChild(wordLine);
  const message = el('div');
  message.id = 'message';
  side.appendChild(message);
  const actions = el('div');
  actions.id = 'actions';
  const sendBtn = el('button', 'act', 'Send word ⏎');
  sendBtn.addEventListener('click', acts.onSend);
  const undoBtn = el('button', 'act ghost', 'Unweave ⌫');
  undoBtn.addEventListener('click', acts.onUndo);
  const clearBtn = el('button', 'act ghost', 'Clear Esc');
  clearBtn.addEventListener('click', acts.onClear);
  actions.appendChild(sendBtn);
  actions.appendChild(undoBtn);
  actions.appendChild(clearBtn);
  side.appendChild(actions);
  const found = el('div');
  found.id = 'found';
  found.appendChild(el('h3', '', 'Woven this round'));
  const foundList = el('ul');
  foundList.id = 'found-list';
  found.appendChild(foundList);
  const foundEmpty = el('div');
  foundEmpty.id = 'found-empty';
  foundEmpty.textContent = 'No words woven yet — trace a word on the board.';
  found.appendChild(foundEmpty);
  side.appendChild(found);
  layout.appendChild(side);
  app.appendChild(layout);

  const status = el('p');
  status.id = 'status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  app.appendChild(status);
  root.appendChild(app);

  // Overlays: one panel each for the title, the round end and the game end.
  const titleOverlay = makeOverlay('title-overlay');
  const roundOverlay = makeOverlay('round-overlay');
  const overOverlay = makeOverlay('over-overlay');
  root.appendChild(titleOverlay);
  root.appendChild(roundOverlay);
  root.appendChild(overOverlay);

  const tiles = [];
  for (let i = 0; i < 25; i += 1) {
    const tile = el('button', 'tile', '');
    tile.type = 'button';
    tile.addEventListener('click', () => acts.onTile(i));
    board.appendChild(tile);
    tiles.push(tile);
  }

  function makeOverlay(id) {
    const overlay = el('div', 'overlay hidden');
    overlay.id = id;
    const panel = el('div', 'panel');
    overlay.appendChild(panel);
    return overlay;
  }

  function paintThread(game) {
    const boardBox = wrap.getBoundingClientRect();
    const points = [];
    for (const cell of game.path) {
      const box = tiles[cell].getBoundingClientRect();
      points.push(`${box.left - boardBox.left + box.width / 2},${box.top - boardBox.top + box.height / 2}`);
    }
    lineUnder.setAttribute('points', points.join(' '));
    line.setAttribute('points', points.join(' '));
    if (points.length > 0) {
      const last = points[points.length - 1].split(',');
      dot.setAttribute('cx', last[0]);
      dot.setAttribute('cy', last[1]);
      dot.style.display = '';
    } else {
      dot.style.display = 'none';
    }
  }

  function paintTitle(game, best) {
    const panel = titleOverlay.firstChild;
    panel.innerHTML = '';
    panel.appendChild(el('h2', '', 'WORDLOOM'));
    panel.appendChild(el('div', 'sub', 'A word game about weaving — and the thread it costs.'));
    const how = el('div');
    how.innerHTML = HOW_TO;
    panel.appendChild(how);
    const start = el('button', 'act', 'Start weaving');
    start.addEventListener('click', acts.onStart);
    panel.appendChild(start);
    if (best > 0) panel.appendChild(el('p', 'keys', `Best total so far: ${best} points.`));
    titleOverlay.classList.remove('hidden');
    roundOverlay.classList.add('hidden');
    overOverlay.classList.add('hidden');
  }

  function paintRound(game) {
    const panel = roundOverlay.firstChild;
    panel.innerHTML = '';
    const won = game.roundWon;
    panel.appendChild(el('h2', '', won ? `Round ${game.round + 1} complete` : 'Thread snapped'));
    panel.appendChild(el('div', 'sub', won
      ? 'The target is reached — the loom holds. On to the next board.'
      : 'The thread ran out before the target. The loom falls quiet.'));
    const stats = [
      ['Round score', `${game.score} / ${game.target}`],
      ['Total so far', `${game.total} points`],
      ['Words woven', `${game.found.length}`],
      ['Best word', game.best ? `${game.best.word} — ${game.best.points} pts` : '—'],
      ['Thread left', `${Math.max(game.thread, 0)} stitches`],
    ];
    for (const [label, value] of stats) {
      const row = el('div', 'stat');
      row.appendChild(el('span', '', label));
      row.appendChild(el('b', '', value));
      panel.appendChild(row);
    }
    const next = el('button', 'act', won
      ? (game.round + 1 >= ROUNDS.length ? 'See the final tally' : `Round ${game.round + 2}`)
      : 'See the final tally');
    next.addEventListener('click', acts.onAdvance);
    panel.appendChild(next);
    titleOverlay.classList.add('hidden');
    roundOverlay.classList.remove('hidden');
    overOverlay.classList.add('hidden');
  }

  function paintOver(game, best) {
    const panel = overOverlay.firstChild;
    panel.innerHTML = '';
    panel.appendChild(el('h2', '', game.wonGame ? 'The tapestry is done!' : 'Game over'));
    panel.appendChild(el('div', 'sub', game.wonGame
      ? 'Three rounds woven, targets met, thread to spare. A fine tapestry.'
      : 'The thread ran out. The words you wove stay on the loom.'));
    const stats = [
      ['Total score', `${game.total} points`],
      ['Best total', `${best} points`],
      ['Best word', game.best ? `${game.best.word} — ${game.best.points} pts` : '—'],
      ['Rounds cleared', `${game.wonGame ? 3 : game.round} of 3`],
    ];
    for (const [label, value] of stats) {
      const row = el('div', 'stat');
      row.appendChild(el('span', '', label));
      row.appendChild(el('b', '', value));
      panel.appendChild(row);
    }
    const again = el('button', 'act', 'Weave again');
    again.addEventListener('click', acts.onRestart);
    panel.appendChild(again);
    titleOverlay.classList.add('hidden');
    roundOverlay.classList.add('hidden');
    overOverlay.classList.remove('hidden');
  }

  /** Paint the whole game state. Call after every change. */
  function draw(game, best) {
    bestLine.innerHTML = `Best total <b>${best}</b>`;
    for (let i = 0; i < 25; i += 1) {
      const tile = tiles[i];
      tile.textContent = game.letters[i] ?? '';
      tile.classList.toggle('golden', game.letters[i] === game.golden);
      const pos = game.path.indexOf(i);
      tile.classList.toggle('inpath', pos !== -1);
      const old = tile.querySelector('.ord');
      if (old) old.remove();
      if (pos !== -1) {
        const badge = el('span', 'ord', String(pos + 1));
        tile.appendChild(badge);
      }
    }
    const word = pathWord(game);
    roundLine.innerHTML = `Round <b>${game.round + 1}</b> of 3 &nbsp;·&nbsp; Golden letter <span class="gold">${game.golden}</span>`;
    const maxThread = ROUNDS[game.round].thread;
    meterFill.style.width = `${Math.max(0, Math.min(100, (game.thread / maxThread) * 100))}%`;
    meter.classList.toggle('low', game.thread <= 8);
    threadLine.innerHTML = `Thread <b>${Math.max(game.thread, 0)}</b> stitches`;
    scoreLine.innerHTML = `Score <b>${game.score}</b> / target ${game.target}`;
    // The traced word, with what sending it would cost — and what it is
    // worth, or the warning that it is not in the wordbook and would fray.
    let wordHtml = '<span class="cost">Trace a word on the board…</span>';
    if (word) {
      const cost = `${word.length} stitch${word.length === 1 ? '' : 'es'} to send`;
      if (word.length >= MIN_WORD && isWord(word)) {
        const golden = word.includes(game.golden.toLowerCase());
        const pts = wordPoints(word.length, golden);
        wordHtml = `${word.toUpperCase()} <span class="cost">— ${cost} · worth ${pts} pts${golden ? ' (golden!)' : ''}</span>`;
      } else if (word.length >= MIN_WORD) {
        wordHtml = `${word.toUpperCase()} <span class="cost">— not in the wordbook, it would fray</span>`;
      } else {
        wordHtml = `${word.toUpperCase()} <span class="cost">— ${cost}</span>`;
      }
    }
    wordLine.innerHTML = wordHtml;
    message.textContent = game.message;
    message.className = game.messageKind || 'info';
    message.id = 'message';
    sendBtn.disabled = word.length < MIN_WORD || game.screen !== SCREEN_PLAY;
    undoBtn.disabled = game.path.length === 0;
    clearBtn.disabled = game.path.length === 0;
    foundList.innerHTML = '';
    for (const entry of [...game.found].reverse().slice(0, 10)) {
      const li = el('li');
      const left = el('span', '', entry.word.toUpperCase());
      if (entry.note === 'knot' || entry.note === 'knot-gold') left.appendChild(el('span', 'note', 'knot'));
      if (entry.note === 'gold' || entry.note === 'knot-gold') left.appendChild(el('span', 'note', 'gold'));
      li.appendChild(left);
      li.appendChild(el('span', 'pts', `+${entry.points}`));
      foundList.appendChild(li);
    }
    foundEmpty.style.display = game.found.length === 0 ? '' : 'none';
    status.textContent = game.message;
    paintThread(game);
    if (game.screen === SCREEN_TITLE) paintTitle(game, best);
    else if (game.screen === SCREEN_ROUND) paintRound(game);
    else if (game.screen === SCREEN_OVER) paintOver(game, best);
    else {
      titleOverlay.classList.add('hidden');
      roundOverlay.classList.add('hidden');
      overOverlay.classList.add('hidden');
    }
  }

  return { draw, tiles };
}
