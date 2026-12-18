import { handleOptions, jsonError, jsonOk } from '../shared/cors.ts';
import { requireUser } from '../shared/auth.ts';
import { chatJson, GeminiError } from '../shared/gemini.ts';
import {
  difficultyExpectations,
  profileSkillsBlock,
  topicLabel,
} from '../shared/interview.ts';
import { DATA_ONLY_RULE, tagBlock } from '../shared/prompt.ts';
import { checkRateLimit } from '../shared/ratelimit.ts';
import { parseBody } from '../shared/validate.ts';
import {
  CONCRETE_TOPICS,
  dailyPracticeBodySchema,
  dailyPracticeResponseSchema,
} from './schema.ts';

const PRACTICE_SYSTEM =
  'Ты — Senior Frontend-разработчик и автор короткого ежедневного тренажёра (формат «5 минут в день»). ' +
  'Ты составляешь практичные квизы с короткими фрагментами кода (до 14 строк), которые проверяют реальное понимание механики и типичные ловушки с собеседований. ' +
  'Всегда проверяй правильность своего кода и убедись, что ровно один из 4 вариантов ответа абсолютно точен. ' +
  'Отвечай строго валидным JSON без markdown-обёрток. ' +
  DATA_ONLY_RULE;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return handleOptions();
  if (req.method !== 'POST') return jsonError(405, 'Метод не поддерживается.');

  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;

  const body = await parseBody(req, dailyPracticeBodySchema);
  if ('error' in body) return body.error;

  const rate = await checkRateLimit(auth.supabase, 'daily-practice-questions');
  if (rate === 'limited') {
    return jsonError(
      429,
      'Слишком много AI-сетов за последний час. Пока можно пройти серию из встроенного банка вопросов.',
    );
  }
  if (rate === 'error') {
    return jsonError(503, 'Не удалось проверить лимит запросов. Попробуйте позже.');
  }

  const { track, difficulty, count, weakTopics, skills } = body.data;

  const weakBlock =
    weakTopics && weakTopics.length > 0
      ? `\n\nСлабые темы кандидата (по возможности сделай 1–2 вопроса с акцентом на них в рамках выбранного трека):\n` +
        tagBlock('profile', weakTopics.join(', '))
      : '';

  const topicInstruction =
    track === 'mixed'
      ? `Распредели ${count} вопросов по разным разделам из списка: ${CONCRETE_TOPICS.join(', ')}. Поле topic каждого вопроса — строго один из этих ключей.`
      : `Все ${count} вопросов должны относиться к разделу "${track}" (${topicLabel(track)}). Поле topic каждого вопроса — строго "${track}".`;

  const userPrompt =
    `Сгенерируй ровно ${count} практических квиз-вопросов на русском языке для ежедневного тренажёра разработчика.\n` +
    `Сложность: ${difficultyExpectations(difficulty)}.\n` +
    `${topicInstruction}\n\n` +
    'Требования к каждому вопросу:\n' +
    '- чередуй типы: "output" («Что выведет код?»), "bug" («Найди баг / почему сломается?»), "concept" («Как работает на практике?»);\n' +
    '- добавляй короткий, читаемый, синтаксически валидный фрагмент кода (3–14 строк) там, где это уместно (для output и bug код обязателен);\n' +
    '- 4 правдоподобных варианта ответа в массиве options (без букв A/B/C/D в начале и без очевидных заглушек);\n' +
    '- correctIndex — индекс правильного ответа (0, 1, 2 или 3), проверь дважды, что код действительно даёт этот результат;\n' +
    '- explanation — живой и чёткий разбор на 2–4 предложения: почему правильный вариант работает именно так и в чём ловушка;\n' +
    '- takeaway — 1 короткое предложение-правило, которое полезно запомнить для собеседования.\n\n' +
    'Верни строго JSON вида:\n' +
    '{\n' +
    '  "questions": [\n' +
    '    {\n' +
    '      "topic": "javascript",\n' +
    '      "kind": "output",\n' +
    '      "prompt": "...",\n' +
    '      "code": "...",\n' +
    '      "codeLang": "js",\n' +
    '      "options": ["...", "...", "...", "..."],\n' +
    '      "correctIndex": 0,\n' +
    '      "explanation": "...",\n' +
    '      "takeaway": "..."\n' +
    '    }\n' +
    '  ]\n' +
    '}' +
    profileSkillsBlock(skills) +
    weakBlock;

  try {
    const raw = await chatJson(PRACTICE_SYSTEM, userPrompt, 5000);
    const parsed = dailyPracticeResponseSchema.safeParse(raw);
    if (!parsed.success) {
      return jsonError(502, 'AI вернул вопросы в неожиданном формате. Попробуйте ещё раз.');
    }

    const questions = parsed.data.questions.slice(0, count).map((q, index) => ({
      id: `ai-${Date.now()}-${index}`,
      topic: track === 'mixed' ? q.topic : track,
      kind: q.kind,
      difficulty,
      prompt: q.prompt,
      code: q.code ?? undefined,
      codeLang: q.codeLang ?? undefined,
      options: q.options,
      correctIndex: q.correctIndex as 0 | 1 | 2 | 3,
      explanation: q.explanation,
      takeaway: q.takeaway,
      source: 'ai' as const,
    }));

    return jsonOk({ questions });
  } catch (error) {
    const message =
      error instanceof GeminiError
        ? error.message
        : 'AI-сервис недоступен. Попробуйте позже или пройдите серию из встроенного банка.';
    return jsonError(502, message);
  }
});
