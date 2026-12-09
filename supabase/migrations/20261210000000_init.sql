-- =============================================================================
-- Learn Log: initial schema
--
-- Every table:
--   * id          uuid primary key
--   * user_id     owner, defaults to the signed-in user (auth.uid())
--   * created_at  / updated_at (updated by a trigger)
--   * Row Level Security: a signed-in user can only see and change their own rows.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------

create type public.platform as enum ('exercism', 'codewars', 'jsinfo');
create type public.challenge_status as enum ('solved', 'stuck', 'redo');
create type public.word_status as enum ('new', 'learning', 'learned');
create type public.review_direction as enum ('recognize', 'recall');

-- -----------------------------------------------------------------------------
-- Study log: one entry per study session, with the javascript.info chapters read
-- -----------------------------------------------------------------------------

create table public.log_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  study_date  date not null,
  minutes     integer not null default 0 check (minutes between 0 and 1440),
  note        text not null default '' check (char_length(note) <= 5000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index log_entries_user_date_idx on public.log_entries (user_id, study_date desc);

create table public.chapters (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_entry_id  uuid not null references public.log_entries (id) on delete cascade,
  position      smallint not null default 0 check (position >= 0),
  title         text not null check (char_length(title) between 1 and 300),
  url           text check (url is null or char_length(url) <= 2000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index chapters_log_entry_idx on public.chapters (log_entry_id, position);
create index chapters_user_idx on public.chapters (user_id);

-- -----------------------------------------------------------------------------
-- Coding challenges (Exercism, Codewars, javascript.info tasks)
-- -----------------------------------------------------------------------------

create table public.challenges (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  done_on     date not null,
  name        text not null check (char_length(name) between 1 and 300),
  platform    public.platform not null,
  difficulty  text not null default '' check (char_length(difficulty) <= 50),
  url         text not null default '' check (char_length(url) <= 2000),
  status      public.challenge_status not null default 'solved',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index challenges_user_date_idx on public.challenges (user_id, done_on desc);

-- -----------------------------------------------------------------------------
-- English words, and their spaced-repetition cards (one row per direction)
-- -----------------------------------------------------------------------------

create table public.words (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  english     text not null check (char_length(english) between 1 and 200),
  georgian    text not null check (char_length(georgian) between 1 and 500),
  examples    text[] not null default '{}',
  note        text not null default '' check (char_length(note) <= 5000),
  tags        text[] not null default '{}',
  added_on    date not null default current_date,
  status      public.word_status not null default 'new',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index words_user_added_idx on public.words (user_id, added_on desc);
create index words_user_english_idx on public.words (user_id, lower(english));

create table public.word_reviews (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  word_id           uuid not null references public.words (id) on delete cascade,
  direction         public.review_direction not null,
  box               smallint not null default 0 check (box between 0 and 7),
  due_on            date not null default current_date,
  correct           integer not null default 0 check (correct >= 0),
  wrong             integer not null default 0 check (wrong >= 0),
  last_reviewed_on  date,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (word_id, direction)
);

create index word_reviews_user_due_idx on public.word_reviews (user_id, due_on);

-- -----------------------------------------------------------------------------
-- Settings (one row per user, created on first save)
-- -----------------------------------------------------------------------------

create table public.user_settings (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  daily_word_count  smallint not null default 7 check (daily_word_count between 5 and 10),
  auto_speak        boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Today's words: words marked "I know it", and the words picked for each day
-- -----------------------------------------------------------------------------

create table public.known_words (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  word        text not null check (word = lower(word) and char_length(word) between 1 and 100),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, word)
);

create table public.daily_picks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pick_date   date not null,
  words       text[] not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, pick_date)
);

-- -----------------------------------------------------------------------------
-- updated_at triggers
-- -----------------------------------------------------------------------------

create trigger log_entries_updated_at before update on public.log_entries for each row execute function public.set_updated_at();
create trigger chapters_updated_at before update on public.chapters for each row execute function public.set_updated_at();
create trigger challenges_updated_at before update on public.challenges for each row execute function public.set_updated_at();
create trigger words_updated_at before update on public.words for each row execute function public.set_updated_at();
create trigger word_reviews_updated_at before update on public.word_reviews for each row execute function public.set_updated_at();
create trigger user_settings_updated_at before update on public.user_settings for each row execute function public.set_updated_at();
create trigger known_words_updated_at before update on public.known_words for each row execute function public.set_updated_at();
create trigger daily_picks_updated_at before update on public.daily_picks for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Access: only signed-in users (role "authenticated"), never anonymous visitors
-- -----------------------------------------------------------------------------

revoke all on table
  public.log_entries, public.chapters, public.challenges, public.words,
  public.word_reviews, public.user_settings, public.known_words, public.daily_picks
from anon;

grant select, insert, update, delete on table
  public.log_entries, public.chapters, public.challenges, public.words,
  public.word_reviews, public.user_settings, public.known_words, public.daily_picks
to authenticated;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- (select auth.uid()) is evaluated once per query instead of once per row.
-- -----------------------------------------------------------------------------

alter table public.log_entries   enable row level security;
alter table public.chapters      enable row level security;
alter table public.challenges    enable row level security;
alter table public.words         enable row level security;
alter table public.word_reviews  enable row level security;
alter table public.user_settings enable row level security;
alter table public.known_words   enable row level security;
alter table public.daily_picks   enable row level security;

-- Tables without a parent: the row must belong to the user.

create policy "Users read own log entries"   on public.log_entries for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own log entries"    on public.log_entries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own log entries" on public.log_entries for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own log entries" on public.log_entries for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read own challenges"   on public.challenges for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own challenges"    on public.challenges for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own challenges" on public.challenges for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own challenges" on public.challenges for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read own words"   on public.words for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own words"    on public.words for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own words" on public.words for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own words" on public.words for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read own settings"   on public.user_settings for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own settings"    on public.user_settings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own settings" on public.user_settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own settings" on public.user_settings for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read own known words"   on public.known_words for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own known words"    on public.known_words for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own known words" on public.known_words for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own known words" on public.known_words for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read own daily picks"   on public.daily_picks for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own daily picks"    on public.daily_picks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own daily picks" on public.daily_picks for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own daily picks" on public.daily_picks for delete to authenticated using ((select auth.uid()) = user_id);

-- Child tables: the row must belong to the user AND hang under the user's own parent row.

create policy "Users read own chapters" on public.chapters for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users add own chapters" on public.chapters for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.log_entries e where e.id = log_entry_id and e.user_id = (select auth.uid()))
  );
create policy "Users update own chapters" on public.chapters for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.log_entries e where e.id = log_entry_id and e.user_id = (select auth.uid()))
  );
