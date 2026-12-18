import {
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';
import {
  PRACTICE_KIND_LABELS,
  type DailyPracticeRunItem,
  type PracticeQuestion,
} from '@/types/daily-practice';
import { DIFFICULTY_LABELS, TOPIC_LABELS } from '@/types/interview';

import { CodeBlock } from './CodeBlock';

interface QuizRunnerProps {
  questions: PracticeQuestion[];
  isSaving?: boolean;
  onComplete: (items: DailyPracticeRunItem[], durationSec: number) => void;
  onExit: () => void;
}

export function QuizRunner({
  questions,
  isSaving = false,
  onComplete,
  onExit,
}: QuizRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<0 | 1 | 2 | 3 | null>(null);
  const [answers, setAnswers] = useState<DailyPracticeRunItem[]>([]);
  const startedAtRef = useRef<number>(Date.now());

  const currentQuestion = questions[currentIndex];
  const isAnswered = selectedIndex !== null;
  const isLast = currentIndex === questions.length - 1;

  const handleSelect = useCallback(
    (optionIndex: 0 | 1 | 2 | 3) => {
      if (!currentQuestion || selectedIndex !== null) return;
      setSelectedIndex(optionIndex);
      const item: DailyPracticeRunItem = {
        questionId: currentQuestion.id,
        topic: currentQuestion.topic,
        kind: currentQuestion.kind,
        prompt: currentQuestion.prompt,
        code: currentQuestion.code,
        codeLang: currentQuestion.codeLang,
        options: currentQuestion.options,
        selectedIndex: optionIndex,
        correctIndex: currentQuestion.correctIndex,
        isCorrect: optionIndex === currentQuestion.correctIndex,
        explanation: currentQuestion.explanation,
        takeaway: currentQuestion.takeaway,
      };
      setAnswers((prev) => [...prev, item]);
    },
    [currentQuestion, selectedIndex],
  );

  const handleNext = useCallback(() => {
    if (!isAnswered || isSaving) return;
    if (isLast) {
      const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      onComplete(answers, durationSec);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedIndex(null);
  }, [answers, isAnswered, isLast, isSaving, onComplete]);

  // Горячие клавиши: 1–4 для выбора ответа, Enter — переход к следующему вопросу.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (!isAnswered && ['1', '2', '3', '4'].includes(event.key)) {
        event.preventDefault();
        handleSelect((Number(event.key) - 1) as 0 | 1 | 2 | 3);
      } else if (isAnswered && event.key === 'Enter') {
        event.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handleSelect, isAnswered]);

  if (!currentQuestion) return null;

  const isCorrectSelection =
    isAnswered && selectedIndex === currentQuestion.correctIndex;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Верхняя строка: прогресс-сегменты и кнопка выхода */}
      <div className="flex items-center gap-3">
        <div
          className="flex flex-1 items-center gap-1.5"
          role="progressbar"
          aria-label="Прогресс серии"
          aria-valuenow={currentIndex + (isAnswered ? 1 : 0)}
          aria-valuemin={0}
          aria-valuemax={questions.length}
        >
          {questions.map((q, idx) => {
            const recorded = answers[idx];
            const isCurrent = idx === currentIndex;
            return (
              <span
                key={q.id}
                className={cn(
                  'h-2 flex-1 rounded-full transition-colors duration-300',
                  recorded
                    ? recorded.isCorrect
                      ? 'bg-success'
                      : 'bg-danger'
                    : isCurrent
                      ? 'bg-accent'
                      : 'bg-surface-muted',
                )}
              />
            );
          })}
        </div>
        <span className="tabular text-[13px] font-semibold text-muted">
          {currentIndex + 1} / {questions.length}
        </span>
        <button
          type="button"
          onClick={onExit}
          aria-label="Выйти из серии"
          className="flex size-8 items-center justify-center rounded-full text-muted transition hover:bg-surface-muted hover:text-text"
        >
          <X className="size-4" strokeWidth={2} aria-hidden />
        </button>
      </div>

      {/* Карточка вопроса */}
      <Card className="p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge className="bg-accent-soft text-accent">
            {PRACTICE_KIND_LABELS[currentQuestion.kind]}
          </Badge>
          <Badge className="bg-surface-muted text-muted">
            {TOPIC_LABELS[currentQuestion.topic]}
          </Badge>
          <Badge className="bg-surface-muted text-muted">
            {DIFFICULTY_LABELS[currentQuestion.difficulty]}
          </Badge>
          {currentQuestion.source === 'ai' && (
            <Badge className="bg-indigo-soft text-indigo">
              <Sparkles className="size-3" aria-hidden />
              AI-сет
            </Badge>
          )}
        </div>

        <h2 className="text-[19px] leading-snug font-semibold text-text">
          {currentQuestion.prompt}
        </h2>

        {currentQuestion.code && (
          <div className="mt-4">
            <CodeBlock code={currentQuestion.code} lang={currentQuestion.codeLang} />
          </div>
        )}

        {/* 4 варианта ответа */}
        <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Варианты ответа">
          {currentQuestion.options.map((option, idx) => {
            const optionIdx = idx as 0 | 1 | 2 | 3;
            const isSelected = selectedIndex === optionIdx;
            const isRight = optionIdx === currentQuestion.correctIndex;

            let stateClass =
              'bg-surface hover:bg-surface-muted/70 ring-1 ring-border text-text';
            if (isAnswered) {
              if (isRight) {
                stateClass =
                  'bg-success-soft/80 ring-2 ring-success text-success-strong font-medium';
              } else if (isSelected && !isRight) {
                stateClass =
                  'bg-danger-soft/80 ring-2 ring-danger text-danger-strong font-medium';
              } else {
                stateClass = 'bg-surface-muted/40 ring-1 ring-border/60 text-muted opacity-70';
              }
            }

            return (
              <button
                key={optionIdx}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelect(optionIdx)}
                className={cn(
                  'squircle flex w-full items-start gap-3 rounded-[14px] px-4 py-3.5 text-left text-[15px] leading-snug',
                  'transition duration-200 ease-[var(--ease-ios)]',
                  !isAnswered && 'active:scale-[0.99] cursor-pointer',
                  stateClass,
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold',
                    isAnswered && isRight
                      ? 'bg-success text-white'
                      : isAnswered && isSelected && !isRight
                        ? 'bg-danger text-white'
                        : 'bg-surface-muted text-muted',
                  )}
                >
                  {idx + 1}
                </span>
                <span className="min-w-0 flex-1">{option}</span>
                {isAnswered && isRight && (
                  <CheckCircle2
                    className="mt-0.5 size-5 shrink-0 text-success"
                    strokeWidth={2}
                    aria-hidden
                  />
                )}
                {isAnswered && isSelected && !isRight && (
                  <XCircle
                    className="mt-0.5 size-5 shrink-0 text-danger"
                    strokeWidth={2}
                    aria-hidden
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Мгновенный разбор после ответа */}
        {isAnswered && (
          <div className="mt-5 space-y-3 border-t border-separator/70 pt-5 animate-appear">
            <div className="flex items-center gap-2">
              {isCorrectSelection ? (
                <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-success-strong">
                  <CheckCircle2 className="size-4.5 text-success" strokeWidth={2} aria-hidden />
                  Верно! +15 XP
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-danger-strong">
                  <XCircle className="size-4.5 text-danger" strokeWidth={2} aria-hidden />
                  Не совсем — разберёмся (+5 XP за попытку)
                </span>
              )}
            </div>

            <p className="text-[14px] leading-relaxed text-text/90">
              {currentQuestion.explanation}
            </p>

            <div className="flex items-start gap-2.5 rounded-[12px] bg-accent-soft/60 px-3.5 py-2.5 text-[13px] leading-relaxed text-text">
              <Lightbulb
                className="mt-0.5 size-4 shrink-0 text-accent"
                strokeWidth={2}
                aria-hidden
              />
              <span>
                <strong className="font-semibold">Запомнить:</strong> {currentQuestion.takeaway}
              </span>
            </div>

            <div className="pt-1">
              <Button
                type="button"
                size="lg"
                className="w-full"
                loading={isSaving}
                onClick={handleNext}
                icon={<ArrowRight className="size-4" strokeWidth={2} aria-hidden />}
              >
                {isLast ? 'Завершить и посмотреть итоги' : 'Следующий вопрос'}
              </Button>
            </div>
          </div>
        )}
      </Card>

      <p className="text-center text-[12px] text-subtle">
        Подсказка: клавиши <kbd className="rounded bg-surface-muted px-1.5 py-0.5 font-mono">1</kbd>–
        <kbd className="rounded bg-surface-muted px-1.5 py-0.5 font-mono">4</kbd> выбирают ответ,{' '}
        <kbd className="rounded bg-surface-muted px-1.5 py-0.5 font-mono">Enter</kbd> — дальше.
      </p>
    </div>
  );
}
