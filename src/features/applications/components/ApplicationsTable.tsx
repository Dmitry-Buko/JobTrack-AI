import {
  CalendarPlus,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  cn,
  isOverdue,
  localDateString,
  safeExternalUrl,
} from '@/lib/utils';
import {
  PRIORITIES,
  PRIORITY_BADGE_CLASSES,
  PRIORITY_LABELS,
  SOURCE_CHANNELS,
  SOURCE_CHANNEL_LABELS,
  type Application,
  type ApplicationInsert,
  type ApplicationPriority,
  type ApplicationStatus,
  type ApplicationUpdate,
  type SourceChannel,
} from '@/types/application';

import { downloadApplicationIcs } from '../lib/ics';
import { StatusMenu } from './StatusMenu';

export interface ApplicationsTableProps {
  applications: Application[];
  onUpdate: (application: Application, changes: ApplicationUpdate) => Promise<void> | void;
  onCreate: (input: ApplicationInsert) => Promise<void>;
  onDelete: (application: Application) => Promise<void>;
}

const CELL_INPUT_BASE =
  'w-full rounded-lg bg-transparent px-2 py-1 text-[14px] text-text transition ' +
  'placeholder:text-subtle hover:bg-surface-muted/60 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/60';

const MOBILE_INPUT_BASE =
  'w-full rounded-lg bg-surface-muted/70 px-2.5 py-2 text-[16px] text-text transition ' +
  'placeholder:text-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/60';

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
    return window.matchMedia('(min-width: 768px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(min-width: 768px)');
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    setIsDesktop(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

function contactHref(contact: string | null | undefined): string | null {
  if (!contact) return null;
  const trimmed = contact.trim();
  if (!trimmed) return null;
  const http = safeExternalUrl(trimmed);
  if (http) return http;
  if (/^@[a-zA-Z0-9_]{4,32}$/.test(trimmed)) {
    return `https://t.me/${trimmed.slice(1)}`;
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return `mailto:${trimmed}`;
  }
  return null;
}

interface EditableRowProps {
  application: Application;
  onUpdate: (changes: ApplicationUpdate) => void;
  onRequestDelete: () => void;
}

function EditableRow({ application, onUpdate, onRequestDelete }: EditableRowProps) {
  const overdue = isOverdue(application.next_action_at);
  const recruiterLink = contactHref(application.recruiter_contact);

  const commitText = (
    field: 'company' | 'position' | 'recruiter_name' | 'recruiter_contact' | 'notes',
    rawValue: string,
    required = false,
  ) => {
    const trimmed = rawValue.trim();
    const current = (application[field] ?? '').trim();
    if (trimmed === current) return;
    if (required && !trimmed) return;
    onUpdate({ [field]: trimmed === '' ? null : trimmed } as ApplicationUpdate);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur();
    } else if (event.key === 'Escape') {
      event.currentTarget.value = event.currentTarget.defaultValue;
      event.currentTarget.blur();
    }
  };

  return (
    <tr className="group align-top transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.02]">
      {/* Вакансия и компания */}
      <td className="min-w-[210px] px-3 py-2.5">
        <div className="flex items-start gap-1">
          <div className="min-w-0 flex-1 space-y-0.5">
            <input
              key={`pos-${application.id}-${application.position}`}
              type="text"
              defaultValue={application.position}
              aria-label="Должность"
              placeholder="Должность"
              maxLength={120}
              onKeyDown={handleKeyDown}
              onBlur={(e) => commitText('position', e.target.value, true)}
              className={cn(CELL_INPUT_BASE, 'font-semibold')}
            />
            <input
              key={`cmp-${application.id}-${application.company}`}
              type="text"
              defaultValue={application.company}
              aria-label="Компания"
              placeholder="Компания"
              maxLength={120}
              onKeyDown={handleKeyDown}
              onBlur={(e) => commitText('company', e.target.value, true)}
              className={cn(CELL_INPUT_BASE, 'text-[13px] text-muted')}
            />
          </div>
          <Link
            to={`/applications/${application.id}`}
            title="Открыть карточку вакансии"
            aria-label={`Открыть карточку: ${application.company} — ${application.position}`}
            className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface-muted hover:text-accent"
          >
            <ExternalLink className="size-3.5" strokeWidth={1.75} aria-hidden />
          </Link>
        </div>
      </td>

      {/* Рекрутер и канал */}
      <td className="min-w-[190px] px-2 py-2.5">
        <div className="space-y-1">
          <input
            key={`rec-${application.id}-${application.recruiter_name ?? ''}`}
            type="text"
            defaultValue={application.recruiter_name ?? ''}
            aria-label="Имя рекрутера"
            placeholder="Имя рекрутера"
            maxLength={120}
            onKeyDown={handleKeyDown}
            onBlur={(e) => commitText('recruiter_name', e.target.value)}
            className={cn(CELL_INPUT_BASE, 'text-[13px]')}
          />
          <div className="flex items-center gap-1">
            <input
              key={`cnt-${application.id}-${application.recruiter_contact ?? ''}`}
              type="text"
              defaultValue={application.recruiter_contact ?? ''}
              aria-label="Контакт рекрутера"
              placeholder="@telegram / ссылка"
              maxLength={200}
              onKeyDown={handleKeyDown}
              onBlur={(e) => commitText('recruiter_contact', e.target.value)}
              className={cn(CELL_INPUT_BASE, 'text-[12px] text-muted')}
            />
            {recruiterLink && (
              <a
                href={recruiterLink}
                target="_blank"
                rel="noopener noreferrer"
                title="Открыть контакт рекрутера"
                aria-label="Открыть контакт рекрутера"
                className="flex size-6 shrink-0 items-center justify-center rounded-full text-accent transition hover:bg-accent-soft"
              >
                <ExternalLink className="size-3" strokeWidth={1.75} aria-hidden />
              </a>
            )}
          </div>
          <select
            aria-label="Канал отклика"
            value={application.source_channel ?? ''}
            onChange={(e) =>
              onUpdate({
                source_channel: (e.target.value || null) as SourceChannel | null,
              })
            }
            className="w-full rounded-lg bg-surface-muted/60 px-2 py-1 text-[12px] text-muted transition hover:bg-surface-muted focus:bg-surface focus:text-text focus:outline-none focus:ring-2 focus:ring-accent/60"
          >
            <option value="">Канал не указан</option>
            {SOURCE_CHANNELS.map((channel) => (
              <option key={channel} value={channel}>
                {SOURCE_CHANNEL_LABELS[channel]}
              </option>
            ))}
          </select>
        </div>
      </td>

      {/* Статус */}
      <td className="whitespace-nowrap px-2 py-3">
        <StatusMenu
          value={application.status}
          onChange={(status: ApplicationStatus) => onUpdate({ status })}
          size="sm"
          label={`Статус вакансии ${application.company}: изменить`}
        />
      </td>

      {/* Приоритет */}
      <td className="whitespace-nowrap px-2 py-3">
        <select
          aria-label="Приоритет"
          value={application.priority}
          onChange={(e) =>
            onUpdate({ priority: e.target.value as ApplicationPriority })
          }
          className={cn(
            'cursor-pointer rounded-full px-2.5 py-1 text-[12px] font-medium transition focus:outline-none focus:ring-2 focus:ring-accent/60',
            PRIORITY_BADGE_CLASSES[application.priority],
          )}
        >
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority} className="bg-surface text-text">
              {PRIORITY_LABELS[priority]}
            </option>
          ))}
        </select>
      </td>

      {/* Дата отклика */}
      <td className="whitespace-nowrap px-2 py-2.5">
        <input
          type="date"
          aria-label="Дата отклика"
          value={application.applied_at?.slice(0, 10) ?? ''}
          onChange={(e) => onUpdate({ applied_at: e.target.value || null })}
          className={cn(CELL_INPUT_BASE, 'tabular w-[136px] text-[13px]')}
        />
      </td>

      {/* Срок / Follow-up */}
      <td className="whitespace-nowrap px-2 py-2.5">
        <div className="flex items-center gap-1">
          <input
            type="date"
            aria-label="Срок следующего действия"
            value={application.next_action_at?.slice(0, 10) ?? ''}
            onChange={(e) => onUpdate({ next_action_at: e.target.value || null })}
            className={cn(
              CELL_INPUT_BASE,
              'tabular w-[136px] text-[13px]',
              overdue && 'font-medium text-danger-strong',
              !overdue && application.next_action_at && 'font-medium text-warning-strong',
            )}
          />
          {application.next_action_at && (
            <button
              type="button"
              onClick={() => downloadApplicationIcs(application)}
              title="Добавить напоминание в календарь (.ics)"
              aria-label={`Добавить в календарь: ${application.company}`}
              className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface-muted hover:text-text"
            >
              <CalendarPlus className="size-3.5" strokeWidth={1.75} aria-hidden />
            </button>
          )}
        </div>
        {overdue && (
          <span className="mt-0.5 block px-2 text-[11px] font-medium text-danger-strong">
            просрочено
          </span>
        )}
      </td>

      {/* Комментарий */}
      <td className="min-w-[220px] px-2 py-2.5">
        <input
          key={`note-${application.id}-${application.notes ?? ''}`}
          type="text"
          defaultValue={application.notes ?? ''}
          aria-label="Комментарий"
          placeholder="Договорённости, вилка, итог…"
          maxLength={5000}
          onKeyDown={handleKeyDown}
          onBlur={(e) => commitText('notes', e.target.value)}
          className={cn(CELL_INPUT_BASE, 'text-[13px]')}
        />
      </td>

      {/* Удаление */}
      <td className="whitespace-nowrap px-2 py-3 text-right">
        <button
          type="button"
          onClick={onRequestDelete}
          title="Удалить строку"
          aria-label={`Удалить вакансию ${application.company} — ${application.position}`}
          className="flex size-7 items-center justify-center rounded-full text-muted opacity-60 transition hover:bg-danger-soft hover:text-danger-strong hover:opacity-100"
        >
          <Trash2 className="size-3.5" strokeWidth={1.75} aria-hidden />
        </button>
      </td>
    </tr>
  );
}

