import { CalendarClock, Check, GripVertical, Pencil, User, X } from 'lucide-react';
import { useState } from 'react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { cn, formatDueDate, formatSalaryRange, isOverdue } from '@/lib/utils';
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_META,
  PRIORITIES,
  PRIORITY_LABELS,
  SOURCE_CHANNELS,
  SOURCE_CHANNEL_LABELS,
  type Application,
  type ApplicationPriority,
  type ApplicationStatus,
  type ApplicationUpdate,
  type SourceChannel,
} from '@/types/application';

import { PriorityBadge } from './PriorityBadge';
import { StatusMenu } from './StatusMenu';

const KANBAN_CARD_TYPE = 'APPLICATION_CARD';

interface DragCardItem {
  id: string;
  status: ApplicationStatus;
}

export interface KanbanBoardProps {
  applications: Application[];
  onUpdate: (application: Application, changes: ApplicationUpdate) => Promise<void> | void;
  statusDisabled?: boolean;
}

interface KanbanCardProps {
  application: Application;
  onUpdate: (changes: ApplicationUpdate) => Promise<void> | void;
  statusDisabled?: boolean;
}

const COMPACT_INPUT =
  'w-full rounded-lg bg-surface-muted px-2.5 py-1.5 text-[16px] sm:text-[13px] text-text ' +
  'placeholder:text-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/60';

