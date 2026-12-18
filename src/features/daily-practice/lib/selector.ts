import type {
  DailyPracticeProgress,
  PracticeQuestion,
  PracticeTrack,
} from '@/types/daily-practice';
import type { InterviewDifficulty } from '@/types/interview';

export type PracticeDifficultyFilter = 'all' | InterviewDifficulty;

export interface SelectQuestionsOptions {
  bank: PracticeQuestion[];
  progress: DailyPracticeProgress[];
  track: PracticeTrack;
  difficulty?: PracticeDifficultyFilter;
  count?: number;
  mistakesOnly?: boolean;
  nowMs?: number;
  rng?: () => number;
}

/**
 * Перемешивает массив (Fisher-Yates) без мутации исходного.
 */
function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Перемешивает 4 варианта ответа вопроса и корректно пересчитывает correctIndex,
 * чтобы пользователь не запоминал позицию правильного варианта.
 */
export function shuffleQuestionOptions(
  question: PracticeQuestion,
  rng: () => number = Math.random,
): PracticeQuestion {
  const indexed = question.options.map((text, idx) => ({
    text,
    isCorrect: idx === question.correctIndex,
  }));
  const mixed = shuffle(indexed, rng);
  const newCorrectIndex = mixed.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;

  return {
    ...question,
    options: [mixed[0].text, mixed[1].text, mixed[2].text, mixed[3].text],
    correctIndex: newCorrectIndex,
  };
}

/**
 * Возвращает список вопросов из банка, на которые последний ответ был неверным.
 */
export function getMistakeQuestions(
  bank: PracticeQuestion[],
  progress: DailyPracticeProgress[],
  track: PracticeTrack = 'mixed',
): PracticeQuestion[] {
  const wrongIds = new Set(progress.filter((p) => !p.last_correct).map((p) => p.question_id));
  return bank.filter(
    (q) => wrongIds.has(q.id) && (track === 'mixed' || q.topic === track),
  );
}

/**
 * Выбирает сбалансированную серию вопросов с приоритетом:
 * 1) ошибки (сначала те, у которых подошёл срок повторения);
 * 2) ещё не встреченные вопросы;
 * 3) давно пройденные вопросы (сначала с истёкшим next_review_at).
 * Для трека `mixed` старается не ставить подряд вопросы из одного раздела.
 */
export function selectPracticeQuestions({
  bank,
  progress,
  track,
  difficulty = 'all',
  count = 5,
  mistakesOnly = false,
  nowMs = Date.now(),
  rng = Math.random,
}: SelectQuestionsOptions): PracticeQuestion[] {
  const progressMap = new Map(progress.map((p) => [p.question_id, p]));

  let pool = bank.filter((q) => (track === 'mixed' ? true : q.topic === track));
  if (difficulty !== 'all') {
    const byDifficulty = pool.filter((q) => q.difficulty === difficulty);
    // Если по строгому фильтру вопросов меньше, чем нужно, доберём остальными из трека.
    pool = byDifficulty.length >= count ? byDifficulty : pool;
  }

  if (mistakesOnly) {
    const mistakes = pool.filter((q) => {
      const p = progressMap.get(q.id);
      return p != null && !p.last_correct;
    });
    return shuffle(mistakes, rng)
      .slice(0, count)
      .map((q) => shuffleQuestionOptions(q, rng));
  }

  const dueMistakes: PracticeQuestion[] = [];
  const otherMistakes: PracticeQuestion[] = [];
  const unseen: PracticeQuestion[] = [];
  const dueReview: PracticeQuestion[] = [];
  const rest: PracticeQuestion[] = [];

  for (const q of pool) {
    const p = progressMap.get(q.id);
    if (!p) {
      unseen.push(q);
      continue;
    }
    const reviewTime = Date.parse(p.next_review_at);
    const isDue = Number.isNaN(reviewTime) || reviewTime <= nowMs;
    if (!p.last_correct) {
      if (isDue) dueMistakes.push(q);
      else otherMistakes.push(q);
    } else if (isDue) {
      dueReview.push(q);
    } else {
      rest.push(q);
    }
  }

  const sortOldestSeen = (list: PracticeQuestion[]) =>
    [...list].sort((a, b) => {
      const ta = Date.parse(progressMap.get(a.id)?.last_seen_at ?? '') || 0;
      const tb = Date.parse(progressMap.get(b.id)?.last_seen_at ?? '') || 0;
      return ta - tb;
    });

  const orderedCandidates = [
    ...shuffle(dueMistakes, rng),
    ...shuffle(otherMistakes, rng),
    ...shuffle(unseen, rng),
    ...sortOldestSeen(dueReview),
    ...sortOldestSeen(rest),
  ];

  let picked: PracticeQuestion[];
  if (track === 'mixed') {
    // Сначала выбираем по одному вопросу из разных разделов, затем добираем оставшиеся.
    picked = [];
    const usedIds = new Set<string>();
    const usedTopics = new Set<string>();

    for (const q of orderedCandidates) {
      if (picked.length >= count) break;
      if (!usedTopics.has(q.topic)) {
        picked.push(q);
        usedIds.add(q.id);
        usedTopics.add(q.topic);
      }
    }
    for (const q of orderedCandidates) {
      if (picked.length >= count) break;
      if (!usedIds.has(q.id)) {
        picked.push(q);
        usedIds.add(q.id);
      }
    }
  } else {
    picked = orderedCandidates.slice(0, count);
  }

  return picked.map((q) => shuffleQuestionOptions(q, rng));
}
