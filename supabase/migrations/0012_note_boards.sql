-- Раздел «Заметки» (Whiteboard): доски по темам с JSONB-содержимым и RLS.

create table public.note_boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  slug text,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text,
  color text not null default 'blue'
    check (color in ('yellow', 'blue', 'cyan', 'purple', 'orange', 'emerald', 'indigo', 'rose', 'slate')),
  is_preset boolean not null default false,
  content jsonb not null default '{"version":1,"elements":[],"viewport":{"x":0,"y":0,"zoom":1}}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.note_boards is
  'Интерактивные доски заметок (Whiteboard) пользователя по предустановленным и кастомным темам.';

create index note_boards_user_updated_idx
  on public.note_boards (user_id, updated_at desc);

create unique index note_boards_user_slug_uniq
  on public.note_boards (user_id, slug)
  where slug is not null;

create trigger note_boards_set_updated_at
  before update on public.note_boards
  for each row execute function public.set_updated_at();

alter table public.note_boards enable row level security;

create policy note_boards_select_own on public.note_boards
  for select using (auth.uid() = user_id);

create policy note_boards_insert_own on public.note_boards
  for insert with check (auth.uid() = user_id);

create policy note_boards_update_own on public.note_boards
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy note_boards_delete_own on public.note_boards
  for delete using (auth.uid() = user_id);
