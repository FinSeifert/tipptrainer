# tipptrainer

A ten-finger touch typing trainer that runs entirely in the browser – similar in spirit
to TIPP10, but without accounts or a server. Lessons, progress and statistics are stored
locally in the browser (localStorage). Hosted on GitHub Pages.

## Run

- Online: https://finseifert.github.io/tipptrainer/
- Locally: open `index.html` in a browser, or serve the folder, e.g.
  `python -m http.server` and open http://localhost:8000.

## Features

- 17 lessons for the German QWERTZ layout: home row first, then two new keys per lesson,
  followed by capitals, punctuation, digits and special characters.
- Texts are generated from a German word list (only words made of keys learned so far,
  mixed with drills for the new keys); free text mode uses whole sentences.
- On-screen keyboard with finger colors, the next key and the correct Shift key highlighted,
  plus a hint naming the finger.
- Timed sessions (1–10 minutes), optional stop on error, pause with `Esc`
  (also automatically when the window loses focus).
- Results with keystrokes per minute and error rate; a lesson counts as passed when a full
  session ends with at most 5 % errors.
- Statistics: speed history, per-key error heat map, recent sessions, and a
  "weak keys" exercise built from the keys with the highest error rate.
- Backup export/import as JSON, reset.

## Structure

- `index.html` – markup for all views
- `css/style.css` – styles (light/dark via `prefers-color-scheme`)
- `js/storage.js` – localStorage persistence
- `js/keyboard.js` – QWERTZ layout, finger mapping, on-screen keyboard
- `js/lessons.js` – lessons, word list, sentences, text generators
- `js/app.js` – views, training loop, results, statistics, settings

Plain classic scripts (no ES modules), so `index.html` also works when opened via `file://`.
