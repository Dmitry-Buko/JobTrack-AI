/** Общие данные и промпт-строители для AI-тренажёра. */

import { DATA_ONLY_RULE, tagBlock } from './prompt.ts';
import type { InterviewTopic } from './schemas.ts';

export interface ApplicationContext {
  company: string;
  position: string;
  description: string | null;
}

export interface SkillContext {
  name: string;
  level: number;
}

/** Ключи проверяются компилятором против INTERVIEW_TOPICS (schemas.ts). */
export const TOPIC_LABELS: Record<InterviewTopic, string> = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  react: 'React',
  redux_toolkit: 'Redux Toolkit и RTK Query',
  html_css: 'HTML и CSS',
  browser_apis: 'Браузерные API (DOM, события, хранилища, Web APIs)',
  networking: 'Работа с сетью (HTTP, REST, WebSocket, CORS, кэширование)',
  mixed: 'смешанная тема (JavaScript, TypeScript, React, Redux Toolkit, HTML/CSS, браузерные API, работа с сетью)',
};

export function topicLabel(topic: string): string {
  // Ключ приходит из zod-enum (schemas.ts), но на случай ручного вызова
  // неизвестное значение возвращается как есть.
  return TOPIC_LABELS[topic as InterviewTopic] ?? topic;
}

export function languageName(language: string): string {
  return language === 'en' ? 'английском' : 'русском';
}

export function difficultyExpectations(difficulty: string): string {
  switch (difficulty) {
    case 'junior':
      return 'уровень Junior: базовые понятия, типичные заблуждения, простые практические сценарии';
    case 'junior_plus':
      return 'уровень Junior+: базовые и промежуточные темы, понимание внутреннего устройства, разбор несложного кода';
    case 'middle':
      return 'уровень Middle: глубокое понимание, компромиссы решений, поиск ошибок в коде, оптимизация и лучшие практики';
    default:
      return 'уровень Junior';
  }
}

/**
 * Блок контекста вакансии для промптов. Поля пользователя (позиция,
 * компания, описание) — внутри тега <application> и санитизированы;
 * ничего не выдумываем сверх описания.
 */
export function applicationBlock(application: ApplicationContext | null): string {
  if (!application) return '';
  const header = `Позиция: ${application.position} в компании «${application.company}».`;
  const body = application.description
    ? `${header}\nОписание вакансии:\n${application.description}`
    : header;
  return (
    `\n\nКонтекст вакансии (используй только эти данные, не выдумывай требований):\n` +
    tagBlock('application', body)
  );
}

/**
 * Профиль навыков кандидата (самооценка 1–5) для персонализации вопросов.
 * Не заменяет выбранную тему и уровень, а помогает точнее проверять слабые и ключевые места.
 */
export function profileSkillsBlock(skills: SkillContext[] | null | undefined): string {
  if (!skills || skills.length === 0) return '';
  const body = skills
    .slice(0, 30)
    .map((skill) => `${skill.name} (самооценка: ${skill.level}/5)`)
    .join('\n');
  return (
    `\n\nПрофиль навыков кандидата (самооценка, учитывай для акцентов в рамках выбранной темы):\n` +
    tagBlock('profile', body)
  );
}

export const INTERVIEWER_SYSTEM =
  'Ты — практикующий Senior/Lead frontend-разработчик, который проводит живое техническое собеседование. ' +
  'Тебе важно реальное понимание сути, инженерное мышление и отсутствие опасных заблуждений, а НЕ заученные определения из учебника. ' +
  'Ты честно оцениваешь ответы, хвалишь за верную суть своими словами, спокойно объясняешь реальные ошибки ' +
  'и отдельно подсказываешь, чем можно усилить ответ. ' +
  'Ты всегда отвечаешь строго валидным JSON без markdown-обёрток. ' +
  DATA_ONLY_RULE;

/**
 * Единая анти-учебниковая рубрика для всех треков (JS, TS, React, RTK, HTML/CSS, Browser APIs, Сеть).
 * Защищает от академической придирчивости и штрафов за неспрошенные детали.
 */
export const ANTI_TEXTBOOK_RUBRIC =
  'Правила оценки (как на реальном собеседовании, а НЕ на школьном экзамене):\n' +
  '1. Смысл важнее терминов: если кандидат верно объяснил механику своими словами, через простую аналогию или рабочий кейс — ' +
  'это полноценный правильный ответ (4–5 баллов). ЗАПРЕЩЕНО снижать оценку только за отсутствие академических формулировок ' +
  'вроде «лексическое окружение», «реконсиляция» или дословных цитат из спецификации.\n' +
  '2. Не штрафуй за то, о чём не спрашивали: если вопрос не требовал приводить пример кода или продакшн-кейс, ' +
  'для practical_application обязательно поставь {"status":"insufficient_data","comment":"Вопрос не требовал примера из практики"}, ' +
  'не занижай оценку.\n' +
  '3. Калибровка шкалы 1–5 с учётом уровня сложности:\n' +
  '   - 5: суть понята полностью и верно для выбранного уровня, нет фактических ошибок, объяснение понятное (даже если короткое и разговорное).\n' +
  '   - 4: суть верна, но есть мелкая неточность или пропущен один важный для этого уровня нюанс.\n' +
  '   - 3: базовое представление есть, но упущена ключевая часть механики или ответ слишком расплывчатый.\n' +
  '   - 2: серьёзное заблуждение, которое на практике приведёт к багам.\n' +
  '   - 1: ответ неверный, пустой по сути или не на заданный вопрос.\n' +
  '4. Разделяй ошибки и бонусы:\n' +
  '   - В gaps пиши ТОЛЬКО реальные фактические ошибки и существенные пробелы для данного уровня.\n' +
  '   - В nice_to_have пиши академические термины, редкие edge-cases и детали, которые сделали бы ответ ещё сильнее на собеседовании (они НЕ должны снижать оценку).\n' +
  '5. В verdict выбери честный итог: "strong" (отличный ответ, 4.5–5), "good" (верно по сути, 3.8–4.4), ' +
  '"partial" (частично верно, 2.5–3.7), "weak" (есть серьёзные ошибки или пробел, < 2.5).\n' +
  '6. В model_answer напиши короткий живой ответ на 3–5 предложений — так, как сильный разработчик отвечает голосом за 40 секунд на реальном интервью, без энциклопедических простыней.';
