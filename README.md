# Word Game — Daily Puzzle

A Wordle clone built with React + Vite + Tailwind CSS v4.

## Features

- **Daily word** — one puzzle per day, selected deterministically so every player
  gets the same word on the same date (`src/game.js`).
- **Word list** — a curated list of ~380 answer words plus a larger dictionary of
  ~1,400 accepted guesses (`src/words.js`).
- **6 guesses**, full Wordle scoring including correct duplicate-letter handling.
- **Leaderboard** of completions with player names, guess count, and solve time,
  ranked winners-first then by fewest guesses and fastest time
  (`src/components/Leaderboard.jsx`).
- **Persistence** — your name, in-progress board, and the leaderboard are stored in
  `localStorage`, so a refresh keeps your progress (`src/storage.js`).
- Physical + on-screen keyboard, flip/pop/shake animations, dark mode, and a
  shareable emoji-grid result.

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm test         # run the game-logic test suite
npm run build    # production build to dist/
```

## How the daily word works

`getDayNumber()` counts days since a fixed epoch (2024-01-01 UTC). The answer is
`ANSWERS[dayNumber % ANSWERS.length]`, so it is stable for the whole day and cycles
through the list over time.

## Notes on the leaderboard

The leaderboard is stored **per-browser** in `localStorage` — great for a personal
game or a shared kiosk. To make it global across players you'd swap the functions in
`src/storage.js` for calls to a backend (e.g. a Cloudflare Worker + KV/D1); the rest
of the app already talks to the game through that single module.
