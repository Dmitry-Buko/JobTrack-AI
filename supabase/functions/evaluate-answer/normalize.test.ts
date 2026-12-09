import { describe, it } from '@std/testing/bdd';
import { expect } from '@std/expect';

import { evaluationSchema, normalizeEvaluation } from './normalize.ts';

describe('normalizeEvaluation', () => {
  it('нормализует новые поля verdict и nice_to_have и проходит evaluationSchema', () => {
    const raw = {
      scores: {
        correctness: { score: 5, comment: 'Верно' },
        completeness: { score: 4, comment: 'Достаточно для Junior' },
        understanding: 5,
        practical_application: { status: 'insufficient_data', comment: 'Не требовалось' },
        explanation_quality: { score: 5, comment: 'Понятно своими словами' },
      },
      verdict: 'strong',
      strengths: ['  Верно описана суть замыкания  ', ''],
      gaps: [],
      nice_to_have: ['Можно упомянуть Lexical Environment'],
      model_answer: 'Замыкание — это функция, которая помнит переменные из внешней области.',
      follow_up_question: '  ',
    };

    const parsed = evaluationSchema.safeParse(normalizeEvaluation(raw));
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.verdict).toBe('strong');
      expect(parsed.data.strengths).toEqual(['Верно описана суть замыкания']);
      expect(parsed.data.nice_to_have).toEqual(['Можно упомянуть Lexical Environment']);
      expect(parsed.data.follow_up_question).toBeNull();
      expect(parsed.data.scores.understanding).toEqual({ score: 5, comment: '' });
    }
  });

  it('отбрасывает невалидный verdict и сохраняет обратную совместимость без nice_to_have', () => {
    const raw = {
      scores: {
        correctness: 4,
        completeness: 4,
        understanding: 4,
        practical_application: 3,
        explanation_quality: 4,
      },
      verdict: 'unknown_status',
      strengths: ['Хорошая база'],
      gaps: ['Упущен нюанс'],
      model_answer: 'Короткий ответ',
      follow_up_question: null,
    };

    const parsed = evaluationSchema.safeParse(normalizeEvaluation(raw));
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.verdict).toBeUndefined();
      expect(parsed.data.nice_to_have).toEqual([]);
    }
  });
});
