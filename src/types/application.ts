import {
  Bookmark,
  CircleSlash,
  ClipboardList,
  Filter,
  Handshake,
  MessagesSquare,
  Send,
  type LucideIcon,
} from 'lucide-react';

export const APPLICATION_STATUSES = [
  'saved',
  'applied',
  'screening',
  'interview',
  'test_task',
  'offer',
  'rejected',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const WORK_FORMATS = ['office', 'remote', 'hybrid'] as const;
export type WorkFormat = (typeof WORK_FORMATS)[number];

export const PRIORITIES = ['low', 'medium', 'high'] as const;
export type ApplicationPriority = (typeof PRIORITIES)[number];

export const SOURCE_CHANNELS = [
  'telegram',
  'linkedin',
  'rabota_by',
  'hh',
  'company_site',
  'referral',
  'other',
] as const;
export type SourceChannel = (typeof SOURCE_CHANNELS)[number];

export const SOURCE_CHANNEL_LABELS: Record<SourceChannel, string> = {
  telegram: 'Telegram',
  linkedin: 'LinkedIn',
  rabota_by: 'rabota.by',
  hh: 'hh.ru',
  company_site: 'Сайт компании',
  referral: 'Реферал',
  other: 'Другое',
};

export interface StatusMeta {
  label: string;
  badgeClass: string;
  dotClass: string;
  /** Иконка статуса: различает статусы не только цветом. */
  icon: LucideIcon;
}

export const APPLICATION_STATUS_META: Record<ApplicationStatus, StatusMeta> = {
  saved: {
    label: 'Сохранена',
    badgeClass: 'bg-neutral-soft text-neutral-strong',
    dotClass: 'bg-neutral',
    icon: Bookmark,
  },
  applied: {
    label: 'Отклик отправлен',
    badgeClass: 'bg-sky-200/85 text-sky-950 dark:bg-sky-500/25 dark:text-sky-200',
    dotClass: 'bg-accent',
    icon: Send,
  },
  screening: {
    label: 'Первичный отбор',
    badgeClass: 'bg-amber-200/85 text-amber-950 dark:bg-amber-500/25 dark:text-amber-200',
    dotClass: 'bg-warning',
    icon: Filter,
  },
  interview: {
    label: 'Собеседование',
    badgeClass: 'bg-amber-300/85 text-amber-950 dark:bg-amber-500/30 dark:text-amber-100',
    dotClass: 'bg-warning',
    icon: MessagesSquare,
  },
  test_task: {
    label: 'Тестовое задание',
    badgeClass: 'bg-indigo-200/85 text-indigo-950 dark:bg-indigo-500/25 dark:text-indigo-200',
    dotClass: 'bg-indigo',
    icon: ClipboardList,
  },
  offer: {
    label: 'Оффер',
    badgeClass: 'bg-emerald-300/80 text-emerald-950 dark:bg-emerald-500/30 dark:text-emerald-100',
    dotClass: 'bg-success',
    icon: Handshake,
  },
  rejected: {
    label: 'Отказ',
    badgeClass: 'bg-rose-200/85 text-rose-950 dark:bg-rose-500/25 dark:text-rose-200',
    dotClass: 'bg-danger',
    icon: CircleSlash,
  },
};

export const WORK_FORMAT_LABELS: Record<WorkFormat, string> = {
  office: 'Офис',
  remote: 'Удалённо',
  hybrid: 'Гибрид',
};

export const PRIORITY_LABELS: Record<ApplicationPriority, string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
};

export const PRIORITY_BADGE_CLASSES: Record<ApplicationPriority, string> = {
  low: 'bg-neutral-soft text-neutral-strong',
  medium: 'bg-warning-soft text-warning-strong',
  high: 'bg-danger-soft text-danger-strong',
};

/** Строка таблицы applications (имена полей совпадают с колонками БД). */
export interface Application {
  id: string;
  user_id: string;
  company: string;
  position: string;
  url: string | null;
  description: string | null;
  location: string | null;
  work_format: WorkFormat | null;
  salary_min: number | null;
  salary_max: number | null;
  status: ApplicationStatus;
  priority: ApplicationPriority;
  applied_at: string | null;
  next_action_at: string | null;
  notes: string | null;
  recruiter_name?: string | null;
  recruiter_contact?: string | null;
  source_channel?: SourceChannel | null;
  cover_letter?: string | null;
  created_at: string;
  updated_at: string;
}

export type ApplicationInsert = Omit<
  Application,
  'id' | 'user_id' | 'created_at' | 'updated_at'
>;

export type ApplicationUpdate = Partial<ApplicationInsert>;
