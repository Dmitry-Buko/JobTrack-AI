import { localDateString } from '@/lib/utils';
import type {
  DailyPracticeRun,
  PracticeDayActivity,
  PracticeStats,
} from '@/types/daily-practice';

export const XP_PER_CORRECT = 15;
export const XP_PER_WRONG = 5;
export const XP_COMPLETION_BONUS = 25;
export const XP_PERFECT_BONUS = 10;
export const XP_PER_LEVEL = 250;

const SHORT_WEEKDAYS_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export interface XpBreakdown {
  total: number;
  answersXp: number;
  completionBonus: number;
  perfectBonus: number;
}

/**
 * Формула XP за завершённую серию:
 * +15 за верный ответ, +5 за попытку при ошибке, +25 за завершение, +10 за 100% результат.
 */
export function calculateRunXp(correctCount: number, totalQuestions: number): XpBreakdown {
  const safeTotal = Math.max(0, totalQuestions);
  const safeCorrect = Math.max(0, Math.min(correctCount, safeTotal));
  const wrongCount = safeTotal - safeCorrect;

  const answersXp = safeCorrect * XP_PER_CORRECT + wrongCount * XP_PER_WRONG;
  const completionBonus = safeTotal > 0 ? XP_COMPLETION_BONUS : 0;
  const perfectBonus = safeTotal > 0 && safeCorrect === safeTotal ? XP_PERFECT_BONUS : 0;

  return {
    total: answersXp + completionBonus + perfectBonus,
    answersXp,
    completionBonus,
    perfectBonus,
  };
}

/** Сдвигает календарную дату YYYY-MM-DD на deltaDays дней без проблем с часовым поясом. */
export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function weekdayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return SHORT_WEEKDAYS_RU[dt.getUTCDay()] ?? '';
}

/**
 * Вычисляет текущую и лучшую серии дней (стрик), XP, уровень, точность и 7-дневную активность.
 */
export function computePracticeStats(
  runs: DailyPracticeRun[],
  today: string = localDateString(),
): PracticeStats {
  const activeDates = new Set<string>();
  let totalXp = 0;
  let totalAnswered = 0;
  let totalCorrect = 0;
  let runsToday = 0;

  for (const run of runs) {
    if (run.practice_date) {
      activeDates.add(run.practice_date);
      if (run.practice_date === today) {
        runsToday += 1;
      }
    }
    totalXp += run.xp_earned;
    totalAnswered += run.total_questions;
    totalCorrect += run.correct_count;
  }

  const completedToday = activeDates.has(today);
  const yesterday = shiftIsoDate(today, -1);

  // Текущий стрик: считаем от сегодня (если сегодня пройдено) или от вчера (если сегодня ещё впереди).
  let currentStreak = 0;
  let cursor = completedToday ? today : activeDates.has(yesterday) ? yesterday : null;
  while (cursor !== null && activeDates.has(cursor)) {
    currentStreak += 1;
    cursor = shiftIsoDate(cursor, -1);
  }

  // Лучший стрик за всю историю.
  const sortedDates = [...activeDates].sort();
  let bestStreak = 0;
  let running = 0;
  let prevDate: string | null = null;
  for (const date of sortedDates) {
    if (prevDate !== null && shiftIsoDate(prevDate, 1) === date) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prevDate = date;
  }

  const level = Math.floor(totalXp / XP_PER_LEVEL) + 1;
  const levelProgressXp = totalXp % XP_PER_LEVEL;

  const last7Days: PracticeDayActivity[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const date = shiftIsoDate(today, offset);
    last7Days.push({
      date,
      label: weekdayLabel(date),
      completed: activeDates.has(date),
      isToday: offset === 0,
    });
  }

  return {
    currentStreak,
    bestStreak,
    totalXp,
    level,
    levelProgressXp,
    levelTargetXp: XP_PER_LEVEL,
    totalRuns: runs.length,
    totalAnswered,
    accuracyPercent:
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : null,
    completedToday,
    runsToday,
    last7Days,
  };
}