create policy "Users delete own chapters" on public.chapters for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users read own word reviews" on public.word_reviews for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users add own word reviews" on public.word_reviews for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.words w where w.id = word_id and w.user_id = (select auth.uid()))
  );
create policy "Users update own word reviews" on public.word_reviews for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.words w where w.id = word_id and w.user_id = (select auth.uid()))
  );
create policy "Users delete own word reviews" on public.word_reviews for delete to authenticated
  using ((select auth.uid()) = user_id);

-- -----------------------------------------------------------------------------
-- Functions for writes that touch several rows. They run with the caller's
-- rights (security invoker), so all the policies above still apply, and each
-- call is one transaction: it fully succeeds or changes nothing.
-- -----------------------------------------------------------------------------

-- Creates or updates a study log entry and replaces its chapters.
-- p_chapters: [{ "id"?: uuid, "title": text, "url"?: text }]
create or replace function public.save_log_entry(
  p_id uuid,
  p_study_date date,
  p_minutes integer,
  p_note text,
  p_chapters jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if jsonb_typeof(p_chapters) is distinct from 'array' then
    raise exception 'p_chapters must be a JSON array';
  end if;

  insert into public.log_entries (id, study_date, minutes, note)
  values (p_id, p_study_date, coalesce(p_minutes, 0), coalesce(p_note, ''))
  on conflict (id) do update
    set study_date = excluded.study_date,
        minutes    = excluded.minutes,
        note       = excluded.note;

  delete from public.chapters where log_entry_id = p_id;

  insert into public.chapters (id, log_entry_id, position, title, url)
  select coalesce((c ->> 'id')::uuid, gen_random_uuid()),
         p_id,
         (ord - 1)::smallint,
         c ->> 'title',
         nullif(c ->> 'url', '')
  from jsonb_array_elements(p_chapters) with ordinality as t(c, ord);

  return p_id;
end;
$$;

-- Creates or updates a word together with its review cards.
-- p_word:    { id, english, georgian, examples[], note, tags[], added_on, status }
-- p_reviews: [{ direction, box, due_on, correct, wrong, last_reviewed_on? }]
--            Directions not in the list are removed (e.g. a reset locks "recall" again).
create or replace function public.save_word(p_word jsonb, p_reviews jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := (p_word ->> 'id')::uuid;
begin
  if v_id is null then
    raise exception 'p_word.id is required';
  end if;
  if jsonb_typeof(p_reviews) is distinct from 'array' then
    raise exception 'p_reviews must be a JSON array';
  end if;

  insert into public.words (id, english, georgian, examples, note, tags, added_on, status)
  values (
    v_id,
    p_word ->> 'english',
    p_word ->> 'georgian',
    array(select jsonb_array_elements_text(coalesce(p_word -> 'examples', '[]'::jsonb))),
    coalesce(p_word ->> 'note', ''),
    array(select jsonb_array_elements_text(coalesce(p_word -> 'tags', '[]'::jsonb))),
    coalesce((p_word ->> 'added_on')::date, current_date),
    coalesce((p_word ->> 'status')::public.word_status, 'new')
  )
  on conflict (id) do update
    set english  = excluded.english,
        georgian = excluded.georgian,
        examples = excluded.examples,
        note     = excluded.note,
        tags     = excluded.tags,
        added_on = excluded.added_on,
        status   = excluded.status;

  delete from public.word_reviews r
  where r.word_id = v_id
    and r.direction::text not in (select e ->> 'direction' from jsonb_array_elements(p_reviews) e);

  insert into public.word_reviews (word_id, direction, box, due_on, correct, wrong, last_reviewed_on)
  select v_id,
         (e ->> 'direction')::public.review_direction,
         coalesce((e ->> 'box')::smallint, 0),
         coalesce((e ->> 'due_on')::date, current_date),
         coalesce((e ->> 'correct')::integer, 0),
         coalesce((e ->> 'wrong')::integer, 0),
         (e ->> 'last_reviewed_on')::date
  from jsonb_array_elements(p_reviews) e
  on conflict (word_id, direction) do update
    set box              = excluded.box,
        due_on           = excluded.due_on,
        correct          = excluded.correct,
        wrong            = excluded.wrong,
        last_reviewed_on = excluded.last_reviewed_on;

  return v_id;
end;
$$;

-- Imports a full backup in one transaction and returns how many rows were added.
-- With p_replace = true, the user's current data is deleted first.
-- p_data: { logs: [{ id, study_date, minutes, note, chapters: [{ id?, title, url? }] }],
--           challenges: [{ id, done_on, name, platform, difficulty, url, status }],
--           words: [{ id, english, georgian, examples[], note, tags[], added_on, status,
--                     reviews: [{ direction, box, due_on, correct, wrong, last_reviewed_on? }] }],
--           known_words: [text], settings?: { daily_word_count, auto_speak },
--           daily_pick?: { pick_date, words[] } }
create or replace function public.import_data(p_data jsonb, p_replace boolean default false)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_logs integer := 0;
  v_chapters integer := 0;
  v_challenges integer := 0;
  v_words integer := 0;
  v_reviews integer := 0;
  v_known integer := 0;
begin
  if v_uid is null then
    raise exception 'You must be signed in to import data';
  end if;

  if p_replace then
    delete from public.log_entries where user_id = v_uid;  -- chapters are deleted by cascade
    delete from public.challenges  where user_id = v_uid;
    delete from public.words       where user_id = v_uid;  -- word_reviews are deleted by cascade
    delete from public.known_words where user_id = v_uid;
    delete from public.daily_picks where user_id = v_uid;
  end if;

  insert into public.log_entries (id, study_date, minutes, note)
  select (l ->> 'id')::uuid, (l ->> 'study_date')::date, coalesce((l ->> 'minutes')::integer, 0), coalesce(l ->> 'note', '')
  from jsonb_array_elements(coalesce(p_data -> 'logs', '[]'::jsonb)) l;
  get diagnostics v_logs = row_count;

  insert into public.chapters (id, log_entry_id, position, title, url)
  select coalesce((c ->> 'id')::uuid, gen_random_uuid()), (l ->> 'id')::uuid, (ord - 1)::smallint, c ->> 'title', nullif(c ->> 'url', '')
  from jsonb_array_elements(coalesce(p_data -> 'logs', '[]'::jsonb)) l,
       jsonb_array_elements(coalesce(l -> 'chapters', '[]'::jsonb)) with ordinality as t(c, ord);
  get diagnostics v_chapters = row_count;

  insert into public.challenges (id, done_on, name, platform, difficulty, url, status)
  select (c ->> 'id')::uuid, (c ->> 'done_on')::date, c ->> 'name', (c ->> 'platform')::public.platform,
         coalesce(c ->> 'difficulty', ''), coalesce(c ->> 'url', ''), (c ->> 'status')::public.challenge_status
  from jsonb_array_elements(coalesce(p_data -> 'challenges', '[]'::jsonb)) c;
  get diagnostics v_challenges = row_count;

  insert into public.words (id, english, georgian, examples, note, tags, added_on, status)
  select (w ->> 'id')::uuid, w ->> 'english', w ->> 'georgian',
         array(select jsonb_array_elements_text(coalesce(w -> 'examples', '[]'::jsonb))),
         coalesce(w ->> 'note', ''),
         array(select jsonb_array_elements_text(coalesce(w -> 'tags', '[]'::jsonb))),
         (w ->> 'added_on')::date, (w ->> 'status')::public.word_status
  from jsonb_array_elements(coalesce(p_data -> 'words', '[]'::jsonb)) w;
  get diagnostics v_words = row_count;

  insert into public.word_reviews (word_id, direction, box, due_on, correct, wrong, last_reviewed_on)
  select (w ->> 'id')::uuid, (r ->> 'direction')::public.review_direction, (r ->> 'box')::smallint,
         (r ->> 'due_on')::date, (r ->> 'correct')::integer, (r ->> 'wrong')::integer, (r ->> 'last_reviewed_on')::date
  from jsonb_array_elements(coalesce(p_data -> 'words', '[]'::jsonb)) w,
       jsonb_array_elements(coalesce(w -> 'reviews', '[]'::jsonb)) r;
  get diagnostics v_reviews = row_count;

  insert into public.known_words (word)
  select distinct lower(k)
  from jsonb_array_elements_text(coalesce(p_data -> 'known_words', '[]'::jsonb)) k
  on conflict (user_id, word) do nothing;
  get diagnostics v_known = row_count;

  if jsonb_typeof(p_data -> 'settings') = 'object' then
    insert into public.user_settings (daily_word_count, auto_speak)
    values (
      coalesce((p_data -> 'settings' ->> 'daily_word_count')::smallint, 7),
      coalesce((p_data -> 'settings' ->> 'auto_speak')::boolean, false)
    )
    on conflict (user_id) do update
      set daily_word_count = excluded.daily_word_count,
          auto_speak       = excluded.auto_speak;
  end if;

  if jsonb_typeof(p_data -> 'daily_pick') = 'object' then
    insert into public.daily_picks (pick_date, words)
    values (
      (p_data -> 'daily_pick' ->> 'pick_date')::date,
      array(select jsonb_array_elements_text(coalesce(p_data -> 'daily_pick' -> 'words', '[]'::jsonb)))
    )
    on conflict (user_id, pick_date) do update set words = excluded.words;
  end if;

  return jsonb_build_object(
    'logs', v_logs,
    'chapters', v_chapters,
    'challenges', v_challenges,
    'words', v_words,
    'reviews', v_reviews,
    'known_words', v_known
  );
end;
$$;

-- Functions: callable by signed-in users only.
revoke execute on function public.save_log_entry(uuid, date, integer, text, jsonb) from public, anon;
revoke execute on function public.save_word(jsonb, jsonb) from public, anon;
revoke execute on function public.import_data(jsonb, boolean) from public, anon;
grant execute on function public.save_log_entry(uuid, date, integer, text, jsonb) to authenticated;
grant execute on function public.save_word(jsonb, jsonb) to authenticated;
grant execute on function public.import_data(jsonb, boolean) to authenticated;
