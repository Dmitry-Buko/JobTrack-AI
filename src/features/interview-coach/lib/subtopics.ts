import type { InterviewTopic } from '@/types/interview';

/**
 * Подтемы по всем разделам тестового тренажёра.
 * Ключи обязаны совпадать с allowlist на сервере:
 * supabase/functions/shared/subtopics.ts
 */
export interface Subtopic {
  key: string;
  label: string;
}

export const JS_SUBTOPICS: Subtopic[] = [
  { key: 'variables_scope', label: 'Переменные и область видимости' },
  { key: 'types_coercion', label: 'Типы данных и приведение типов' },
  { key: 'functions_closures', label: 'Функции и замыкания' },
  { key: 'this_context', label: 'this и контекст вызова' },
  { key: 'arrays_methods', label: 'Массивы и их методы' },
  { key: 'objects_destructuring', label: 'Объекты и деструктуризация' },
  { key: 'prototypes_classes', label: 'Прототипы и классы' },
  { key: 'promises_async', label: 'Промисы и async/await' },
  { key: 'event_loop', label: 'Event Loop' },
  { key: 'fetch_network', label: 'fetch и работа с сетью' },
  { key: 'dom_events', label: 'DOM и события' },
  { key: 'error_handling', label: 'Обработка ошибок' },
  { key: 'es_modules', label: 'Модули ES6' },
  { key: 'map_set', label: 'Map и Set' },
  { key: 'iterators_generators', label: 'Итераторы и генераторы' },
];

export const TS_SUBTOPICS: Subtopic[] = [
  { key: 'ts_primitives_unions', label: 'Базовые типы, union и intersection' },
  { key: 'ts_interfaces_aliases', label: 'Interfaces vs Type Aliases' },
  { key: 'ts_generics', label: 'Дженерики и ограничения (extends)' },
  { key: 'ts_narrowing_guards', label: 'Сужение типов и type guards' },
  { key: 'ts_utility_types', label: 'Utility Types' },
  { key: 'ts_mapped_conditional', label: 'Mapped и Conditional Types, infer' },
  { key: 'ts_strict_unknown_never', label: 'unknown, never, any и strict' },
  { key: 'ts_config_modules', label: 'tsconfig, .d.ts и модули' },
];

export const REACT_SUBTOPICS: Subtopic[] = [
  { key: 'react_jsx_rendering', label: 'JSX, Virtual DOM и рендеринг' },
  { key: 'react_props_state', label: 'Props, State и поток данных' },
  { key: 'react_effect_lifecycle', label: 'useEffect и жизненный цикл' },
  { key: 'react_refs_dom', label: 'useRef и работа с DOM' },
  { key: 'react_memo_perf', label: 'memo, useMemo и useCallback' },
  { key: 'react_context_state', label: 'Context API и архитектура стейта' },
  { key: 'react_custom_hooks', label: 'Кастомные хуки' },
  { key: 'react_forms_events', label: 'Формы и события' },
  { key: 'react_errors_suspense', label: 'Error Boundaries и Suspense' },
];

export const RTK_SUBTOPICS: Subtopic[] = [
  { key: 'rtk_store_slices', label: 'configureStore, createSlice и Immer' },
  { key: 'rtk_async_thunks', label: 'createAsyncThunk и сайд-эффекты' },
  { key: 'rtk_selectors_memo', label: 'Селекторы и createSelector' },
  { key: 'rtk_query_basics', label: 'RTK Query: queries и mutations' },
  { key: 'rtk_query_cache', label: 'RTK Query: кэш, теги и optimistic UI' },
  { key: 'rtk_architecture', label: 'Нормализация и границы Redux' },
];

export const HTML_CSS_SUBTOPICS: Subtopic[] = [
  { key: 'html_semantics_a11y', label: 'Семантика и доступность (a11y)' },
  { key: 'css_cascade_specificity', label: 'Каскад и специфичность' },
  { key: 'css_box_sizing_units', label: 'Блочная модель и единицы (rem, dvh)' },
  { key: 'css_flexbox_grid', label: 'Flexbox и CSS Grid' },
  { key: 'css_positioning_stacking', label: 'Позиционирование и z-index' },
  { key: 'css_responsive_media', label: 'Адаптив и container queries' },
  { key: 'css_animations_vars', label: 'CSS-переменные и анимации' },
];

export const BROWSER_APIS_SUBTOPICS: Subtopic[] = [
  { key: 'web_dom_propagation', label: 'DOM, всплытие и делегирование событий' },
  { key: 'web_storage_cookies', label: 'Storage, Cookies и IndexedDB' },
  { key: 'web_observers', label: 'Intersection / Resize / Mutation Observer' },
  { key: 'web_workers_perf', label: 'Web/Service Workers и производительность' },
  { key: 'web_history_url', label: 'History API и роутинг' },
  { key: 'web_security_xss', label: 'Безопасность: XSS, CSRF, CSP, CORS' },
];