function KanbanCard({ application, onUpdate, statusDisabled }: KanbanCardProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [position, setPosition] = useState(application.position);
  const [company, setCompany] = useState(application.company);
  const [recruiterName, setRecruiterName] = useState(application.recruiter_name ?? '');
  const [recruiterContact, setRecruiterContact] = useState(application.recruiter_contact ?? '');
  const [sourceChannel, setSourceChannel] = useState<SourceChannel | ''>(
    application.source_channel ?? '',
  );
  const [priority, setPriority] = useState<ApplicationPriority>(application.priority);
  const [appliedAt, setAppliedAt] = useState(application.applied_at?.slice(0, 10) ?? '');
  const [nextActionAt, setNextActionAt] = useState(application.next_action_at?.slice(0, 10) ?? '');
  const [notes, setNotes] = useState(application.notes ?? '');

  const [{ isDragging }, dragRef] = useDrag<DragCardItem, void, { isDragging: boolean }>(
    () => ({
      type: KANBAN_CARD_TYPE,
      item: { id: application.id, status: application.status },
      canDrag: !editing,
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
      }),
    }),
    [application.id, application.status, editing],
  );

  const openEditor = () => {
    setPosition(application.position);
    setCompany(application.company);
    setRecruiterName(application.recruiter_name ?? '');
    setRecruiterContact(application.recruiter_contact ?? '');
    setSourceChannel(application.source_channel ?? '');
    setPriority(application.priority);
    setAppliedAt(application.applied_at?.slice(0, 10) ?? '');
    setNextActionAt(application.next_action_at?.slice(0, 10) ?? '');
    setNotes(application.notes ?? '');
    setEditing(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedCompany = company.trim();
    const trimmedPosition = position.trim();
    if (!trimmedCompany || !trimmedPosition) return;

    setSaving(true);
    try {
      await onUpdate({
        company: trimmedCompany.slice(0, 120),
        position: trimmedPosition.slice(0, 120),
        recruiter_name: recruiterName.trim() || null,
        recruiter_contact: recruiterContact.trim() || null,
        source_channel: sourceChannel || null,
        priority,
        applied_at: appliedAt || null,
        next_action_at: nextActionAt || null,
        notes: notes.trim() || null,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <div className="squircle glass-card rounded-[16px] p-3 shadow-pop ring-1 ring-accent/40">
        <form onSubmit={(e) => void handleSave(e)} className="space-y-2">
          <input
            type="text"
            required
            aria-label="Должность"
            placeholder="Должность *"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            className={cn(COMPACT_INPUT, 'font-semibold')}
          />
          <input
            type="text"
            required
            aria-label="Компания"
            placeholder="Компания *"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className={COMPACT_INPUT}
          />
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              aria-label="Имя рекрутера"
              placeholder="Рекрутер"
              value={recruiterName}
              onChange={(e) => setRecruiterName(e.target.value)}
              className={COMPACT_INPUT}
            />
            <select
              aria-label="Канал отклика"
              value={sourceChannel}
              onChange={(e) => setSourceChannel(e.target.value as SourceChannel | '')}
              className={COMPACT_INPUT}
            >
              <option value="">Канал</option>
              {SOURCE_CHANNELS.map((ch) => (
                <option key={ch} value={ch}>
                  {SOURCE_CHANNEL_LABELS[ch]}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            aria-label="Контакт рекрутера"
            placeholder="Контакт (@tg, email, ссылка)"
            value={recruiterContact}
            onChange={(e) => setRecruiterContact(e.target.value)}
            className={COMPACT_INPUT}
          />
          <select
            aria-label="Приоритет"
            value={priority}
            onChange={(e) => setPriority(e.target.value as ApplicationPriority)}
            className={COMPACT_INPUT}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                Приоритет: {PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <span className="mb-0.5 block text-[11px] text-muted">Отклик</span>
              <input
                type="date"
                aria-label="Дата отклика"
                value={appliedAt}
                onChange={(e) => setAppliedAt(e.target.value)}
                className={cn(COMPACT_INPUT, 'tabular px-2 text-[12px]')}
              />
            </div>
            <div>
              <span className="mb-0.5 block text-[11px] text-muted">Срок</span>
              <input
                type="date"
                aria-label="Срок следующего действия"
                value={nextActionAt}
                onChange={(e) => setNextActionAt(e.target.value)}
                className={cn(COMPACT_INPUT, 'tabular px-2 text-[12px]')}
              />
            </div>
          </div>
          <textarea
            rows={2}
            aria-label="Комментарий"
            placeholder="Комментарий…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={COMPACT_INPUT}
          />
          <div className="flex items-center justify-end gap-1.5 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditing(false)}
              icon={<X className="size-3.5" aria-hidden />}
            >
              Отмена
            </Button>
            <Button
              type="submit"
              size="sm"
              loading={saving}
              icon={<Check className="size-3.5" aria-hidden />}
            >
              Сохранить
            </Button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div
      ref={(node) => {
        dragRef(node);
      }}
      className={cn(
        'squircle glass-card cursor-grab space-y-2.5 rounded-[16px] p-3.5',
        'transition duration-200 ease-[var(--ease-ios)] active:cursor-grabbing',
        isDragging ? 'scale-[0.98] opacity-45 ring-2 ring-accent/50' : 'hover:shadow-pop',
      )}
    >
      {/* Отдельная верхняя строка: ручка + статус + редактирование — никогда не перекрывает заголовок */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <GripVertical
            className="size-4 shrink-0 text-muted/70"
            strokeWidth={1.75}
            aria-hidden
          />
          <StatusMenu
            value={application.status}
            onChange={(status) => void onUpdate({ status })}
            disabled={statusDisabled}
            size="sm"
            align="left"
            label={`Статус вакансии ${application.company}: изменить`}
          />
        </div>
        <button
          type="button"
          onClick={openEditor}
          title="Редактировать карточку"
          aria-label={`Редактировать вакансию ${application.company} — ${application.position}`}
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface-muted hover:text-text"
        >
          <Pencil className="size-3.5" strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      {/* Основной контент карточки без перекрытий */}
      <Link
        to={`/applications/${application.id}`}
        className="block space-y-1.5 rounded-lg outline-none transition hover:opacity-90"
        aria-label={`Открыть вакансию: ${application.company} — ${application.position}`}
      >
        <h3 className="line-clamp-2 text-[15px] leading-snug font-semibold text-text">
          {application.position}
        </h3>
        <p className="truncate text-[13px] text-muted">{application.company}</p>
        {(application.recruiter_name || application.source_channel) && (
          <p className="flex items-center gap-1 truncate text-[12px] text-muted">
            <User className="size-3 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="truncate">
              {[
                application.recruiter_name,
                application.source_channel ? SOURCE_CHANNEL_LABELS[application.source_channel] : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </p>
        )}
        {(application.salary_min != null || application.salary_max != null) && (
          <p className="tabular text-[13px] text-muted">
            {formatSalaryRange(application.salary_min, application.salary_max)}
          </p>
        )}
        {application.notes && (
          <p className="line-clamp-2 text-[12px] leading-snug text-muted/90">
            {application.notes}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <PriorityBadge priority={application.priority} />
          {application.next_action_at && (
            <span
              className={`inline-flex items-center gap-1 text-[12px] font-medium ${
                isOverdue(application.next_action_at) ? 'text-danger-strong' : 'text-warning-strong'
              }`}
            >
              <CalendarClock className="size-3" strokeWidth={1.75} aria-hidden />
              {formatDueDate(application.next_action_at)}
            </span>
          )}
        </div>
      </Link>
    </div>
  );
}

function KanbanColumn({
  status,
  applications,
  onUpdate,
  onDropCard,
  statusDisabled,
}: {
  status: ApplicationStatus;
  applications: Application[];
  onUpdate: (application: Application, changes: ApplicationUpdate) => Promise<void> | void;
  onDropCard: (applicationId: string, targetStatus: ApplicationStatus) => void;
  statusDisabled?: boolean;
}) {
  const meta = APPLICATION_STATUS_META[status];

  const [{ isOver, canDrop }, dropRef] = useDrop<
    DragCardItem,
    void,
    { isOver: boolean; canDrop: boolean }
  >(
    () => ({
      accept: KANBAN_CARD_TYPE,
      canDrop: (item) => item.status !== status,
      drop: (item) => {
        if (item.status !== status) {
          onDropCard(item.id, status);
        }
      },
      collect: (monitor) => ({
        isOver: monitor.isOver(),
        canDrop: monitor.canDrop(),
      }),
    }),
    [status, onDropCard],
  );

  return (
    <section
      ref={(node) => {
        dropRef(node);
      }}
      aria-label={`${meta.label} (${applications.length})`}
      className={cn(
        'flex w-[300px] shrink-0 flex-col gap-2.5 rounded-card p-2.5 transition duration-200 ease-[var(--ease-ios)]',
        isOver && canDrop
          ? 'bg-accent-soft/80 ring-2 ring-accent/50'
          : 'bg-black/[0.045] ring-1 ring-black/[0.04] dark:bg-white/[0.045] dark:ring-white/[0.06]',
      )}
    >
      <header className="flex items-center justify-between gap-2 px-1.5 pt-1">
        <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-text">
          <span className={cn('size-2 rounded-full', meta.dotClass)} aria-hidden />
          {meta.label}
        </span>
        <span className="tabular rounded-full bg-surface/90 px-2 py-0.5 text-[12px] font-semibold text-muted">
          {applications.length}
        </span>
      </header>
      <div className="flex min-h-24 flex-col gap-2.5">
        {applications.map((application) => (
          <KanbanCard
            key={application.id}
            application={application}
            onUpdate={(changes) => onUpdate(application, changes)}
            statusDisabled={statusDisabled}
          />
        ))}
        {applications.length === 0 && (
          <p className="rounded-[16px] px-3 py-6 text-center text-[13px] text-muted">
            {isOver && canDrop ? 'Отпустите, чтобы переместить сюда' : 'Пусто — перетащите карточку сюда'}
          </p>
        )}
      </div>
    </section>
  );
}

/**
 * Kanban-доска на react-dnd: 7 колонок статусов, перетаскивание карточек между колонками
 * и ручное редактирование любой карточки прямо на доске.
 */
export function KanbanBoard({ applications, onUpdate, statusDisabled }: KanbanBoardProps) {
  const handleDropCard = (applicationId: string, targetStatus: ApplicationStatus) => {
    const application = applications.find((item) => item.id === applicationId);
    if (!application || application.status === targetStatus) return;
    void onUpdate(application, { status: targetStatus });
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="overflow-x-auto pb-2" role="region" aria-label="Kanban-доска вакансий по статусам">
        <div className="flex w-max gap-3 px-0.5 pb-2">
          {APPLICATION_STATUSES.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              applications={applications.filter((item) => item.status === status)}
              onUpdate={onUpdate}
              onDropCard={handleDropCard}
              statusDisabled={statusDisabled}
            />
          ))}
        </div>
      </div>
    </DndProvider>
  );
}
