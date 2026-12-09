import { z } from 'zod';

import { requireUser } from '../shared/auth.ts';
import { handleOptions, jsonError, jsonOk } from '../shared/cors.ts';
import { chatJson, GeminiError } from '../shared/gemini.ts';
import {
  ANTI_TEXTBOOK_RUBRIC,
  difficultyExpectations,
  INTERVIEWER_SYSTEM,
  languageName,
  topicLabel,
} from '../shared/interview.ts';
import { tagBlock } from '../shared/prompt.ts';
import { checkRateLimit } from '../shared/ratelimit.ts';
import { topicEnum } from '../shared/schemas.ts';
import { ALL_SUBTOPIC_KEYS, subtopicLabel } from '../shared/subtopics.ts';
import { clampedString, clampText, parseBody } from '../shared/validate.ts';

import { evaluationSchema, normalizeEvaluation } from './normalize.ts';

const bodySchema = z.object({
  question: clampedString(2000, { min: 1 }),
  // В режиме подсказки (hint) ответа ещё нет — поле необязательное.
  // Длинная диктовка обрезается до валидации, а не роняет запрос.
  answer: clampedString(8000).optional(),
  topic: topicEnum,
  difficulty: z.enum(['junior', 'junior_plus', 'middle']),
  language: z.enum(['ru', 'en']),
  hint: z.boolean().optional(),
  // Подтема вопроса теста — только для уточнения промпта, необязательное.
  subtopic: z.string().max(100).optional(),
});

const hintSchema = z.object({ hint: z.string().min(1) });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return handleOptions();
  if (req.method !== 'POST') return jsonError(405, 'Метод не поддерживается.');

  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;

  const body = await parseBody(req, bodySchema);
  if ('error' in body) return body.error;

  const rate = await checkRateLimit(auth.supabase, 'evaluate-answer');
  if (rate === 'limited') {
    return jsonError(429, 'Достигнут лимит оценок за час. Немного подождите и продолжите.');
  }
  if (rate === 'error') {
    return jsonError(503, 'Не удалось проверить лимит запросов. Попробуйте позже.');
  }

  const { question, answer, topic, difficulty, language, hint } = body.data;
  const questionText = clampText(question, 2000);
  const answerText = typeof answer === 'string' ? clampText(answer) : '';
  // Точная тема вопроса теста (если передана) уточняет контекст оценки.
  const themeText =
    body.data.subtopic && ALL_SUBTOPIC_KEYS.includes(body.data.subtopic)
      ? subtopicLabel(body.data.subtopic)
      : topicLabel(topic);

  try {
    if (hint) {
      // Режим подсказки: направляем, но не раскрываем полный ответ.
      const raw = await chatJson(
        INTERVIEWER_SYSTEM,
        `Вопрос собеседования (${themeText}):\n${tagBlock('question', questionText)}\n\n` +
          `Дай короткую живую подсказку (1–2 предложения), которая натолкнёт кандидата на правильную мысль, ` +
          `но не раскрывает готовый ответ. Подсказку пиши на ${languageName(language)} языке.\n` +
          'Верни JSON вида {"hint": "..."}',
        500,
      );
      const parsed = hintSchema.safeParse(raw);
      if (!parsed.success) {
        return jsonError(502, 'AI вернул подсказку в неожиданном формате.');
      }
      return jsonOk({ hint: parsed.data.hint });
    }

    if (answerText.trim().length < 2) {
      return jsonError(400, 'Ответ слишком короткий для оценки.');
    }

    const raw = await chatJson(
      INTERVIEWER_SYSTEM,
      `Оцени ответ кандидата на вопрос технического собеседования.\n\n` +
        `Тема: ${themeText}. Ожидаемая глубина: ${difficultyExpectations(difficulty)}.\n` +
        `Вопрос:\n${tagBlock('question', questionText)}\n\nОтвет кандидата:\n${tagBlock('answer', answerText)}\n\n` +
        `${ANTI_TEXTBOOK_RUBRIC}\n\n` +
        `Пояснения пиши на ${languageName(language)} языке. Оцени по пяти критериям ` +
        '(correctness — отсутствие фактических ошибок, understanding — понимание сути вопроса, ' +
        'completeness — достаточность для выбранного уровня, explanation_quality — понятность объяснения своими словами, ' +
        'practical_application — практическое применение, если оно уместно вопросу).\n' +
        'Если уместно задать один короткий уточняющий вопрос, как на живом интервью — укажи его в follow_up_question, иначе null.\n' +
        'Формат scores (обязателен точно такой): {"correctness":{"score":5,"comment":"..."},' +
        '"completeness":{"score":4,"comment":"..."},"understanding":{"score":5,"comment":"..."},' +
        '"practical_application":{"status":"insufficient_data","comment":"Вопрос не требовал примера из практики"},' +
        '"explanation_quality":{"score":5,"comment":"..."}}.\n' +
        'Верни JSON с ключами: scores, verdict, strengths, gaps, nice_to_have, model_answer, follow_up_question.',
      3500,
    );

    const parsed = evaluationSchema.safeParse(normalizeEvaluation(raw));
    if (!parsed.success) {
      return jsonError(502, 'AI вернул оценку в неожиданном формате. Попробуйте отправить ответ ещё раз.');
    }
    return jsonOk(parsed.data);
  } catch (error) {
    const message = error instanceof GeminiError ? error.message : 'AI-сервис недоступен. Попробуйте позже.';
    return jsonError(502, message);
  }
});