export const NETWORKING_SUBTOPICS: Subtopic[] = [
  { key: 'net_http_methods_codes', label: 'HTTP, методы, заголовки и коды' },
  { key: 'net_rest_json', label: 'REST API, идемпотентность и JSON' },
  { key: 'net_cors_preflight', label: 'CORS и preflight-запросы' },
  { key: 'net_auth_tokens', label: 'JWT, сессии, OAuth 2.0 и Cookies' },
  { key: 'net_caching_cdn', label: 'Кэширование: Cache-Control и ETag' },
  { key: 'net_realtime_ws', label: 'WebSocket, SSE и polling' },
];

export const SUBTOPICS_BY_TOPIC: Record<Exclude<InterviewTopic, 'mixed'>, Subtopic[]> = {
  javascript: JS_SUBTOPICS,
  typescript: TS_SUBTOPICS,
  react: REACT_SUBTOPICS,
  redux_toolkit: RTK_SUBTOPICS,
  html_css: HTML_CSS_SUBTOPICS,
  browser_apis: BROWSER_APIS_SUBTOPICS,
  networking: NETWORKING_SUBTOPICS,
};

export const ALL_SUBTOPICS: Subtopic[] = Object.values(SUBTOPICS_BY_TOPIC).flat();

export const JS_SUBTOPIC_KEYS = JS_SUBTOPICS.map((subtopic) => subtopic.key) as [
  string,
  ...string[],
];

export const ALL_SUBTOPIC_KEYS = ALL_SUBTOPICS.map((subtopic) => subtopic.key) as [
  string,
  ...string[],
];

export const JS_SUBTOPIC_LABELS: Record<string, string> = Object.fromEntries(
  JS_SUBTOPICS.map((subtopic) => [subtopic.key, subtopic.label]),
);

export const ALL_SUBTOPIC_LABELS: Record<string, string> = Object.fromEntries(
  ALL_SUBTOPICS.map((subtopic) => [subtopic.key, subtopic.label]),
);

/** Подтемы для выбранного раздела (для mixed — полный список). */
export function subtopicsForTopic(topic: InterviewTopic): Subtopic[] {
  if (topic === 'mixed') return ALL_SUBTOPICS;
  return SUBTOPICS_BY_TOPIC[topic] ?? JS_SUBTOPICS;
}

/** Человекочитаемое имя темы по ключу (fallback — сам ключ). */
export function subtopicLabel(key: string | null | undefined): string {
  if (!key) return 'Тест';
  return ALL_SUBTOPIC_LABELS[key] ?? key;
}

/** Сколько тем выбирает кнопка «Любые темы». */
export const RANDOM_TOPICS_COUNT = 5;

/** Случайные темы для кнопки «Любые темы» в рамках выбранного раздела (без повторов). */
export function pickRandomSubtopics(
  count = RANDOM_TOPICS_COUNT,
  topic: InterviewTopic = 'javascript',
): string[] {
  const pool = subtopicsForTopic(topic).map((item) => item.key);
  const picked: string[] = [];
  const target = Math.min(count, pool.length);
  while (pool.length > 0 && picked.length < target) {
    const index = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(index, 1)[0]);
  }
  return picked;
}

/** Порог: подтема со средним баллом ниже считается слабой (для «Повторить слабые темы»). */
export const WEAK_SUBTOPIC_THRESHOLD = 3.5;

function normalize(value: string): string {
  return value.toLowerCase().replace(/ё/g, 'е').trim();
}

/**
 * Сопоставляет свободный текст слабых тем из отчётов («Замыкания», «Промисы», «useEffect»)
 * с ключами подтем: совпадение по вхождению нормализованных подстрок.
 */
export function matchWeakSubtopics(weakTopics: string[], topic?: InterviewTopic): string[] {
  const normalized = weakTopics.map(normalize).filter((value) => value.length >= 3);
  const candidates = topic ? subtopicsForTopic(topic) : ALL_SUBTOPICS;
  const matched: string[] = [];
  for (const subtopic of candidates) {
    const label = normalize(subtopic.label);
    const stem = label.split(/[\s,/]+/)[0];
    const hit = normalized.some(
      (weak) =>
        label.includes(weak) ||
        (stem.length >= 3 && weak.includes(stem)) ||
        weak.includes(label),
    );
    if (hit) matched.push(subtopic.key);
  }
  return matched;
}
