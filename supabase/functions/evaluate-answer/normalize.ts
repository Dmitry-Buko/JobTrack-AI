import { z } from 'zod';

/** Оценка по критерию: либо балл 1–5 с комментарием, либо «insufficient_data». */
export const scoreCriterion = z.union([
  z.object({
    score: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
    comment: z.string(),
  }),
  z.object({ status: z.literal('insufficient_data'), comment: z.string() }),
]);

export const verdictEnum = z.enum(['strong', 'good', 'partial', 'weak']);

export const evaluationSchema = z.object({
  scores: z.object({
    correctness: scoreCriterion,
    completeness: scoreCriterion,
    understanding: scoreCriterion,
    practical_application: scoreCriterion,
    explanation_quality: scoreCriterion,
  }),
  verdict: verdictEnum.optional(),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  nice_to_have: z.array(z.string()).optional(),
  model_answer: z.string(),
  follow_up_question: z.string().nullable(),
});

const VALID_VERDICTS = new Set(['strong', 'good', 'partial', 'weak']);

function cleanStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Приводит ответ модели к строгой схеме: модели (особенно лёгкие) возвращают
 * оценки числами вместо объектов, пропускают comment, nice_to_have или follow_up_question.
 */
export function normalizeEvaluation(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const data = { ...(raw as Record<string, unknown>) };

  if (data.scores && typeof data.scores === 'object' && !Array.isArray(data.scores)) {
    const scores: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data.scores as Record<string, unknown>)) {
      if (typeof value === 'number') {
        scores[key] = { score: Math.min(5, Math.max(1, Math.round(value))), comment: '' };
      } else if (value && typeof value === 'object') {
        const entry = value as Record<string, unknown>;
        const comment = typeof entry.comment === 'string' ? entry.comment : '';
        if (entry.status === 'insufficient_data') {
          scores[key] = { status: 'insufficient_data', comment };
        } else if (typeof entry.score === 'number') {
          scores[key] = { score: Math.min(5, Math.max(1, Math.round(entry.score))), comment };
        }
      }
    }
    data.scores = scores;
  }

  if (typeof data.verdict !== 'string' || !VALID_VERDICTS.has(data.verdict)) {
    delete data.verdict;
  }

  if (typeof data.follow_up_question !== 'string' || !data.follow_up_question.trim()) {
    data.follow_up_question = null;
  }
  data.strengths = cleanStringArray(data.strengths);
  data.gaps = cleanStringArray(data.gaps);
  data.nice_to_have = cleanStringArray(data.nice_to_have);
  if (typeof data.model_answer !== 'string') data.model_answer = '';
  return data;
}
