import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';

import { supabase } from '@/lib/supabase';
import type {
  DailyPracticeProgress,
  DailyPracticeRun,
  DailyPracticeRunInsert,
  DailyPracticeRunItem,
} from '@/types/daily-practice';

interface RequestError {
  message: string;
}

interface SavePracticeRunArgs {
  run: DailyPracticeRunInsert;
  /** Текущий прогресс пользователя (для корректного инкремента attempts / интервалов). */
  existingProgress: DailyPracticeProgress[];
}

/** Расчёт следующего срока повторения для вопроса банка: ошибка -> 12 ч, успехи -> 1д / 3д / 7д / 14д. */
function computeNextReviewIso(correctStreakCount: number, isCorrect: boolean, nowMs: number): string {
  const hourMs = 60 * 60 * 1000;
  const dayMs = 24 * hourMs;
  if (!isCorrect) {
    return new Date(nowMs + 12 * hourMs).toISOString();
  }
  const days =
    correctStreakCount <= 1 ? 1 : correctStreakCount === 2 ? 3 : correctStreakCount === 3 ? 7 : 14;
  return new Date(nowMs + days * dayMs).toISOString();
}

function normalizeItems(raw: unknown): DailyPracticeRunItem[] {
  return Array.isArray(raw) ? (raw as DailyPracticeRunItem[]) : [];
}

export const dailyPracticeApi = createApi({
  reducerPath: 'dailyPracticeApi',
  baseQuery: fakeBaseQuery<RequestError>(),
  tagTypes: ['PracticeRuns', 'PracticeProgress'],
  endpoints: (builder) => ({
    getPracticeRuns: builder.query<DailyPracticeRun[], void>({
      queryFn: async () => {
        const { data, error } = await supabase
          .from('daily_practice_runs')
          .select('*')
          .order('completed_at', { ascending: false })
          .limit(200);
        if (error) return { error: { message: error.message } };
        const runs = ((data ?? []) as Array<Omit<DailyPracticeRun, 'items'> & { items: unknown }>).map(
          (row) => ({
            ...row,
            items: normalizeItems(row.items),
          }),
        );
        return { data: runs };
      },
      providesTags: ['PracticeRuns'],
    }),

    getPracticeProgress: builder.query<DailyPracticeProgress[], void>({
      queryFn: async () => {
        const { data, error } = await supabase
          .from('daily_practice_progress')
          .select('*')
          .order('last_seen_at', { ascending: false });
        if (error) return { error: { message: error.message } };
        return { data: (data ?? []) as DailyPracticeProgress[] };
      },
      providesTags: ['PracticeProgress'],
    }),

    savePracticeRun: builder.mutation<DailyPracticeRun, SavePracticeRunArgs>({
      queryFn: async ({ run, existingProgress }) => {
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) {
          return { error: { message: 'Требуется вход в аккаунт' } };
        }
        const userId = userData.user.id;

        const { data: insertedRun, error: runError } = await supabase
          .from('daily_practice_runs')
          .insert({
            user_id: userId,
            ...run,
          })
          .select()
          .single();

        if (runError) return { error: { message: runError.message } };

        // Обновляем интервальное повторение только для вопросов встроенного банка.
        if (run.source === 'bank' && run.items.length > 0) {
          const progressMap = new Map(existingProgress.map((p) => [p.question_id, p]));
          const nowMs = Date.now();
          const nowIso = new Date(nowMs).toISOString();

          const upsertRows = run.items.map((item) => {
            const prev = progressMap.get(item.questionId);
            const attempts = (prev?.attempts ?? 0) + 1;
            const correctAttempts = (prev?.correct_attempts ?? 0) + (item.isCorrect ? 1 : 0);
            return {
              user_id: userId,
              question_id: item.questionId,
              topic: item.topic,
              attempts,
              correct_attempts: correctAttempts,
              last_correct: item.isCorrect,
              last_seen_at: nowIso,
              next_review_at: computeNextReviewIso(correctAttempts, item.isCorrect, nowMs),
            };
          });

          const { error: progressError } = await supabase
            .from('daily_practice_progress')
            .upsert(upsertRows, { onConflict: 'user_id,question_id' });

          if (progressError) {
            console.warn('[daily-practice] Не удалось обновить прогресс вопросов:', progressError.message);
          }
        }

        const row = insertedRun as Omit<DailyPracticeRun, 'items'> & { items: unknown };
        return {
          data: {
            ...row,
            items: normalizeItems(row.items),
          },
        };
      },
      invalidatesTags: ['PracticeRuns', 'PracticeProgress'],
    }),
  }),
});

export const {
  useGetPracticeRunsQuery,
  useGetPracticeProgressQuery,
  useSavePracticeRunMutation,
} = dailyPracticeApi;
