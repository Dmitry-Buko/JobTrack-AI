-- Раздел «Практика дня» (ежедневный тренажёр в стиле Taakt):
-- история завершённых серий (для стриков, XP и 7-дневной активности)
-- и прогресс по вопросам встроенного банка (интервальное повторение ошибок).

create table public.daily_practice_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  practice_date date not null,
  track text not null
    check (track in (
      'mixed',
      'javascript',
      'typescript',
      'react',
      'redux_toolkit',
      'html_css',
      'browser_apis',
      'networking'
    )),
  source text not null default 'bank'
    check (source in ('bank', 'ai')),
  difficulty text not null default 'junior_plus'
    check (difficulty in ('junior', 'junior_plus', 'middle')),
  total_questions integer not null check (total_questions between 1 and 20),
  correct_count integer not null check (correct_count >= 0 and correct_count <= total_questions),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  duration_sec integer check (duration_sec is null or duration_sec >= 0),
  items jsonb not null default '[]'::jsonb,
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

comment on table public.daily_practice_runs is
  'Завершённые серии ежедневного тренажёра (Практика дня): дата, трек, счёт, XP и снимок ответов.';

create index daily_practice_runs_user_date_idx
  on public.daily_practice_runs (user_id, practice_date desc, completed_at desc);

alter table public.daily_practice_runs enable row level security;

create policy daily_practice_runs_select_own on public.daily_practice_runs
  for select using (auth.uid() = user_id);

create policy daily_practice_runs_insert_own on public.daily_practice_runs
  for insert with check (auth.uid() = user_id);

create policy daily_practice_runs_delete_own on public.daily_practice_runs
  for delete using (auth.uid() = user_id);

-- Прогресс по вопросам встроенного банка: позволяет не повторять одни и те же
-- задачи каждый день и в первую очередь возвращать вопросы с ошибками.
create table public.daily_practice_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id text not null check (char_length(trim(question_id)) between 1 and 80),
  topic text not null
    check (topic in (
      'javascript',
      'typescript',
      'react',
      'redux_toolkit',
      'html_css',
      'browser_apis',
      'networking'
    )),
  attempts integer not null default 0 check (attempts >= 0),
  correct_attempts integer not null default 0 check (correct_attempts >= 0 and correct_attempts <= attempts),
  last_correct boolean not null default false,
  last_seen_at timestamptz not null default now(),
  next_review_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

comment on table public.daily_practice_progress is
  'Прогресс и интервальное повторение по вопросам встроенного банка «Практики дня».';

create index daily_practice_progress_user_review_idx
  on public.daily_practice_progress (user_id, last_correct, next_review_at asc);

alter table public.daily_practice_progress enable row level security;

create policy daily_practice_progress_select_own on public.daily_practice_progress
  for select using (auth.uid() = user_id);

create policy daily_practice_progress_insert_own on public.daily_practice_progress
  for insert with check (auth.uid() = user_id);

create policy daily_practice_progress_update_own on public.daily_practice_progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy daily_practice_progress_delete_own on public.daily_practice_progress
  for delete using (auth.uid() = user_id);
