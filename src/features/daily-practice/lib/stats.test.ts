import { describe, expect, it } from 'vitest';

import type { DailyPracticeRun } from '@/types/daily-practice';

import {
  calculateRunXp,
  computePracticeStats,
  shiftIsoDate,
  XP_PER_LEVEL,
} from './stats';

function makeRun(overrides: Partial<DailyPracticeRun> = {}): DailyPracticeRun {
  return {
    id: overrides.id ?? 'run-1',
    user_id: 'user-1',
    practice_date: overrides.practice_date ?? '2026-12-18',
    track: overrides.track ?? 'mixed',
    source: overrides.source ?? 'bank',
    difficulty: overrides.difficulty ?? 'junior_plus',
    total_questions: overrides.total_questions ?? 5,
    correct_count: overrides.correct_count ?? 4,
    xp_earned: overrides.xp_earned ?? 90,
    duration_sec: overrides.duration_sec ?? 120,
    items: overrides.items ?? [],
    completed_at: overrides.completed_at ?? '2026-12-18T10:00:00Z',
    created_at: overrides.created_at ?? '2026-12-18T10:00:00Z',
  };
}

describe('calculateRunXp', () => {
  it('awards effort XP, completion bonus, and perfect bonus on 5/5', () => {
    const perfect = calculateRunXp(5, 5);
    expect(perfect).toEqual({
      total: 110,
      answersXp: 75,
      completionBonus: 25,
      perfectBonus: 10,
    });

    const partial = calculateRunXp(3, 5);
    expect(partial).toEqual({
      total: 80, // 3*15 + 2*5 + 25
      answersXp: 55,
      completionBonus: 25,
      perfectBonus: 0,
    });
  });

  it('returns 0 for empty run', () => {
    expect(calculateRunXp(0, 0).total).toBe(0);
  });
});

describe('shiftIsoDate', () => {
  it('shifts across month boundaries accurately', () => {
    expect(shiftIsoDate('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftIsoDate('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('computePracticeStats', () => {
  it('computes active streak including today and handles multiple runs per day', () => {
    const runs = [
      makeRun({ id: '1', practice_date: '2026-12-18', xp_earned: 110, correct_count: 5 }),
      makeRun({ id: '2', practice_date: '2026-12-18', xp_earned: 90, correct_count: 4 }),
      makeRun({ id: '3', practice_date: '2026-12-17', xp_earned: 80, correct_count: 3 }),
      makeRun({ id: '4', practice_date: '2026-12-16', xp_earned: 90, correct_count: 4 }),
    ];

    const stats = computePracticeStats(runs, '2026-12-18');
    expect(stats.currentStreak).toBe(3);
    expect(stats.bestStreak).toBe(3);
    expect(stats.completedToday).toBe(true);
    expect(stats.runsToday).toBe(2);
    expect(stats.totalXp).toBe(370);
    expect(stats.level).toBe(Math.floor(370 / XP_PER_LEVEL) + 1);
    expect(stats.accuracyPercent).toBe(80);
    expect(stats.last7Days).toHaveLength(7);
    expect(stats.last7Days[6]).toMatchObject({
      date: '2026-12-18',
      completed: true,
      isToday: true,
    });
  });

  it('keeps streak alive when yesterday was completed but today is not yet done', () => {
    const runs = [
      makeRun({ id: '1', practice_date: '2026-12-17' }),
      makeRun({ id: '2', practice_date: '2026-12-16' }),
    ];
    const stats = computePracticeStats(runs, '2026-12-18');
    expect(stats.completedToday).toBe(false);
    expect(stats.currentStreak).toBe(2);
  });

  it('resets currentStreak to 0 after a missed day while preserving bestStreak', () => {
    const runs = [
      makeRun({ id: '1', practice_date: '2026-12-15' }),
      makeRun({ id: '2', practice_date: '2026-12-14' }),
      makeRun({ id: '3', practice_date: '2026-12-13' }),
    ];
    const stats = computePracticeStats(runs, '2026-12-18');
    expect(stats.currentStreak).toBe(0);
    expect(stats.bestStreak).toBe(3);
  });
});
