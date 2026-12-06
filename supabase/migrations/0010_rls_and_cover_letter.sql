-- Усиление RLS-проверок владения связанными вакансиями, колонка черновика
-- сопроводительного письма и нормализация формата старых текстовых сессий.

-- 1. Черновик сопроводительного письма в вакансии (nullable, обратная совместимость).
alter table public.applications
  add column if not exists cover_letter text;

comment on column public.applications.cover_letter is
  'Последнее сгенерированное или отредактированное сопроводительное письмо по вакансии.';

-- Проверка диапазона зарплаты на уровне БД (дополняет клиентскую zod-проверку).
alter table public.applications
  add constraint applications_salary_range_check
  check (salary_min is null or salary_max is null or salary_min <= salary_max)
  not valid;

-- 2. RLS на application_analyses: проверяем принадлежность и записи, и вакансии.
drop policy if exists application_analyses_insert_own on public.application_analyses;

create policy application_analyses_insert_own on public.application_analyses
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  );

create policy application_analyses_delete_own on public.application_analyses
  for delete using (auth.uid() = user_id);

-- 3. RLS на interview_sessions: привязанная вакансия (если указана) должна принадлежать пользователю.
drop policy if exists interview_sessions_insert_own on public.interview_sessions;
drop policy if exists interview_sessions_update_own on public.interview_sessions;

create policy interview_sessions_insert_own on public.interview_sessions
  for insert with check (
    auth.uid() = user_id
    and (
      application_id is null
      or exists (
        select 1 from public.applications a
        where a.id = application_id and a.user_id = auth.uid()
      )
    )
  );

create policy interview_sessions_update_own on public.interview_sessions
  for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      application_id is null
      or exists (
        select 1 from public.applications a
        where a.id = application_id and a.user_id = auth.uid()
      )
    )
  );

-- 4. Переводим старые текстовые сессии (format IS NULL) на единый формат 'test'.
update public.interview_sessions
set format = 'test'
where mode = 'text' and format is null;
