# Wordloom

Weave words. Mind your thread.

Wordloom is a small original word game for the browser. Trace words on a
5×5 letter board by clicking neighbouring tiles (or with the arrow keys +
Space). Every letter you send costs one stitch of thread. A word of five
letters or more is a **knot**: it knots its stitches back. A word holding
the round's **golden letter** scores double and returns two extra
stitches. A word that is not in the wordbook **frays** the thread — it
costs its letters plus two more, and scores nothing.

Reach the round's target score before the thread runs out. Three rounds,
three boards, three golden letters, growing targets.

## How to run

Serve `game/` with any static server and open `index.html`, for example:

```
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080. No network, no build step, no install.

## How to play

- **Mouse:** click tiles to weave a word, click the last tile to unweave,
  press **Send word** (or Enter) to send it.
- **Keyboard:** arrow keys move, **Space** weaves, **Enter** sends,
  **Backspace** unweaves, **Esc** clears the path.
- Points are the word's length squared, doubled with the golden letter.
- The how-to-play panel is on the title screen, inside the game.