/** Мобильная редактируемая карточка-строка: все поля без горизонтального скролла и без автозума iOS. */
function EditableMobileRow({ application, onUpdate, onRequestDelete }: EditableRowProps) {
  const overdue = isOverdue(application.next_action_at);
  const recruiterLink = contactHref(application.recruiter_contact);

  const commitText = (
    field: 'company' | 'position' | 'recruiter_name' | 'recruiter_contact' | 'notes',
    rawValue: string,
    required = false,
  ) => {
    const trimmed = rawValue.trim();
    const current = (application[field] ?? '').trim();
    if (trimmed === current) return;
    if (required && !trimmed) return;
    onUpdate({ [field]: trimmed === '' ? null : trimmed } as ApplicationUpdate);
  };

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1 space-y-1.5">
          <input
            key={`m-pos-${application.id}-${application.position}`}
            type="text"
            defaultValue={application.position}
            aria-label="Должность"
            placeholder="Должность"
            maxLength={120}
            onBlur={(e) => commitText('position', e.target.value, true)}
            className={cn(MOBILE_INPUT_BASE, 'font-semibold')}
          />
          <input
            key={`m-cmp-${application.id}-${application.company}`}
            type="text"
            defaultValue={application.company}
            aria-label="Компания"
            placeholder="Компания"
            maxLength={120}
            onBlur={(e) => commitText('company', e.target.value, true)}
            className={cn(MOBILE_INPUT_BASE, 'text-muted')}
          />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Link
            to={`/applications/${application.id}`}
            title="Открыть карточку вакансии"
            aria-label={`Открыть карточку: ${application.company} — ${application.position}`}
            className="flex size-10 items-center justify-center rounded-full text-muted transition hover:bg-surface-muted hover:text-accent"
          >
            <ExternalLink className="size-4" strokeWidth={1.75} aria-hidden />
          </Link>
          <button
            type="button"
            onClick={onRequestDelete}
            title="Удалить"
            aria-label={`Удалить вакансию ${application.company} — ${application.position}`}
            className="flex size-10 items-center justify-center rounded-full text-muted transition hover:bg-danger-soft hover:text-danger-strong"
          >
            <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <StatusMenu
          value={application.status}
          onChange={(status: ApplicationStatus) => onUpdate({ status })}
          size="sm"
          label={`Статус вакансии ${application.company}: изменить`}
        />
        <select
          aria-label="Приоритет"
          value={application.priority}
          onChange={(e) => onUpdate({ priority: e.target.value as ApplicationPriority })}
          className={cn(
            'h-9 cursor-pointer rounded-full px-3 text-[13px] font-medium transition focus:outline-none focus:ring-2 focus:ring-accent/60',
            PRIORITY_BADGE_CLASSES[application.priority],
          )}
        >
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority} className="bg-surface text-text">
              {PRIORITY_LABELS[priority]}
            </option>
          ))}
        </select>
        <select
          aria-label="Канал отклика"
          value={application.source_channel ?? ''}
          onChange={(e) =>
            onUpdate({
              source_channel: (e.target.value || null) as SourceChannel | null,
            })
          }
          className="h-9 rounded-full bg-surface-muted px-3 text-[13px] text-text focus:outline-none focus:ring-2 focus:ring-accent/60"
        >
          <option value="">Канал не указан</option>
          {SOURCE_CHANNELS.map((channel) => (
            <option key={channel} value={channel}>
              {SOURCE_CHANNEL_LABELS[channel]}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <input
          key={`m-rec-${application.id}-${application.recruiter_name ?? ''}`}
          type="text"
          defaultValue={application.recruiter_name ?? ''}
          aria-label="Имя рекрутера"
          placeholder="Рекрутер"
          maxLength={120}
          onBlur={(e) => commitText('recruiter_name', e.target.value)}
          className={MOBILE_INPUT_BASE}
        />
        <div className="flex items-center gap-1">
          <input
            key={`m-cnt-${application.id}-${application.recruiter_contact ?? ''}`}
            type="text"
            defaultValue={application.recruiter_contact ?? ''}
            aria-label="Контакт рекрутера"
            placeholder="@tg / ссылка"
            maxLength={200}
            onBlur={(e) => commitText('recruiter_contact', e.target.value)}
            className={MOBILE_INPUT_BASE}
          />
          {recruiterLink && (
            <a
              href={recruiterLink}
              target="_blank"
              rel="noopener noreferrer"
              title="Открыть контакт рекрутера"
              aria-label="Открыть контакт рекрутера"
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-accent transition hover:bg-accent-soft"
            >
              <ExternalLink className="size-4" strokeWidth={1.75} aria-hidden />
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <span className="mb-1 block text-[12px] text-muted">Дата отклика</span>
          <input
            type="date"
            aria-label="Дата отклика"
            value={application.applied_at?.slice(0, 10) ?? ''}
            onChange={(e) => onUpdate({ applied_at: e.target.value || null })}
            className={cn(MOBILE_INPUT_BASE, 'tabular')}
          />
        </div>
        <div>
          <span className="mb-1 flex items-center justify-between text-[12px] text-muted">
            <span>Срок / Follow-up</span>
            {overdue && <span className="font-medium text-danger-strong">просрочено</span>}
          </span>
          <div className="flex items-center gap-1">
            <input
              type="date"
              aria-label="Срок следующего действия"
              value={application.next_action_at?.slice(0, 10) ?? ''}
              onChange={(e) => onUpdate({ next_action_at: e.target.value || null })}
              className={cn(
                MOBILE_INPUT_BASE,
                'tabular',
                overdue && 'font-medium text-danger-strong',
                !overdue && application.next_action_at && 'font-medium text-warning-strong',
              )}
            />
            {application.next_action_at && (
              <button
                type="button"
                onClick={() => downloadApplicationIcs(application)}
                title="Добавить напоминание в календарь (.ics)"
                aria-label={`Добавить в календарь: ${application.company}`}
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface-muted hover:text-text"
              >
                <CalendarPlus className="size-4" strokeWidth={1.75} aria-hidden />
              </button>
            )}
          </div>
        </div>
      </div>

      <input
        key={`m-note-${application.id}-${application.notes ?? ''}`}
        type="text"
        defaultValue={application.notes ?? ''}
        aria-label="Комментарий"
        placeholder="Комментарий, договорённости, вилка…"
        maxLength={5000}
        onBlur={(e) => commitText('notes', e.target.value)}
        className={MOBILE_INPUT_BASE}
      />
    </div>
  );
}

interface QuickDraft {
  company: string;
  position: string;
  recruiter_name: string;
  recruiter_contact: string;
  source_channel: SourceChannel | '';
  applied_at: string;
  next_action_at: string;
  notes: string;
}

const EMPTY_DRAFT = (): QuickDraft => ({
  company: '',
  position: '',
  recruiter_name: '',
  recruiter_contact: '',
  source_channel: 'telegram',
  applied_at: localDateString(),
  next_action_at: '',
  notes: '',
});

/**
 * Табличный вид вакансий и откликов к рекрутерам:
 * на десктопе — полная редактируемая таблица, на мобильных (< 768px) —
 * компактные редактируемые карточки-строки без горизонтального скролла.
 */
export function ApplicationsTable({
  applications,
  onUpdate,
  onCreate,
  onDelete,
}: ApplicationsTableProps) {
  const isDesktop = useIsDesktop();
  const [addingRow, setAddingRow] = useState(false);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<QuickDraft>(EMPTY_DRAFT);
  const [pendingDelete, setPendingDelete] = useState<Application | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleQuickCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    const company = draft.company.trim();
    const position = draft.position.trim();
    if (!company || !position) return;

    setCreating(true);
    try {
      await onCreate({
        company: company.slice(0, 120),
        position: position.slice(0, 120),
        url: null,
        description: null,
        location: null,
        work_format: null,
        salary_min: null,
        salary_max: null,
        status: 'applied',
        priority: 'medium',
        applied_at: draft.applied_at || null,
        next_action_at: draft.next_action_at || null,
        recruiter_name: draft.recruiter_name.trim() || null,
        recruiter_contact: draft.recruiter_contact.trim() || null,
        source_channel: draft.source_channel || null,
        notes: draft.notes.trim() || null,
      });
      setDraft(EMPTY_DRAFT());
      setAddingRow(false);
    } finally {
      setCreating(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDelete(pendingDelete);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const quickInputClass =
    'squircle h-11 sm:h-9 rounded-control bg-surface px-3 text-[16px] sm:text-[14px] text-text ring-1 ring-separator focus:outline-none focus:ring-2 focus:ring-accent/60';

  return (
    <div className="space-y-3">
      <div className="squircle overflow-hidden rounded-card bg-surface shadow-card">
        {isDesktop ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-separator bg-surface-muted/40 text-[12px] font-semibold tracking-[0.02em] text-muted uppercase">
                  <th className="px-4 py-3">Вакансия / Компания</th>
                  <th className="px-3 py-3">Рекрутер и канал</th>
                  <th className="px-3 py-3">Статус</th>
                  <th className="px-3 py-3">Приоритет</th>
                  <th className="px-3 py-3">Дата отклика</th>
                  <th className="px-3 py-3">Срок / Follow-up</th>
                  <th className="px-3 py-3">Комментарий</th>
                  <th className="w-10 px-2 py-3" aria-label="Действия" />
                </tr>
              </thead>
              <tbody className="divide-y divide-separator">
                {applications.map((application) => (
                  <EditableRow
                    key={application.id}
                    application={application}
                    onUpdate={(changes) => void onUpdate(application, changes)}
                    onRequestDelete={() => setPendingDelete(application)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="divide-y divide-separator">
            {applications.map((application) => (
              <EditableMobileRow
                key={application.id}
                application={application}
                onUpdate={(changes) => void onUpdate(application, changes)}
                onRequestDelete={() => setPendingDelete(application)}
              />
            ))}
          </div>
        )}

        <div className="border-t border-separator bg-surface-muted/20 px-4 py-3">
          {addingRow ? (
            <form onSubmit={(e) => void handleQuickCreate(e)} className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  required
                  placeholder="Компания *"
                  value={draft.company}
                  onChange={(e) => setDraft((d) => ({ ...d, company: e.target.value }))}
                  className={quickInputClass}
                />
                <input
                  type="text"
                  required
                  placeholder="Должность *"
                  value={draft.position}
                  onChange={(e) => setDraft((d) => ({ ...d, position: e.target.value }))}
                  className={quickInputClass}
                />
                <input
                  type="text"
                  placeholder="Рекрутер (имя)"
                  value={draft.recruiter_name}
                  onChange={(e) => setDraft((d) => ({ ...d, recruiter_name: e.target.value }))}
                  className={quickInputClass}
                />
                <input
                  type="text"
                  placeholder="Контакт (@tg, email, ссылка)"
                  value={draft.recruiter_contact}
                  onChange={(e) => setDraft((d) => ({ ...d, recruiter_contact: e.target.value }))}
                  className={quickInputClass}
                />
                <select
                  aria-label="Канал отклика"
                  value={draft.source_channel}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, source_channel: e.target.value as SourceChannel | '' }))
                  }
                  className={quickInputClass}
                >
                  <option value="">Канал не указан</option>
                  {SOURCE_CHANNELS.map((channel) => (
                    <option key={channel} value={channel}>
                      {SOURCE_CHANNEL_LABELS[channel]}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  aria-label="Дата отклика"
                  title="Дата отклика"
                  value={draft.applied_at}
                  onChange={(e) => setDraft((d) => ({ ...d, applied_at: e.target.value }))}
                  className={cn(quickInputClass, 'tabular')}
                />
                <input
                  type="date"
                  aria-label="Срок следующего действия"
                  title="Срок следующего действия (Follow-up)"
                  value={draft.next_action_at}
                  onChange={(e) => setDraft((d) => ({ ...d, next_action_at: e.target.value }))}
                  className={cn(quickInputClass, 'tabular')}
                />
                <input
                  type="text"
                  placeholder="Комментарий"
                  value={draft.notes}
                  onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
                  className={quickInputClass}
                />
              </div>
              <div className="flex items-center gap-2">
                <Button type="submit" size="sm" loading={creating} icon={<Plus className="size-4" aria-hidden />}>
                  Добавить отклик
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAddingRow(false);
                    setDraft(EMPTY_DRAFT());
                  }}
                >
                  Отмена
                </Button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingRow(true)}
              className="inline-flex min-h-9 items-center gap-1.5 text-[14px] font-medium text-accent transition hover:text-accent-hover"
            >
              <Plus className="size-4" strokeWidth={2} aria-hidden />
              Быстро добавить отклик в таблицу
            </button>
          )}
        </div>
      </div>

      <p className="px-1 text-[12px] text-muted">
        Любое поле можно изменить прямо здесь — изменения сохраняются автоматически.
      </p>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Удалить вакансию?"
        message={
          pendingDelete
            ? `«${pendingDelete.position}» в компании «${pendingDelete.company}» будет удалена безвозвратно.`
            : ''
        }
        confirmLabel="Удалить"
        danger
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
