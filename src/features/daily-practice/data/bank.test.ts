import { describe, expect, it } from 'vitest';

import { CONCRETE_PRACTICE_TOPICS } from '@/types/daily-practice';

import { PRACTICE_BANK, PRACTICE_BANK_BY_TOPIC } from './index';

describe('PRACTICE_BANK integrity', () => {
  it('covers all 7 concrete topics with at least 6 questions each', () => {
    for (const topic of CONCRETE_PRACTICE_TOPICS) {
      const list = PRACTICE_BANK_BY_TOPIC[topic];
      expect(list.length, `Topic ${topic} should have >= 6 questions`).toBeGreaterThanOrEqual(6);
      for (const q of list) {
        expect(q.topic).toBe(topic);
      }
    }
    expect(PRACTICE_BANK.length).toBeGreaterThanOrEqual(50);
  });

  it('has unique ids, 4 non-empty options, valid correctIndex, and explanations', () => {
    const seenIds = new Set<string>();
    for (const q of PRACTICE_BANK) {
      expect(seenIds.has(q.id), `Duplicate id: ${q.id}`).toBe(false);
      seenIds.add(q.id);

      expect(q.prompt.trim().length).toBeGreaterThan(5);
      expect(q.options).toHaveLength(4);
      for (const opt of q.options) {
        expect(opt.trim().length).toBeGreaterThan(0);
      }
      expect([0, 1, 2, 3]).toContain(q.correctIndex);
      expect(q.explanation.trim().length).toBeGreaterThan(15);
      expect(q.takeaway.trim().length).toBeGreaterThan(10);
      expect(q.source).toBe('bank');
    }
  });
});
