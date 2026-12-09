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

Data is saved in **Supabase** (Postgres), so the same data is on your phone and laptop. Sign-in is a
magic link by email (no password). Every table is protected by Row Level Security: each user can only
read and change their own rows. **Settings → Export** still downloads a JSON backup.

## Run

```bash
npm install
cp .env.example .env   # then fill in the two values (see "Supabase setup")
npm run dev            # http://localhost:5173
npm run build          # production build in dist/
npm run preview        # serve the build
npm run typecheck
npm run test:db        # tests the SQL migration and RLS in an in-memory Postgres (PGlite)
npm run db:types       # regenerates src/lib/database.types.ts from your project (needs `npx supabase login`)
```

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. **Project Settings → API Keys**: copy the project URL and the **publishable** key into `.env`:
   ```
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
   Never put the secret / `service_role` key in the app or in `.env` — the browser can see everything in it.
3. **SQL Editor → New query**: paste all of `supabase/migrations/20261210000000_init.sql` and press **Run**.
4. **Authentication → Sign In / Providers → Email**: make sure Email is enabled.
5. **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:5173` (later: your Vercel URL, e.g. `https://learn-log.vercel.app`)
   - **Redirect URLs**: add `http://localhost:5173/**`, and later `https://<your-app>.vercel.app/**`
6. Run `npm run dev`, open the app and sign in with your email.

**Sign-in links** use the PKCE flow: open the link in the same browser where you asked for it.
A link works once and expires after about an hour. Supabase's built-in email service sends only a few
emails per hour; set up custom SMTP (Authentication → Emails) for more.

**Deploying to Vercel**: import the repo, add the two `VITE_…` variables in the Vercel project settings,
deploy, then add the Vercel URL to Site URL / Redirect URLs (step 5). `vercel.json` sends every route to
`index.html`, so reloading `/words` works.

**Old data**: if a browser still has data from the localStorage version, the dashboard shows
"Import my old data to the cloud". It imports everything in one transaction and removes the old copy
from the browser only after the import succeeded. Example items are skipped.

## Security: Row Level Security in simple words

- Every row has a `user_id`. When you add a row, the database fills it in with **your** id (`auth.uid()`),
  taken from your sign-in token, not from anything the app sends.
- Each table has four rules (read, add, change, delete). Each rule says the same thing:
  *"you may only touch rows where `user_id` is your id"*. Other people's rows are invisible: a query for
  them returns nothing, and changing them changes nothing.
- When you add or change a row, the database checks the **new** row too, so you cannot write a row for
  someone else or move your row to another user.
- Chapters and review cards also check their parent: a chapter can only be added to **your** study log,
  and a review card only to **your** word.
- Visitors who are not signed in have no access at all.
- The three database functions (`save_log_entry`, `save_word`, `import_data`) run with the caller's
  rights (`security invoker`), so the same rules apply inside them. Each one is a single transaction:
  it fully works or changes nothing.
- The publishable key in the app is safe to be public: it only says *which* project to talk to. What you
  can see is decided by your sign-in and these rules. `npm run test:db` checks all of this.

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

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · React Router · TanStack Query · Supabase (Postgres, Auth, RLS) · lucide-react · Inter + Noto Sans Georgian

## Structure

```
src/
  types.ts          data model
  data/ngsl.ts      NGSL word list (generated)
  lib/              Supabase client, query client, generated DB types, date helpers, stats,
                    import validation, daily word picker, dictionary client, srs.ts, speech
  services/         the only code that talks to Supabase: one file per entity + auth + backup
  hooks/data/       TanStack Query hooks (queries + optimistic mutations with rollback)
  auth/             AuthProvider, RequireAuth, splash screen
  store/            ThemeContext (theme stays per device)
  components/       layout, navigation, modal, heatmap, UI kit
  features/         forms (log, challenge, word), word detail, quick add, daily/ (Today's words), migration/ (old-data import)
  pages/            Login, Dashboard, Daily, Progress, Words, Review, Settings
supabase/migrations SQL schema, RLS policies and functions
scripts/test-db.mjs migration + RLS tests (PGlite)
```
