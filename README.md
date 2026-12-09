# Learn Log

A personal study tracker for JavaScript / TypeScript practice and English words (with Georgian translations).

- **Dashboard**: streaks, totals, a study heatmap, and quick "add" buttons for today
- **Today's words**: 5–10 new words a day (default 7) from the NGSL, with definition, examples and
  pronunciation from the Free Dictionary API. "I know it" hides a word for good; "Add to my words" opens
  a pre-filled form; "Translate" opens Google Translate (EN → KA)
- **Progress**: daily reading logs (javascript.info chapters) and coding challenges (Exercism / Codewars / javascript.info tasks)
- **English words**: words with Georgian meanings, examples, tags, status, and a Cambridge Dictionary link
- **Review**: spaced-repetition flashcards in two directions, EN → KA (recognize) and KA → EN (recall),
  with "N words due today" on the dashboard, plus a "practice more" mode
- **Pronunciation**: speaker buttons on words and example sentences (dictionary audio when cached,
  otherwise the browser voice); optional auto-play in review; key **P** in review

All data is stored in your browser's `localStorage`. Use **Settings → Export** to download a JSON backup.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the build
npm run typecheck
```

Tip: to study on your phone, run `npm run dev -- --host` and open the "Network" URL on a phone in the same Wi‑Fi.
Note: localStorage is per browser and per address, so the phone has its own data. Use Export / Import to move it.

## Review: how spaced repetition works

- Every word has two cards with their own schedule: **EN → KA** and **KA → EN**. The KA → EN card unlocks
  (from the next day) after your first right EN → KA answer.
- Leitner boxes: a right answer on a due card moves it up one box; the next review is in
  1, 3, 7, 14, 30, 60, then 120 days. A miss sends the card back to box 0 (due tomorrow), and it also comes
  back once at the end of the session.
- "Practice more" never pushes cards further into the future; a miss still brings a card back tomorrow.
- A word is **learned** when both cards are in box 3 or higher. Changing the status by hand moves the
  schedule too (New resets the cards, Learned moves both cards to box 3).
- The logic is in `src/lib/srs.ts`. Old backups (before spaced repetition) are converted on import.

## Today's words: how it works

- Words come from **NGSL 1.2** (`data/ngsl/`). The list has no CEFR levels, so as an approximation of
  B1–B2 the app skips the 800 most frequent words (`MIN_RANK` in `src/lib/daily.ts`).
- The daily pick uses the date as a random seed and is saved, so it stays the same all day. Words you
  marked as known or already saved are skipped. Changing the number in Settings adds or removes words
  at the end of today's list.
- Dictionary results are cached in localStorage (`learnlog:dict:v1`); "no result" answers are asked again
  after 7 days. Network errors are not cached (the card shows a Retry button).
- To rebuild `src/data/ngsl.ts` from the CSV: `node scripts/build-ngsl.mjs`.

## Credits

- Word list: [New General Service List](https://www.newgeneralservicelist.com/) by Browne, C., Culligan, B., and
  Phillips, J., licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
  `src/data/ngsl.ts` is an adaptation shared under the same license.
- Definitions, examples and audio: [Free Dictionary API](https://dictionaryapi.dev/).

## Stack

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · React Router (hash routing) · lucide-react · Inter + Noto Sans Georgian

## Structure

```
src/
  types.ts          data model
  data/ngsl.ts      NGSL word list (generated)
  lib/              date helpers, storage, seed data, stats, review logic, import validation,
                    daily word picker, dictionary client, spaced repetition (srs.ts), speech
  store/            DataContext (reducer + localStorage + tab sync), ThemeContext
  components/       layout, navigation, modal, heatmap, UI kit
  features/         forms (log, challenge, word), word detail, quick add, daily/ (Today's words)
  pages/            Dashboard, Daily, Progress, Words, Review, Settings
```
