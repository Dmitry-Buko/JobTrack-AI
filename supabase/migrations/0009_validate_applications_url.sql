-- Валидация ограничения из миграции 0007: check начнёт действовать
-- и на существующих строках (новые вставки он проверял и с not valid).
-- На 2026-11-18 в public.applications нет url вне http(s)
-- (select count(*) ... where url !~* '^https?://' = 0), чистка не потребовалась.

alter table public.applications
  validate constraint applications_url_http_check;
