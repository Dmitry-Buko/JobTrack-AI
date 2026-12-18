import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Flame,
  GraduationCap,
  Play,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { PageLoader } from '@/components/ui/PageLoader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useGetApplicationsQuery } from '@/features/applications/api/applicationsApi';
import { StatusBadge } from '@/features/applications/components/StatusBadge';
import { useGetPracticeRunsQuery } from '@/features/daily-practice/api/dailyPracticeApi';
import { computePracticeStats } from '@/features/daily-practice/lib/stats';
import { useGetSessionsQuery } from '@/features/interview-coach/api/sessionsApi';
import { ScoreRing } from '@/features/interview-coach/components/ScoreRing';
import { cn, formatRelativeDate, localDateString, pluralize } from '@/lib/utils';
import {
  APPLICATION_STATUS_META,
  WORK_FORMAT_LABELS,
  type Application,
  type ApplicationStatus,
} from '@/types/application';
import type { InterviewTopic } from '@/types/interview';

import {
  computeDashboardStats,
  getAverageScore,
  getRecentActivity,
  getUpcomingEvents,
  getWeakTopics,
} from '../stats';

type KpiFilter = 'all' | 'applied' | 'interview' | 'offer';
type DashboardApplicationsView = 'table' | 'board';

const QUICK_TOPICS: Array<{
  label: string;
  topic: InterviewTopic;
  subtopics: string[];
}> = [
  {
    label: 'React',
    topic: 'react',
    subtopics: ['react_jsx_rendering', 'react_props_state', 'react_effect_lifecycle'],
  },
  {
    label: 'TypeScript',
    topic: 'typescript',
    subtopics: ['ts_primitives_unions', 'ts_interfaces_aliases', 'ts_generics'],
  },
  {
    label: 'Event Loop',
    topic: 'javascript',
    subtopics: ['event_loop', 'promises_async'],
  },
];

const COMPANY_COLORS = [
  'bg-rose-500 text-white',
  'bg-amber-400 text-amber-950',
  'bg-sky-500 text-white',
  'bg-indigo-500 text-white',
  'bg-emerald-500 text-white',
  'bg-violet-500 text-white',
];

function companyAvatarClass(company: string): string {
  let hash = 0;
  for (let i = 0; i < company.length; i += 1) {
    hash = (hash * 31 + company.charCodeAt(i)) | 0;
  }
  return COMPANY_COLORS[Math.abs(hash) % COMPANY_COLORS.length];
}

