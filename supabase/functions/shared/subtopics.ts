/**
 * Allowlist подтем по всем разделам тестового режима.
 * Ключи обязаны совпадать с клиентским конфигом:
 * src/features/interview-coach/lib/subtopics.ts
 * Свободный текст от пользователя в промпт не попадает —
 * любой ключ вне списка отбивается zod-схемой функции.
 */
export const JS_SUBTOPICS: Record<string, string> = {
  variables_scope: 'Переменные и область видимости (var/let/const, hoisting)',
  types_coercion: 'Типы данных и приведение типов',
  functions_closures: 'Функции и замыкания',
  this_context: 'this и контекст вызова',
  arrays_methods: 'Массивы и их методы',
  objects_destructuring: 'Объекты и деструктуризация',
  prototypes_classes: 'Прототипы и классы',
  promises_async: 'Промисы и async/await',
  event_loop: 'Event Loop',
  fetch_network: 'fetch и работа с сетью',
  dom_events: 'DOM и события',
  error_handling: 'Обработка ошибок',
  es_modules: 'Модули ES6',
  map_set: 'Map и Set',
  iterators_generators: 'Итераторы и генераторы',
};

export const TS_SUBTOPICS: Record<string, string> = {
  ts_primitives_unions: 'Базовые типы, union и intersection',
  ts_interfaces_aliases: 'Interfaces vs Type Aliases',
  ts_generics: 'Дженерики и ограничения (extends)',
  ts_narrowing_guards: 'Сужение типов и type guards',
  ts_utility_types: 'Utility Types (Partial, Pick, Omit, Record, ReturnType)',
  ts_mapped_conditional: 'Mapped и Conditional Types, ключевое слово infer',
  ts_strict_unknown_never: 'unknown, never, any и строгий режим компилятора',
  ts_config_modules: 'tsconfig, декларации .d.ts и модули',
};

export const REACT_SUBTOPICS: Record<string, string> = {
  react_jsx_rendering: 'JSX, компоненты, Virtual DOM и рендеринг',
  react_props_state: 'Props, State и однонаправленный поток данных',
  react_effect_lifecycle: 'useEffect, жизненный цикл и очистка эффектов',
  react_refs_dom: 'useRef, работа с DOM и мутабельные значения',
  react_memo_perf: 'Оптимизация рендера: memo, useMemo, useCallback',
  react_context_state: 'Context API и архитектура состояния',
  react_custom_hooks: 'Кастомные хуки и композиция логики',
  react_forms_events: 'Формы, управляемые поля и синтетические события',
  react_errors_suspense: 'Error Boundaries, Suspense и ленивая загрузка',
};

export const RTK_SUBTOPICS: Record<string, string> = {
  rtk_store_slices: 'configureStore, createSlice и иммутабельность (Immer)',
  rtk_async_thunks: 'Асинхронные экшены и createAsyncThunk',
  rtk_selectors_memo: 'Селекторы и мемоизация (createSelector)',
  rtk_query_basics: 'RTK Query: endpoints, queries и mutations',
  rtk_query_cache: 'RTK Query: кэш, теги инвалидации и оптимистичные обновления',
  rtk_architecture: 'Нормализация данных и границы глобального стейта',
};

export const HTML_CSS_SUBTOPICS: Record<string, string> = {
  html_semantics_a11y: 'Семантический HTML и доступность (ARIA, клавиатура)',
  css_cascade_specificity: 'Каскад, специфичность и наследование',
  css_box_sizing_units: 'Блочная модель и единицы измерения (rem, vw, dvh)',
  css_flexbox_grid: 'Flexbox и CSS Grid',
  css_positioning_stacking: 'Позиционирование и контекст наложения (z-index)',
  css_responsive_media: 'Адаптивная вёрстка, медиазапросы и container queries',
  css_animations_vars: 'CSS-переменные, transitions и анимации',
};

export const BROWSER_APIS_SUBTOPICS: Record<string, string> = {
  web_dom_propagation: 'DOM, всплытие, перехват и делегирование событий',
  web_storage_cookies: 'Web Storage, Cookies и IndexedDB',
  web_observers: 'IntersectionObserver, ResizeObserver и MutationObserver',
  web_workers_perf: 'Web Workers, Service Workers и метрики производительности',
  web_history_url: 'History API, URL и клиентская маршрутизация',
  web_security_xss: 'Безопасность браузера: XSS, CSRF, CSP и Same-Origin Policy',
};

export const NETWORKING_SUBTOPICS: Record<string, string> = {
  net_http_methods_codes: 'HTTP/1.1–HTTP/3, методы, заголовки и статус-коды',
  net_rest_json: 'REST API, идемпотентность, JSON и FormData',
  net_cors_preflight: 'CORS, preflight-запросы и передача credentials',
  net_auth_tokens: 'Аутентификация: JWT, сессии, OAuth 2.0, HttpOnly cookies',
  net_caching_cdn: 'HTTP-кэширование: Cache-Control, ETag и CDN',
  net_realtime_ws: 'WebSocket, Server-Sent Events (SSE) и polling',
};

export const ALL_SUBTOPICS: Record<string, string> = {
  ...JS_SUBTOPICS,
  ...TS_SUBTOPICS,
  ...REACT_SUBTOPICS,
  ...RTK_SUBTOPICS,
  ...HTML_CSS_SUBTOPICS,
  ...BROWSER_APIS_SUBTOPICS,
  ...NETWORKING_SUBTOPICS,
};

export const JS_SUBTOPIC_KEYS = Object.keys(JS_SUBTOPICS);
export const ALL_SUBTOPIC_KEYS = Object.keys(ALL_SUBTOPICS);

export function subtopicLabel(key: string): string {
  return ALL_SUBTOPICS[key] ?? key;
}
