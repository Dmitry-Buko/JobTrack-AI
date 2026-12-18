import { expect } from '@std/expect';
import { describe, it } from '@std/testing/bdd';

import { dailyPracticeBodySchema, dailyPracticeResponseSchema } from './schema.ts';

describe('dailyPracticeBodySchema', () => {
  it('accepts valid payload with default count', () => {
    const parsed = dailyPracticeBodySchema.safeParse({
      track: 'react',
      difficulty: 'junior_plus',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.count).toBe(5);
    }
  });

  it('rejects out-of-range count', () => {
    const parsed = dailyPracticeBodySchema.safeParse({
      track: 'javascript',
      difficulty: 'middle',
      count: 25,
    });
    expect(parsed.success).toBe(false);
  });
});

describe('dailyPracticeResponseSchema', () => {
  it('validates well-formed AI questions', () => {
    const parsed = dailyPracticeResponseSchema.safeParse({
      questions: [
        {
          topic: 'javascript',
          kind: 'output',
          prompt: 'Что выведет этот фрагмент кода в консоль?',
          code: 'console.log(typeof null);',
          codeLang: 'js',
          options: ['"object"', '"null"', '"undefined"', 'TypeError'],
          correctIndex: 0,
          explanation: 'Исторический баг JS: typeof null возвращает "object".',
          takeaway: 'Для проверки на null используйте строгое сравнение === null.',
        },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects options with wrong length or invalid index', () => {
    const parsed = dailyPracticeResponseSchema.safeParse({
      questions: [
        {
          topic: 'javascript',
          kind: 'output',
          prompt: 'Что выведет этот фрагмент кода?',
          options: ['A', 'B', 'C'],
          correctIndex: 4,
          explanation: 'Короткое объяснение достаточной длины.',
          takeaway: 'Короткий вывод.',
        },
      ],
    });
    expect(parsed.success).toBe(false);
  });
});