function filterByKpi(applications: Application[], filter: KpiFilter): Application[] {
  const today = localDateString();
  switch (filter) {
    case 'applied':
      return applications.filter((item) => item.applied_at !== null);
    case 'interview':
      return applications.filter(
        (item) =>
          item.status === 'interview' &&
          (item.next_action_at === null || item.next_action_at >= today),
      );
    case 'offer':
      return applications.filter((item) => item.status === 'offer');
    case 'all':
    default:
      return applications;
  }
}

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    data: applications = [],
    isLoading: isApplicationsLoading,
    isError: isApplicationsError,
    error: applicationsError,
    refetch: refetchApplications,
  } = useGetApplicationsQuery();
  const { data: sessions = [] } = useGetSessionsQuery();
  const { data: practiceRuns = [] } = useGetPracticeRunsQuery();

  const [kpiFilter, setKpiFilter] = useState<KpiFilter>('all');
  const [listView, setListView] = useState<DashboardApplicationsView>('table');

  const stats = useMemo(() => computeDashboardStats(applications), [applications]);
  const practiceStats = useMemo(() => computePracticeStats(practiceRuns), [practiceRuns]);
  const upcomingEvents = useMemo(() => getUpcomingEvents(applications), [applications]);
  const nextEvent = upcomingEvents[0] ?? null;

  const filteredApplications = useMemo(
    () => getRecentActivity(filterByKpi(applications, kpiFilter), 6),
    [applications, kpiFilter],
  );

  const weakTopics = useMemo(() => getWeakTopics(sessions), [sessions]);
  const averageScore = useMemo(() => getAverageScore(sessions), [sessions]);
  const scoredSessionsCount = useMemo(
    () => sessions.filter((s) => typeof s.report?.overall_score === 'number').length,
    [sessions],
  );

  const groupedByStatus = useMemo(() => {
    const map = new Map<ApplicationStatus, Application[]>();
    for (const app of filteredApplications) {
      const list = map.get(app.status) ?? [];
      list.push(app);
      map.set(app.status, list);
    }
    return [...map.entries()];
  }, [filteredApplications]);

  if (isApplicationsLoading) {
    return <PageLoader label="Собираем данные…" />;
  }

  if (isApplicationsError) {
    return (
      <ErrorState
        title="Не удалось загрузить дашборд"
        message={
          typeof applicationsError === 'object' && applicationsError !== null && 'message' in applicationsError
            ? String((applicationsError as { message: string }).message)
            : undefined
        }
        onRetry={() => void refetchApplications()}
      />
    );
  }

  if (applications.length === 0 && sessions.length === 0 && practiceRuns.length === 0) {
    return (
      <div className="space-y-6">
        <h1>Добро пожаловать</h1>
        <EmptyState
          icon={<Briefcase className="size-8" strokeWidth={1.5} aria-hidden />}
          title="Начните вести поиск работы"
          description="Добавьте первую вакансию или сразу потренируйтесь с AI-интервьюером."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/applications/new">
                <Button icon={<Briefcase className="size-4" strokeWidth={1.75} aria-hidden />}>
                  Добавить вакансию
                </Button>
              </Link>
              <Link to="/interview-coach">
                <Button variant="secondary" icon={<GraduationCap className="size-4" strokeWidth={1.75} aria-hidden />}>
                  Начать тренировку
                </Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const kpiTiles: Array<{ id: KpiFilter; label: string; value: number }> = [
    { id: 'all', label: 'Всего вакансий', value: stats.totalApplications },
    { id: 'applied', label: 'Отклики', value: stats.appliedCount },
    { id: 'interview', label: 'Собеседования', value: stats.upcomingInterviews },
    { id: 'offer', label: 'Офферы', value: stats.offersCount },
  ];

  const handleKpiClick = (id: KpiFilter) => {
    setKpiFilter((current) => (current === id ? 'all' : id));
  };

  const launchQuickTopic = (topic: InterviewTopic, subtopics: string[]) => {
    navigate('/interview-coach', {
      state: {
        repeatSetup: {
          topic,
          subtopics,
          difficulty: 'junior',
          questionCount: 5,
        },
      },
    });
  };

  return (
    <div className="space-y-6">
      <h1 className="lg:-mt-12">Дашборд</h1>

      {/* Главная карточка «Сегодня»: ближайшее событие + 4 интерактивные KPI-плитки */}
      <Card className="p-5 animate-appear sm:p-6">
        <p className="text-[17px] font-semibold tracking-[-0.01em] text-text">Сегодня</p>

        {nextEvent ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-surface/90 px-4 py-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.05)] ring-1 ring-black/[0.05] dark:bg-surface-muted/70 dark:ring-white/[0.08]">
            <div className="min-w-0">
              <p className="truncate text-[17px] leading-snug font-semibold text-text">
                {nextEvent.application.company} — {nextEvent.application.position}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[14px] text-muted">
                <CalendarClock className="size-3.5 shrink-0 text-accent" strokeWidth={1.75} aria-hidden />
                <span className="font-medium text-text/80">{formatRelativeDate(nextEvent.date)}</span>
                {nextEvent.application.work_format && (
                  <span>· {WORK_FORMAT_LABELS[nextEvent.application.work_format]}</span>
                )}
                {nextEvent.application.location && (
                  <span>· {nextEvent.application.location}</span>
                )}
                {upcomingEvents.length > 1 && (
                  <span>
                    · ещё {upcomingEvents.length - 1}{' '}
                    {pluralize(upcomingEvents.length - 1, ['событие', 'события', 'событий'])}
                  </span>
                )}
              </p>
            </div>
            <Link to={`/applications/${nextEvent.application.id}`}>
              <Button size="sm">Открыть заметки</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-surface/80 px-4 py-3.5 ring-1 ring-black/[0.05] dark:bg-surface-muted/60 dark:ring-white/[0.08]">
            <p className="text-[16px] font-medium text-muted">Запланированных действий нет</p>
            <Link to="/applications/new">
              <Button variant="secondary" size="sm">
                Добавить вакансию
              </Button>
            </Link>
          </div>
        )}

        {/* Кликабельные KPI-плитки: клик фильтрует список вакансий ниже */}
        <div
          className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4"
          role="group"
          aria-label="Фильтр вакансий по метрикам"
        >
          {kpiTiles.map((tile) => {
            const active = kpiFilter === tile.id && tile.id !== 'all';
            return (
              <button
                key={tile.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleKpiClick(tile.id)}
                className={cn(
                  'squircle flex flex-col items-center justify-center rounded-[16px] px-3 py-4 text-center',
                  'transition duration-200 ease-[var(--ease-ios)] active:scale-[0.98]',
                  active
                    ? 'bg-accent-soft/70 ring-2 ring-accent shadow-[0_4px_18px_rgba(0,122,255,0.18)]'
                    : 'bg-surface/90 ring-1 ring-black/[0.05] shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:bg-surface dark:bg-surface-muted/60 dark:ring-white/[0.08] dark:hover:bg-surface-muted',
                )}
              >
                <span
                  className={cn(
                    'tabular text-[28px] leading-tight font-bold tracking-[-0.02em]',
                    active ? 'text-accent' : 'text-text',
                  )}
                >
                  {tile.value}
                </span>
                <span
                  className={cn(
                    'mt-0.5 text-[13px] font-medium',
                    active ? 'text-accent' : 'text-muted',
                  )}
                >
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Виджет «Практика дня»: стрик, XP и быстрый вход в 5-минутную серию */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-[14px]',
                practiceStats.completedToday
                  ? 'bg-success-soft text-success-strong'
                  : practiceStats.currentStreak > 0
                    ? 'bg-warning-soft text-warning-strong'
                    : 'bg-accent-soft text-accent',
              )}
            >
              {practiceStats.completedToday ? (
                <CheckCircle2 className="size-5.5" strokeWidth={2} aria-hidden />
              ) : (
                <Flame className="size-5.5" strokeWidth={2} aria-hidden />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[16px] font-semibold text-text">Практика дня</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[12px] font-semibold text-warning-strong tabular">
                  <Flame className="size-3" strokeWidth={2.2} aria-hidden />
                  {practiceStats.currentStreak}{' '}
                  {pluralize(practiceStats.currentStreak, ['день', 'дня', 'дней'])}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[12px] font-semibold text-accent tabular">
                  <Zap className="size-3" strokeWidth={2.2} aria-hidden />
                  {practiceStats.totalXp} XP
                </span>
              </div>
              <p className="mt-0.5 text-[13px] text-muted">
                {practiceStats.completedToday
                  ? 'Серия дня выполнена — можно закрепить ещё 5 вопросами.'
                  : '5 коротких вопросов с кодом и мгновенным разбором (~5 мин).'}
              </p>
            </div>
          </div>
          <Link to="/daily-practice">
            <Button
              size="sm"
              variant={practiceStats.completedToday ? 'secondary' : 'primary'}
              icon={<Play className="size-3.5 fill-current" aria-hidden />}
            >
              {practiceStats.completedToday ? 'Ещё 5 вопросов' : 'Начать серию'}
            </Button>
          </Link>
        </div>
      </Card>

      {/* Нижняя сетка: «Вакансии» (слева) и «AI-тренажёр» (справа) */}
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Card className="flex min-w-0 flex-col p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-text">Вакансии</h2>
              {kpiFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setKpiFilter('all')}
                  className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-medium text-accent transition hover:brightness-95"
                >
                  {kpiTiles.find((t) => t.id === kpiFilter)?.label} ×
                </button>
              )}
            </div>
            <SegmentedControl
              aria-label="Режим отображения вакансий"
              className="w-[172px]"
              value={listView}
              onChange={setListView}
              options={[
                { value: 'table', label: 'Таблица' },
                { value: 'board', label: 'Канбан' },
              ]}
            />
          </div>

          <div className="mt-4 flex-1">
            {filteredApplications.length === 0 ? (
              <p className="py-6 text-center text-[14px] text-muted">
                {kpiFilter === 'all'
                  ? 'Пока нет вакансий.'
                  : 'Нет вакансий, подходящих под выбранную метрику.'}
              </p>
            ) : listView === 'table' ? (
              <div className="divide-y divide-separator/70">
                {filteredApplications.map((application) => (
                  <Link
                    key={application.id}
                    to={`/applications/${application.id}`}
                    className="flex items-center justify-between gap-3 py-3 transition-colors first:pt-1 last:pb-1 hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-[12px] text-[15px] font-bold shadow-sm',
                          companyAvatarClass(application.company),
                        )}
                        aria-hidden
                      >
                        {application.company.trim()[0]?.toUpperCase() ?? '?'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-text">
                          {application.company}
                        </p>
                        <p className="truncate text-[13px] text-muted">
                          {application.recruiter_name
                            ? `HR: ${application.recruiter_name}`
                            : application.position}
                          {' · '}
                          {formatRelativeDate(application.updated_at)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={application.status} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {groupedByStatus.map(([status, items]) => {
                  const meta = APPLICATION_STATUS_META[status];
                  return (
                    <div
                      key={status}
                      className="rounded-[14px] bg-surface-muted/55 p-3 ring-1 ring-black/[0.04] dark:ring-white/[0.06]"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-text">
                          <span className={cn('size-2 rounded-full', meta.dotClass)} aria-hidden />
                          {meta.label}
                        </span>
                        <span className="tabular text-[12px] font-semibold text-muted">
                          {items.length}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {items.slice(0, 2).map((app) => (
                          <Link
                            key={app.id}
                            to={`/applications/${app.id}`}
                            className="block rounded-[10px] bg-surface/90 px-2.5 py-2 text-[13px] transition hover:shadow-card dark:bg-surface"
                          >
                            <p className="truncate font-semibold text-text">{app.company}</p>
                            <p className="truncate text-[12px] text-muted">{app.position}</p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 flex justify-end border-t border-separator/70 pt-3">
            <Link
              to="/applications"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent transition hover:text-accent-hover"
            >
              Все вакансии
              <ChevronRight className="size-4" strokeWidth={2} aria-hidden />
            </Link>
          </div>
        </Card>

        {/* Карточка «AI-тренажёр» */}
        <Card className="flex min-w-0 flex-col justify-between p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-text">AI-тренажёр</h2>
            <Link
              to="/history"
              className="text-[13px] font-medium text-accent transition hover:text-accent-hover"
            >
              История
            </Link>
          </div>

          <div className="my-5 flex flex-col items-center text-center">
            <ScoreRing score={averageScore} size={118} />
            <p className="mt-3 text-[13px] font-medium text-muted">
              {scoredSessionsCount > 0
                ? `на основе ${scoredSessionsCount} ${pluralize(scoredSessionsCount, ['сессии', 'сессий', 'сессий'])}`
                : 'Пройдите первую тренировку'}
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap justify-center gap-2">
              {QUICK_TOPICS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => launchQuickTopic(item.topic, item.subtopics)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full bg-surface/90 px-3 py-1.5 text-[13px] font-medium text-text',
                    'ring-1 ring-black/[0.07] shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition',
                    'hover:bg-accent-soft hover:text-accent hover:ring-accent/30 active:scale-[0.97]',
                    'dark:bg-surface-muted/80 dark:ring-white/[0.1]',
                  )}
                >
                  <Play className="size-3 fill-current opacity-70" aria-hidden />
                  {item.label}
                </button>
              ))}
            </div>

            <Link to="/interview-coach" className="block">
              <Button
                size="lg"
                className="w-full"
                icon={<Play className="size-4 fill-current" aria-hidden />}
              >
                Начать тренировку
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {/* Компактный блок «Что повторить», если есть слабые темы из отчётов */}
      {weakTopics.length > 0 && (
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-text">Что повторить по итогам тренировок</h2>
            <Link
              to="/interview-coach"
              className="text-[13px] font-medium text-accent transition hover:text-accent-hover"
            >
              Потренировать
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {weakTopics.map((topic) => (
              <span
                key={topic.topic}
                className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-[13px] font-medium text-warning-strong"
              >
                <TrendingUp className="size-3.5" strokeWidth={1.75} aria-hidden />
                {topic.topic}
                <span className="tabular opacity-75">· {topic.count}</span>
              </span>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
