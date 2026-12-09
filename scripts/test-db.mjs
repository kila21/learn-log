// Tests the SQL migrations and Row Level Security in an in-memory Postgres (PGlite).
// It imitates the parts of Supabase the migration uses: the auth schema, auth.uid(),
// and the "anon" / "authenticated" roles.
//
// Run: npm run test:db
import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'

const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'

const db = new PGlite()

// ---------- Supabase stand-ins ----------
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  -- Supabase's "Grant API access to new tables automatically" setting:
  alter default privileges in schema public grant all on tables to anon, authenticated;
  insert into auth.users (id) values ('${A}'), ('${B}');
`)

// ---------- Apply migrations ----------
const dir = new URL('../supabase/migrations/', import.meta.url)
for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
  await db.exec(readFileSync(new URL(file, dir), 'utf8'))
  console.log(`applied ${file}`)
}

// Self-check of the tests: with CONTROL_NO_RLS=1, RLS is switched off and the isolation tests must FAIL.
if (process.env.CONTROL_NO_RLS) {
  for (const t of ['log_entries', 'chapters', 'challenges', 'words', 'word_reviews', 'user_settings', 'known_words', 'daily_picks']) {
    await db.exec(`alter table public.${t} disable row level security`)
  }
  console.log('CONTROL RUN: row level security is OFF, isolation tests should fail')
}

// ---------- Helpers ----------
/** Runs queries as a signed-in user (or anon) inside one transaction, like a Supabase API call. */
async function as(user, fn) {
  return db.transaction(async (tx) => {
    await tx.query(`set local role ${user ? 'authenticated' : 'anon'}`)
    if (user) await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: user })])
    return fn({
      q: async (sql, params = []) => (await tx.query(sql, params)).rows,
      n: async (sql, params = []) => (await tx.query(sql, params)).affectedRows ?? 0,
    })
  })
}

async function rejects(promise, pattern, label) {
  try {
    await promise
  } catch (err) {
    if (pattern && !pattern.test(String(err.message))) throw new Error(`${label}: wrong error "${err.message}"`)
    return
  }
  throw new Error(`${label}: expected an error, but it succeeded`)
}

let passed = 0
async function test(name, fn) {
  try {
    await fn()
    passed++
    console.log(`  ✓ ${name}`)
  } catch (err) {
    console.error(`  ✗ ${name}\n    ${err.message}`)
    process.exitCode = 1
  }
}

const logId = 'aaaaaaaa-0000-4000-8000-000000000001'
const wordId = 'aaaaaaaa-0000-4000-8000-000000000002'

console.log('\nSchema')
await test('RLS is enabled on every public table, with 4 policies each', async () => {
  const rows = (
    await db.query(`
      select c.relname, c.relrowsecurity, count(p.polname)::int as policies
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      left join pg_policy p on p.polrelid = c.oid
      where n.nspname = 'public' and c.relkind = 'r'
      group by c.relname, c.relrowsecurity order by c.relname`)
  ).rows
  assert.equal(rows.length, 8)
  for (const r of rows) {
    assert.equal(r.relrowsecurity, true, `${r.relname} has RLS off`)
    assert.equal(r.policies, 4, `${r.relname} has ${r.policies} policies`)
  }
})

console.log('\nStudy log')
await test('save_log_entry creates an entry with ordered chapters', async () => {
  await as(A, async ({ q }) => {
    await q(`select public.save_log_entry($1, '2026-12-09', 35, 'note', $2)`, [
      logId,
      JSON.stringify([{ title: 'Closures' }, { title: 'Scope', url: 'https://javascript.info/closure' }]),
    ])
    const chapters = await q(`select title, position, url, user_id from public.chapters where log_entry_id = $1 order by position`, [logId])
    assert.deepEqual(chapters.map((c) => [c.title, c.position]), [['Closures', 0], ['Scope', 1]])
    assert.equal(chapters[0].url, null)
    assert.equal(chapters[0].user_id, A)
  })
})

await test('save_log_entry replaces chapters on update and bumps updated_at', async () => {
  const before = (await db.query(`select updated_at from public.log_entries where id = $1`, [logId])).rows[0].updated_at
  await new Promise((r) => setTimeout(r, 20))
  await as(A, async ({ q }) => {
    await q(`select public.save_log_entry($1, '2026-12-09', 50, 'edited', $2)`, [logId, JSON.stringify([{ title: 'Only one' }])])
    const chapters = await q(`select title from public.chapters where log_entry_id = $1`, [logId])
    assert.deepEqual(chapters.map((c) => c.title), ['Only one'])
  })
  const after = (await db.query(`select updated_at, minutes from public.log_entries where id = $1`, [logId])).rows[0]
  assert.equal(after.minutes, 50)
  assert.ok(after.updated_at > before, 'updated_at did not change')
})

console.log('\nIsolation between users (B must not touch A)')
await test('B cannot read A’s rows', async () => {
  await as(B, async ({ q }) => {
    assert.equal((await q(`select * from public.log_entries`)).length, 0)
    assert.equal((await q(`select * from public.chapters`)).length, 0)
  })
})
await test('B cannot update or delete A’s rows (0 rows affected)', async () => {
  await as(B, async ({ n }) => {
    assert.equal(await n(`update public.log_entries set note = 'hacked' where id = $1`, [logId]), 0)
    assert.equal(await n(`delete from public.log_entries where id = $1`, [logId]), 0)
    assert.equal(await n(`delete from public.chapters`), 0)
  })
  const row = (await db.query(`select note from public.log_entries where id = $1`, [logId])).rows[0]
  assert.equal(row.note, 'edited')
})
await test('B cannot insert a row owned by A', async () => {
  await rejects(as(B, ({ q }) => q(`insert into public.challenges (user_id, done_on, name, platform) values ($1, current_date, 'x', 'codewars')`, [A])), /row-level security/, 'insert as A')
})
await test('B cannot add a chapter under A’s log entry', async () => {
  await rejects(as(B, ({ q }) => q(`insert into public.chapters (log_entry_id, title) values ($1, 'sneaky')`, [logId])), /row-level security/, 'chapter under A')
})
await test('B cannot overwrite A’s entry through save_log_entry', async () => {
  await rejects(as(B, ({ q }) => q(`select public.save_log_entry($1, '2026-12-01', 1, 'x', '[]')`, [logId])), /row-level security/, 'rpc overwrite')
})
await test('B cannot move a row to A by changing user_id', async () => {
  await as(B, async ({ q }) => {
    await q(`insert into public.challenges (done_on, name, platform) values (current_date, 'mine', 'exercism')`)
  })
  await rejects(as(B, ({ q }) => q(`update public.challenges set user_id = $1`, [A])), /row-level security/, 'change owner')
})
await test('anonymous visitors have no access at all', async () => {
  await rejects(as(null, ({ q }) => q(`select * from public.words`)), /permission denied/, 'anon select')
  await rejects(as(null, ({ q }) => q(`select public.import_data('{}'::jsonb, false)`)), /permission denied/, 'anon rpc')
})

console.log('\nWords and review cards')
const word = (extra = {}) => ({
  id: wordId, english: 'scope', georgian: 'ხილვადობის არე', examples: ['Block scope.'], note: '', tags: ['programming'],
  added_on: '2026-12-09', status: 'new', ...extra,
})
await test('save_word creates a word with its recognize card', async () => {
  await as(A, async ({ q }) => {
    await q(`select public.save_word($1, $2)`, [JSON.stringify(word()), JSON.stringify([{ direction: 'recognize', box: 0, due_on: '2026-12-09', correct: 0, wrong: 0 }])])
    const rows = await q(`select w.examples, w.tags, r.direction, r.box from public.words w join public.word_reviews r on r.word_id = w.id`)
    assert.equal(rows.length, 1)
    assert.deepEqual(rows[0].examples, ['Block scope.'])
    assert.equal(rows[0].direction, 'recognize')
  })
})
await test('save_word updates cards and removes directions that are not sent', async () => {
  await as(A, async ({ q }) => {
    await q(`select public.save_word($1, $2)`, [
      JSON.stringify(word({ status: 'learning' })),
      JSON.stringify([
        { direction: 'recognize', box: 1, due_on: '2026-12-10', correct: 1, wrong: 0, last_reviewed_on: '2026-12-09' },
        { direction: 'recall', box: 0, due_on: '2026-12-10', correct: 0, wrong: 0 },
      ]),
    ])
    assert.equal((await q(`select * from public.word_reviews`)).length, 2)
    await q(`select public.save_word($1, $2)`, [JSON.stringify(word()), JSON.stringify([{ direction: 'recognize', box: 0, due_on: '2026-12-09', correct: 1, wrong: 0 }])])
    const cards = await q(`select direction, correct from public.word_reviews`)
    assert.deepEqual(cards.map((c) => [c.direction, c.correct]), [['recognize', 1]])
  })
})
await test('B cannot add a review card to A’s word, or overwrite A’s word', async () => {
  await rejects(as(B, ({ q }) => q(`insert into public.word_reviews (word_id, direction) values ($1, 'recall')`, [wordId])), /row-level security/, 'card on A word')
  await rejects(
    as(B, ({ q }) => q(`select public.save_word($1, '[]')`, [JSON.stringify(word({ english: 'hacked' }))])),
    /row-level security/,
    'rpc overwrite word',
  )
})
await test('deleting a word deletes its review cards (cascade)', async () => {
  await as(A, async ({ q, n }) => {
    assert.equal(await n(`delete from public.words where id = $1`, [wordId]), 1)
    assert.equal((await q(`select * from public.word_reviews`)).length, 0)
  })
})

console.log('\nConstraints')
await test('known words must be lowercase; daily count must be 5–10; box must be 0–7', async () => {
  await rejects(as(A, ({ q }) => q(`insert into public.known_words (word) values ('Hello')`)), /check constraint/, 'uppercase')
  await rejects(as(A, ({ q }) => q(`insert into public.user_settings (daily_word_count) values (11)`)), /check constraint/, 'count 11')
  await rejects(as(A, ({ q }) => q(`insert into public.user_settings (daily_word_count) values (5), (6)`)), /unique|duplicate/, 'two settings rows')
  const w = JSON.stringify(word({ id: 'aaaaaaaa-0000-4000-8000-0000000000b0' }))
  await rejects(as(A, ({ q }) => q(`select public.save_word($1, $2)`, [w, JSON.stringify([{ direction: 'recognize', box: 8, due_on: '2026-12-09', correct: 0, wrong: 0 }])])), /check constraint/, 'box 8')
})

console.log('\nImport')
const backup = {
  logs: [{ id: 'bbbbbbbb-0000-4000-8000-000000000001', study_date: '2026-12-01', minutes: 30, note: '', chapters: [{ title: 'Variables' }, { title: 'Types', url: 'https://javascript.info/types' }] }],
  challenges: [{ id: 'bbbbbbbb-0000-4000-8000-000000000002', done_on: '2026-12-01', name: 'Multiply', platform: 'codewars', difficulty: '8 kyu', url: '', status: 'solved' }],
  words: [
    {
      id: 'bbbbbbbb-0000-4000-8000-000000000003', english: 'concise', georgian: 'მოკლე', examples: [], note: '', tags: [], added_on: '2026-12-01', status: 'learning',
      reviews: [{ direction: 'recognize', box: 1, due_on: '2026-12-02', correct: 1, wrong: 0 }, { direction: 'recall', box: 0, due_on: '2026-12-02', correct: 0, wrong: 0 }],
    },
  ],
  known_words: ['accurate', 'Accurate', 'proof'],
  settings: { daily_word_count: 8, auto_speak: true },
  daily_pick: { pick_date: '2026-12-09', words: ['proof', 'decade'] },
}
await test('import_data imports everything and returns counts', async () => {
  const counts = await as(B, async ({ q }) => (await q(`select public.import_data($1, false) as c`, [JSON.stringify(backup)]))[0].c)
  assert.deepEqual(counts, { logs: 1, chapters: 2, challenges: 1, words: 1, reviews: 2, known_words: 2 })
  await as(B, async ({ q }) => {
    assert.equal((await q(`select daily_word_count from public.user_settings`))[0].daily_word_count, 8)
    assert.deepEqual((await q(`select words from public.daily_picks`))[0].words, ['proof', 'decade'])
  })
})
await test('a bad item makes the whole import fail and change nothing', async () => {
  const before = await as(B, async ({ q }) => (await q(`select count(*)::int as n from public.challenges`))[0].n)
  const broken = { ...backup, logs: [], words: [], challenges: [{ ...backup.challenges[0], id: 'bbbbbbbb-0000-4000-8000-0000000000ff', platform: 'leetcode' }] }
  await rejects(as(B, ({ q }) => q(`select public.import_data($1, false)`, [JSON.stringify(broken)])), /invalid input value for enum/, 'bad platform')
  const after = await as(B, async ({ q }) => (await q(`select count(*)::int as n from public.challenges`))[0].n)
  assert.equal(after, before)
})
await test('import with replace deletes only the caller’s old data', async () => {
  const aLogsBefore = (await db.query(`select count(*)::int as n from public.log_entries where user_id = $1`, [A])).rows[0].n
  const replaced = { ...backup, logs: backup.logs.map((l) => ({ ...l, id: 'cccccccc-0000-4000-8000-000000000001' })), challenges: [], words: [] }
  const counts = await as(B, async ({ q }) => (await q(`select public.import_data($1, true) as c`, [JSON.stringify(replaced)]))[0].c)
  assert.equal(counts.logs, 1)
  await as(B, async ({ q }) => {
    assert.equal((await q(`select * from public.challenges`)).length, 0, 'B old challenges should be gone')
    assert.equal((await q(`select * from public.words`)).length, 0, 'B old words should be gone')
  })
  const aLogsAfter = (await db.query(`select count(*)::int as n from public.log_entries where user_id = $1`, [A])).rows[0].n
  assert.equal(aLogsAfter, aLogsBefore, 'A data must not change')
})

console.log('\nAccount deletion')
await test('deleting a user deletes all their rows (cascade)', async () => {
  await db.query(`delete from auth.users where id = $1`, [B])
  const left = (
    await db.query(`
      select (select count(*) from public.log_entries where user_id = $1)
           + (select count(*) from public.chapters where user_id = $1)
           + (select count(*) from public.words where user_id = $1)
           + (select count(*) from public.known_words where user_id = $1)
           + (select count(*) from public.user_settings where user_id = $1)
           + (select count(*) from public.daily_picks where user_id = $1) as n`, [B])
  ).rows[0].n
  assert.equal(Number(left), 0)
})

console.log(`\n${passed} passed${process.exitCode ? ', some FAILED' : ''}`)
