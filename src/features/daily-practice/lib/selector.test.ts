import { describe, expect, it } from 'vitest';

import type { DailyPracticeProgress, PracticeQuestion } from '@/types/daily-practice';

import { PRACTICE_BANK } from '../data';
import {
  getMistakeQuestions,
  selectPracticeQuestions,
  shuffleQuestionOptions,
} from './selector';

function makeProgress(
  questionId: string,
  topic: DailyPracticeProgress['topic'],
  overrides: Partial<DailyPracticeProgress> = {},
): DailyPracticeProgress {
  return {
    user_id: 'u1',
    question_id: questionId,
    topic,
    attempts: 1,
    correct_attempts: overrides.last_correct ? 1 : 0,
    last_correct: false,
    last_seen_at: '2026-12-10T10:00:00Z',
    next_review_at: '2026-12-11T10:00:00Z',
    ...overrides,
  };
}

describe('shuffleQuestionOptions', () => {
  it('preserves the exact correct answer text after shuffling', () => {
    const q: PracticeQuestion = PRACTICE_BANK[0];
    const expectedText = q.options[q.correctIndex];

    const shuffled = shuffleQuestionOptions(q, () => 0.25);
    expect(shuffled.options).toHaveLength(4);
    expect(shuffled.options[shuffled.correctIndex]).toBe(expectedText);
    expect([...shuffled.options].sort()).toEqual([...q.options].sort());
  });
});

describe('selectPracticeQuestions', () => {
  it('prioritizes due mistakes before unseen questions', () => {
    const jsQuestions = PRACTICE_BANK.filter((q) => q.topic === 'javascript');
    const targetWrong = jsQuestions[jsQuestions.length - 1];
    const progress = [
      makeProgress(targetWrong.id, 'javascript', {
        last_correct: false,
        next_review_at: '2026-12-01T00:00:00Z',
      }),
    ];

    const picked = selectPracticeQuestions({
      bank: PRACTICE_BANK,
      progress,
      track: 'javascript',
      count: 5,
      nowMs: Date.parse('2026-12-18T12:00:00Z'),
      rng: () => 0.5,
    });

    expect(picked).toHaveLength(5);
    expect(picked[0].id).toBe(targetWrong.id);
    expect(picked.every((q) => q.topic === 'javascript')).toBe(true);
  });

  it('balances topics in mixed mode', () => {
    const picked = selectPracticeQuestions({
      bank: PRACTICE_BANK,
      progress: [],
      track: 'mixed',
      count: 5,
      rng: () => 0.5,
    });

    expect(picked).toHaveLength(5);
    const uniqueTopics = new Set(picked.map((q) => q.topic));
    expect(uniqueTopics.size).toBe(5);
  });

  it('returns only mistakes when mistakesOnly is true', () => {
    const q1 = PRACTICE_BANK[0];
    const q2 = PRACTICE_BANK[1];
    const progress = [
      makeProgress(q1.id, q1.topic, { last_correct: false }),
      makeProgress(q2.id, q2.topic, { last_correct: true, correct_attempts: 1 }),
    ];

    const mistakes = getMistakeQuestions(PRACTICE_BANK, progress, 'mixed');
    expect(mistakes.map((q) => q.id)).toEqual([q1.id]);

    const picked = selectPracticeQuestions({
      bank: PRACTICE_BANK,
      progress,
      track: 'mixed',
      count: 5,
      mistakesOnly: true,
      rng: () => 0.5,
    });
    expect(picked.map((q) => q.id)).toEqual([q1.id]);
  });
});
