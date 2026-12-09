import type {
  AnswerEvaluation,
  EvaluationCriterion,
  InterviewMessage,
  SessionReport,
  SkippedAnswerMark,
} from '@/types/interview';

import type { reportResponseSchema } from './schemas';

export type ReportAiPart = ReturnType<typeof reportResponseSchema.parse>;

/**
 * Веса критериев: упор на понимание сути (35%) и корректность (35%).
 * Если критерий получил insufficient_data (например, вопрос не просил пример кода),
 * его вес перераспределяется между оценёнными критериями — кандидат не теряет балл.
 */
export const CRITERION_WEIGHTS: Record<EvaluationCriterion, number> = {
  understanding: 0.35,
  correctness: 0.35,
  completeness: 0.15,
  explanation_quality: 0.1,
  practical_application: 0.05,
};

function isEvaluation(
  value: AnswerEvaluation | SkippedAnswerMark | null | undefined,
): value is AnswerEvaluation {
  return Boolean(value) && !('skipped' in (value as SkippedAnswerMark));
}

/**
 * Взвешенная оценка одного ответа (1–5) с точностью до 0.1.
 * null — если ни один критерий не оценён числом.
 */
export function computeEvaluationScore(evaluation: AnswerEvaluation | null | undefined): number | null {
  if (!evaluation) return null;
  let weightedSum = 0;
  let totalWeight = 0;
  for (const [criterion, entry] of Object.entries(evaluation.scores) as Array<
    [EvaluationCriterion, AnswerEvaluation['scores'][EvaluationCriterion]]
  >) {
    if (!('score' in entry)) continue;
    const weight = CRITERION_WEIGHTS[criterion] ?? 0.2;
    weightedSum += entry.score * weight;
    totalWeight += weight;
  }
  if (totalWeight === 0) return null;
  return Math.round((weightedSum / totalWeight) * 10) / 10;
}

/**
 * Средний балл по всем оценённым ответам сессии (1–5) на основе взвешенных оценок.
 * null — если ни один ответ не имеет числовых оценок.
 */
export function computeOverallScore(messages: Pick<InterviewMessage, 'role' | 'evaluation'>[]): number | null {
  const answerScores: number[] = [];
  for (const message of messages) {
    if (message.role !== 'user' || !isEvaluation(message.evaluation)) continue;
    const score = computeEvaluationScore(message.evaluation);
    if (score !== null) answerScores.push(score);
  }
  if (answerScores.length === 0) return null;
  return Math.round((answerScores.reduce((sum, score) => sum + score, 0) / answerScores.length) * 10) / 10;
}

/** Собирает итоговый SessionReport из ответа AI и локальных данных диалога. */
export function assembleReport(
  ai: ReportAiPart,
  messages: Pick<InterviewMessage, 'role' | 'content' | 'evaluation'>[],
): SessionReport {
  return {
    total_questions: ai.total_questions,
    answered_questions: ai.answered_questions,
    skipped_questions: ai.skipped_questions,
    overall_score: computeOverallScore(messages),
    strengths: ai.strengths,
    weak_topics: ai.weak_topics,
    weak_answers: ai.weak_answers,
    topics_to_review: ai.topics_to_review,
    recommendations: ai.recommendations,
    conclusion: ai.conclusion,
  };
}

/** Средняя оценка по одному критерию — для дашборда и отчёта. */
export function averageByCriterion(
  messages: Pick<InterviewMessage, 'role' | 'evaluation'>[],
): Partial<Record<EvaluationCriterion, number>> {
  const sums = new Map<EvaluationCriterion, { sum: number; count: number }>();
  for (const message of messages) {
    if (message.role !== 'user' || !isEvaluation(message.evaluation)) continue;
    for (const [criterion, score] of Object.entries(message.evaluation.scores) as Array<
      [EvaluationCriterion, AnswerEvaluation['scores'][EvaluationCriterion]]
    >) {
      if (!('score' in score)) continue;
      const current = sums.get(criterion) ?? { sum: 0, count: 0 };
      sums.set(criterion, { sum: current.sum + score.score, count: current.count + 1 });
    }
  }
  const result: Partial<Record<EvaluationCriterion, number>> = {};
  for (const [criterion, { sum, count }] of sums) {
    result[criterion] = Math.round((sum / count) * 10) / 10;
  }
  return result;
}
