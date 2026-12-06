-- Поля для отслеживания контактов с рекрутерами и канала отклика в таблице вакансий.

alter table public.applications
  add column if not exists recruiter_name text,
  add column if not exists recruiter_contact text,
  add column if not exists source_channel text
    check (source_channel in ('telegram', 'linkedin', 'rabota_by', 'hh', 'company_site', 'referral', 'other'));

comment on column public.applications.recruiter_name is
  'Имя рекрутера или контактного лица по вакансии.';

comment on column public.applications.recruiter_contact is
  'Контакт рекрутера (Telegram @username, ссылка на LinkedIn, email или телефон).';

comment on column public.applications.source_channel is
  'Канал отклика: telegram, linkedin, rabota_by, hh, company_site, referral, other.';
