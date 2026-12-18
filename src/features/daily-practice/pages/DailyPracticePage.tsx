import {
  AlertCircle,
  Check,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageLoader } from '@/components/ui/PageLoader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useGenerateDailyPracticeMutation } from '@/features/ai/api/aiApi';
import { getWeakTopics } from '@/features/dashboard/stats';
import { useGetSessionsQuery } from '@/features/interview-coach/api/sessionsApi';
import { useGetSkillsQuery } from '@/features/profile/api/profileApi';
import { cn, formatRelativeDate, localDateString, pluralize } from '@/lib/utils';
import {
  CONCRETE_PRACTICE_TOPICS,
  type DailyPracticeRunItem,
  type PracticeQuestion,
  type PracticeSource,
  type PracticeTrack,
} from '@/types/daily-practice';
import {
  DIFFICULTY_LABELS,
  TOPIC_LABELS,
  type InterviewDifficulty,
} from '@/types/interview';

import {
  useGetPracticeProgressQuery,
  useGetPracticeRunsQuery,
  useSavePracticeRunMutation,
} from '../api/dailyPracticeApi';
import { QuizRunner } from '../components/QuizRunner';
import { QuizSummary } from '../components/QuizSummary';
import { PRACTICE_BANK, PRACTICE_BANK_BY_TOPIC } from '../data';
import {
  getMistakeQuestions,
  selectPracticeQuestions,
  type PracticeDifficultyFilter,
} from '../lib/selector';
import { calculateRunXp, computePracticeStats } from '../lib/stats';

type ViewState =
  | { kind: 'hub' }
  | {
      kind: 'running';
      runKey: number;
      questions: PracticeQuestion[];
      source: PracticeSource;
      track: PracticeTrack;
      difficulty: InterviewDifficulty;
    }
  | {
      kind: 'summary';
      items: DailyPracticeRunItem[];
      durationSec: number;
      saveError: string | null;
      track: PracticeTrack;
      difficulty: InterviewDifficulty;
    };

const DAILY_SET_SIZE = 5;

const TRACK_OPTIONS: PracticeTrack[] = ['mixed', ...CONCRETE_PRACTICE_TOPICS];

const DIFFICULTY_OPTIONS: Array<{ value: PracticeDifficultyFilter; label: string }> = [
  { value: 'all', label: 'Все уровни' },
  { value: 'junior', label: DIFFICULTY_LABELS.junior },
  { value: 'junior_plus', label: DIFFICULTY_LABELS.junior_plus },
  { value: 'middle', label: DIFFICULTY_LABELS.middle },
];

