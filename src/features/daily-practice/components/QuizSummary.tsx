import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn, pluralize } from '@/lib/utils';
import type { DailyPracticeRunItem, PracticeStats } from '@/types/daily-practice';
import { TOPIC_LABELS } from '@/types/interview';

import { calculateRunXp } from '../lib/stats';
import { CodeBlock } from './CodeBlock';

interface QuizSummaryProps {
  items: DailyPracticeRunItem[];
  durationSec: number;
  stats: PracticeStats;
  saveError?: string | null;
  isGeneratingAi?: boolean;
  onStartAnother: () => void;
  onStartAiSet: () => void;
  onBackToHub: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m} мин ${s} с` : `${s} с`;
}

export function QuizSummary({
  items,
  durationSec,
  stats,
  saveError,
  isGeneratingAi = false,
  onStartAnother,
  onStartAiSet,
  onBackToHub,
}: QuizSummaryProps) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(() => {
    const firstWrong = items.findIndex((item) => !item.isCorrect);
    return firstWrong >= 0 ? firstWrong : null;
  });

  const correctCount = items.filter((item) => item.isCorrect).length;
  const totalCount = items.length;
  const xp = calculateRunXp(correctCount, totalCount);
  const isPerfect = totalCount > 0 && correctCount === totalCount;

  const headline = isPerfect
    ? 'Безупречная серия!'
    : correctCount >= Math.ceil(totalCount * 0.6)
      ? 'Отличная разминка!'
      : 'Хорошая тренировка — ошибки запомнятся лучше';

  return (
    <div className="mx-auto max-w-2xl space-y-5 animate-appear">
      <Card className="p-6 text-center">
        <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Trophy className="size-7" strokeWidth={1.75} aria-hidden />
        </div>
        <h1 className="text-[24px] font-bold tracking-[-0.02em] text-text">{headline}</h1>
        <p className="mt-1 text-[14px] text-muted">
          Вы ответили верно на <strong className="text-text">{correctCount}</strong> из{' '}
          <strong className="text-text">{totalCount}</strong> вопросов
        </p>

        {/* Ключевые метрики серии */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-[14px] bg-surface-muted/70 px-3 py-3">
            <p className="tabular text-[22px] font-bold text-accent">+{xp.total} XP</p>
            <p className="mt-0.5 text-[12px] text-muted">
              {xp.perfectBonus > 0 ? 'вкл. бонус 5/5' : 'опыт за серию'}
            </p>
          </div>
          <div className="rounded-[14px] bg-surface-muted/70 px-3 py-3">
            <p className="inline-flex items-center justify-center gap-1 tabular text-[22px] font-bold text-warning-strong">
              <Flame className="size-5 text-warning" strokeWidth={2} aria-hidden />
              {stats.currentStreak}
            </p>
            <p className="mt-0.5 text-[12px] text-muted">
              {pluralize(stats.currentStreak, ['день подряд', 'дня подряд', 'дней подряд'])}
            </p>
          </div>
          <div className="rounded-[14px] bg-surface-muted/70 px-3 py-3">
            <p className="inline-flex items-center justify-center gap-1 tabular text-[22px] font-bold text-text">
              <Clock className="size-4 text-muted" strokeWidth={2} aria-hidden />
              {formatDuration(durationSec)}
            </p>
            <p className="mt-0.5 text-[12px] text-muted">время серии</p>
          </div>
        </div>

        {saveError && (
          <p
            role="alert"
            className="mt-4 rounded-control bg-danger-soft px-3 py-2 text-[13px] text-danger-strong"
          >
            Не удалось сохранить серию в БД: {saveError}
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Button
            type="button"
            onClick={onStartAnother}
            icon={<RotateCcw className="size-4" strokeWidth={1.75} aria-hidden />}
          >
            Ещё 5 вопросов
          </Button>
          <Button
            type="button"
            variant="secondary"
            loading={isGeneratingAi}
            onClick={onStartAiSet}
            icon={<Sparkles className="size-4" strokeWidth={1.75} aria-hidden />}
          >
            Сгенерировать AI-сет
          </Button>
          <Button type="button" variant="ghost" onClick={onBackToHub}>
            К обзору
          </Button>
        </div>
      </Card>

      {/* Разбор ответов серии */}
      <Card className="p-5">
        <h2 className="mb-3 text-[16px] font-semibold text-text">Разбор вопросов серии</h2>
        <div className="divide-y divide-separator/70">
          {items.map((item, idx) => {
            const isOpen = expandedIdx === idx;
            return (
              <div key={`${item.questionId}-${idx}`} className="py-3 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => setExpandedIdx(isOpen ? null : idx)}
                  className="flex w-full items-start justify-between gap-3 text-left"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    {item.isCorrect ? (
                      <CheckCircle2
                        className="mt-0.5 size-4.5 shrink-0 text-success"
                        strokeWidth={2}
                        aria-hidden
                      />
                    ) : (
                      <XCircle
                        className="mt-0.5 size-4.5 shrink-0 text-danger"
                        strokeWidth={2}
                        aria-hidden
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-text">{item.prompt}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge className="bg-surface-muted text-muted">
                          {TOPIC_LABELS[item.topic]}
                        </Badge>
                        {!item.isCorrect && (
                          <span className="text-[12px] text-danger-strong">
                            Ваш ответ: {item.options[item.selectedIndex]}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <ChevronDown
                    className={cn(
                      'mt-0.5 size-4 shrink-0 text-muted transition-transform',
                      isOpen && 'rotate-180',
                    )}
                    aria-hidden
                  />
                </button>

                {isOpen && (
                  <div className="mt-3 space-y-2.5 pl-7 text-[13px]">
                    {item.code && <CodeBlock code={item.code} lang={item.codeLang} />}
                    <p className="text-success-strong">
                      <strong>Верный ответ:</strong> {item.options[item.correctIndex]}
                    </p>
                    <p className="leading-relaxed text-text/90">{item.explanation}</p>
                    <p className="rounded-[10px] bg-accent-soft/55 px-3 py-2 text-text">
                      <strong>Запомнить:</strong> {item.takeaway}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