export function DailyPracticePage() {
  const { data: runs = [], isLoading: isRunsLoading } = useGetPracticeRunsQuery();
  const { data: progress = [], isLoading: isProgressLoading } = useGetPracticeProgressQuery();
  const { data: sessions = [] } = useGetSessionsQuery();
  const { data: skills = [] } = useGetSkillsQuery();

  const [savePracticeRun, { isLoading: isSaving }] = useSavePracticeRunMutation();
  const [generateDailyPractice, { isLoading: isGeneratingAi }] =
    useGenerateDailyPracticeMutation();

  const [selectedTrack, setSelectedTrack] = useState<PracticeTrack>('mixed');
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<PracticeDifficultyFilter>('all');
  const [view, setView] = useState<ViewState>({ kind: 'hub' });
  const [aiError, setAiError] = useState<string | null>(null);

  const stats = useMemo(() => computePracticeStats(runs), [runs]);

  const masteredByTopic = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of progress) {
      if (item.last_correct) {
        counts[item.topic] = (counts[item.topic] ?? 0) + 1;
      }
    }
    return counts;
  }, [progress]);

  const mistakesInTrack = useMemo(
    () => getMistakeQuestions(PRACTICE_BANK, progress, selectedTrack),
    [progress, selectedTrack],
  );

  const weakTopics = useMemo(
    () => getWeakTopics(sessions).map((item) => item.topic),
    [sessions],
  );

  const effectiveAiDifficulty: InterviewDifficulty =
    selectedDifficulty === 'all' ? 'junior_plus' : selectedDifficulty;

  const startBankSet = (options?: { mistakesOnly?: boolean; track?: PracticeTrack }) => {
    setAiError(null);
    const track = options?.track ?? selectedTrack;
    const questions = selectPracticeQuestions({
      bank: PRACTICE_BANK,
      progress,
      track,
      difficulty: selectedDifficulty,
      count: DAILY_SET_SIZE,
      mistakesOnly: options?.mistakesOnly ?? false,
    });
    if (questions.length === 0) return;

    setView({
      kind: 'running',
      runKey: Date.now(),
      questions,
      source: 'bank',
      track,
      difficulty: effectiveAiDifficulty,
    });
  };

  const startAiSet = async (trackOverride?: PracticeTrack) => {
    setAiError(null);
    const track = trackOverride ?? selectedTrack;
    try {
      const questions = await generateDailyPractice({
        track,
        difficulty: effectiveAiDifficulty,
        count: DAILY_SET_SIZE,
        weakTopics: weakTopics.slice(0, 6),
        skills: skills.map((s) => ({ name: s.name, level: s.self_assessed_level })),
      }).unwrap();

      setView({
        kind: 'running',
        runKey: Date.now(),
        questions,
        source: 'ai',
        track,
        difficulty: effectiveAiDifficulty,
      });
    } catch (error) {
      const message =
        typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message: string }).message)
          : 'Не удалось сгенерировать AI-сет. Попробуйте позже или запустите серию из банка.';
      setAiError(message);
    }
  };

  const handleComplete = async (items: DailyPracticeRunItem[], durationSec: number) => {
    if (view.kind !== 'running') return;
    const correctCount = items.filter((item) => item.isCorrect).length;
    const xp = calculateRunXp(correctCount, items.length);
    let saveError: string | null = null;

    try {
      await savePracticeRun({
        run: {
          practice_date: localDateString(),
          track: view.track,
          source: view.source,
          difficulty: view.difficulty,
          total_questions: items.length,
          correct_count: correctCount,
          xp_earned: xp.total,
          duration_sec: durationSec,
          items,
        },
        existingProgress: progress,
      }).unwrap();
    } catch (error) {
      saveError =
        typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message: string }).message)
          : 'Ошибка сохранения';
    }

    setView({
      kind: 'summary',
      items,
      durationSec,
      saveError,
      track: view.track,
      difficulty: view.difficulty,
    });
  };

  if (isRunsLoading || isProgressLoading) {
    return <PageLoader label="Загружаем практику дня…" />;
  }

  if (view.kind === 'running') {
    return (
      <QuizRunner
        key={view.runKey}
        questions={view.questions}
        isSaving={isSaving}
        onComplete={(items, durationSec) => void handleComplete(items, durationSec)}
        onExit={() => setView({ kind: 'hub' })}
      />
    );
  }

  if (view.kind === 'summary') {
    return (
      <QuizSummary
        items={view.items}
        durationSec={view.durationSec}
        stats={stats}
        saveError={view.saveError}
        isGeneratingAi={isGeneratingAi}
        onStartAnother={() => startBankSet({ track: view.track })}
        onStartAiSet={() => void startAiSet(view.track)}
        onBackToHub={() => setView({ kind: 'hub' })}
      />
    );
  }

  const levelPct = Math.round((stats.levelProgressXp / stats.levelTargetXp) * 100);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1>Практика дня</h1>
        <p className="mt-1 text-[15px] text-muted">
          5 минут в день: короткие задачи с кодом, мгновенный разбор и повторение ошибок.
        </p>
      </div>

      {/* Герой-карточка: стрик, XP, 7-дневная активность и кнопка старта */}
      <Card className="p-5 sm:p-6 animate-appear">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={cn(
                'flex size-13 shrink-0 items-center justify-center rounded-[16px]',
                stats.currentStreak > 0
                  ? 'bg-warning-soft text-warning-strong'
                  : 'bg-surface-muted text-muted',
              )}
            >
              <Flame className="size-7" strokeWidth={1.9} aria-hidden />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="tabular text-[26px] leading-none font-bold tracking-[-0.02em] text-text">
                  {stats.currentStreak}
                </span>
                <span className="text-[14px] font-medium text-muted">
                  {pluralize(stats.currentStreak, ['день подряд', 'дня подряд', 'дней подряд'])}
                </span>
              </div>
              <p className="mt-1 text-[13px] text-muted">
                {stats.completedToday
                  ? `Сегодня выполнено (${stats.runsToday} ${pluralize(stats.runsToday, ['серия', 'серии', 'серий'])})`
                  : 'Серия дня ждёт — 5 вопросов за 5 минут'}
                {stats.bestStreak > 0 && ` · Рекорд: ${stats.bestStreak}`}
              </p>
            </div>
          </div>

          <div className="min-w-[160px] flex-1 sm:max-w-[220px]">
            <div className="flex items-center justify-between text-[13px]">
              <span className="inline-flex items-center gap-1 font-semibold text-text">
                <Zap className="size-3.5 text-accent" strokeWidth={2} aria-hidden />
                Уровень {stats.level}
              </span>
              <span className="tabular font-medium text-muted">{stats.totalXp} XP</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${levelPct}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] text-subtle">
              {stats.levelProgressXp} / {stats.levelTargetXp} XP до уровня {stats.level + 1}
              {stats.accuracyPercent !== null && ` · Точность ${stats.accuracyPercent}%`}
            </p>
          </div>
        </div>

        {/* 7-дневная лента активности */}
        <div className="mt-5 grid grid-cols-7 gap-2" aria-label="Активность за последние 7 дней">
          {stats.last7Days.map((day) => (
            <div
              key={day.date}
              className={cn(
                'flex flex-col items-center rounded-[12px] py-2 text-center',
                day.isToday
                  ? 'bg-accent-soft/50 ring-1 ring-accent/40'
                  : 'bg-surface-muted/50',
              )}
            >
              <span className="text-[11px] font-medium text-muted">{day.label}</span>
              <span
                className={cn(
                  'mt-1.5 flex size-6 items-center justify-center rounded-full',
                  day.completed
                    ? 'bg-success text-white'
                    : day.isToday
                      ? 'border-2 border-dashed border-accent/60'
                      : 'bg-surface-muted',
                )}
              >
                {day.completed && <Check className="size-3.5" strokeWidth={2.5} aria-hidden />}
              </span>
            </div>
          ))}
        </div>

        {/* Кнопки запуска */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Button
            type="button"
            size="lg"
            className="flex-1"
            onClick={() => startBankSet()}
            icon={<Play className="size-4 fill-current" aria-hidden />}
          >
            {stats.completedToday ? 'Пройти ещё 5 вопросов' : 'Начать серию дня (5 вопросов)'}
          </Button>
          <Button
            type="button"
            size="lg"
            variant="secondary"
            loading={isGeneratingAi}
            onClick={() => void startAiSet()}
            icon={<Sparkles className="size-4" strokeWidth={1.75} aria-hidden />}
          >
            AI-сет (Gemini)
          </Button>
        </div>

        {mistakesInTrack.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-warning-soft/55 px-3.5 py-2.5 text-[13px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-warning-strong">
              <AlertCircle className="size-4 shrink-0" strokeWidth={2} aria-hidden />
              Есть {mistakesInTrack.length}{' '}
              {pluralize(mistakesInTrack.length, ['вопрос', 'вопроса', 'вопросов'])} с ошибками в
              этом треке
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => startBankSet({ mistakesOnly: true })}
              icon={<RotateCcw className="size-3.5" strokeWidth={2} aria-hidden />}
            >
              Работа над ошибками
            </Button>
          </div>
        )}

        {aiError && (
          <p
            role="alert"
            className="mt-3 rounded-control bg-danger-soft px-3 py-2 text-[13px] text-danger-strong"
          >
            {aiError}
          </p>
        )}
      </Card>

      {/* Выбор трека и уровня сложности */}
      <Card className="space-y-4 p-5">
        <div>
          <span className="mb-2 block text-[13px] font-medium text-muted">Трек практики</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Выбор трека">
            {TRACK_OPTIONS.map((track) => {
              const active = selectedTrack === track;
              const label = track === 'mixed' ? 'Микс дня' : TOPIC_LABELS[track];
              const totalInTopic =
                track === 'mixed'
                  ? PRACTICE_BANK.length
                  : PRACTICE_BANK_BY_TOPIC[track].length;
              const masteredCount =
                track === 'mixed'
                  ? Object.values(masteredByTopic).reduce((acc, n) => acc + n, 0)
                  : (masteredByTopic[track] ?? 0);

              return (
                <button
                  key={track}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedTrack(track)}
                  className={cn(
                    'squircle inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium',
                    'transition duration-200 ease-[var(--ease-ios)] active:scale-[0.96]',
                    active
                      ? 'bg-accent text-accent-contrast'
                      : 'bg-surface-muted text-text hover:bg-black/[0.08] dark:hover:bg-white/[0.12]',
                  )}
                >
                  <span>{label}</span>
                  <span
                    className={cn(
                      'tabular text-[11px]',
                      active ? 'text-accent-contrast/80' : 'text-muted',
                    )}
                  >
                    {masteredCount}/{totalInTopic}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-muted">Сложность</span>
          <SegmentedControl
            aria-label="Сложность вопросов"
            value={selectedDifficulty}
            onChange={setSelectedDifficulty}
            options={DIFFICULTY_OPTIONS}
          />
        </div>
      </Card>

      {/* Недавние серии */}
      {runs.length > 0 && (
        <Card className="p-5">
          <h2 className="mb-3 text-[16px] font-semibold text-text">Последние серии</h2>
          <div className="divide-y divide-separator/70">
            {runs.slice(0, 5).map((run) => (
              <div
                key={run.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-medium text-text">
                    {run.track === 'mixed' ? 'Микс дня' : TOPIC_LABELS[run.track]}
                  </span>
                  {run.source === 'ai' && (
                    <Badge className="bg-indigo-soft text-indigo">AI</Badge>
                  )}
                  <span className="text-[12px] text-muted">
                    · {formatRelativeDate(run.completed_at)}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-[13px]">
                  <span className="tabular font-semibold text-text">
                    {run.correct_count}/{run.total_questions}
                  </span>
                  <Badge className="bg-accent-soft text-accent">+{run.xp_earned} XP</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
