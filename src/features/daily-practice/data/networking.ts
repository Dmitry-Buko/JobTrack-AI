import type { PracticeQuestion } from '@/types/daily-practice';

export const NETWORKING_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'net-fetch-404-01',
    topic: 'networking',
    kind: 'output',
    difficulty: 'junior',
    prompt: 'Что выведет консоль, если сервер вернул HTTP 404 Not Found?',
    code: `try {
  const res = await fetch('/api/missing');
  console.log('then', res.status, res.ok);
} catch (err) {
  console.log('catch');
}`,
    codeLang: 'js',
    options: [
      '"then", 404, false',
      '"catch"',
      '"then", 404, true',
      'Промис повиснет навсегда',
    ],
    correctIndex: 0,
    explanation:
      'fetch отклоняет промис только при сетевой ошибке (нет интернета, DNS, CORS, abort). Ответы 404 и 500 считаются полученным HTTP-ответом, поэтому управление остаётся в try, а res.ok равен false.',
    takeaway: 'При работе с fetch всегда проверяйте if (!res.ok) throw new Error(...) перед чтением тела.',
    source: 'bank',
  },
  {
    id: 'net-cors-preflight-02',
    topic: 'networking',
    kind: 'concept',
    difficulty: 'junior_plus',
    prompt: 'Почему перед кросс-доменным POST-запросом с заголовком Authorization и JSON-телом браузер сам отправляет OPTIONS-запрос?',
    code: `fetch('https://api.example.com/jobs', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: 'Bearer token',
  },
  body: JSON.stringify({ title: 'Frontend' }),
});`,
    codeLang: 'js',
    options: [
      'Это CORS preflight-запрос: браузер спрашивает у сервера разрешение на небезопасный метод/заголовки перед отправкой данных',
      'Браузер проверяет скорость соединения перед POST',
      'Сервер принудительно перенаправляет все POST на OPTIONS',
      'Это баг fetch, которого нет в XMLHttpRequest',
    ],
    correctIndex: 0,
    explanation:
      'Запрос с Content-Type: application/json или кастомным заголовком Authorization не является «простым» (simple request). Браузер обязан сначала отправить preflight OPTIONS и проверить заголовки Access-Control-Allow-Origin / Methods / Headers.',
    takeaway: 'CORS проверяет и блокирует именно браузер (не Postman и не curl), опираясь на заголовки ответа сервера.',
    source: 'bank',
  },
  {
    id: 'net-401-vs-403-03',
    topic: 'networking',
    kind: 'concept',
    difficulty: 'junior',
    prompt: 'В чём разница между HTTP-статусами 401 Unauthorized и 403 Forbidden?',
    code: `HTTP/1.1 401 Unauthorized
HTTP/1.1 403 Forbidden`,
    codeLang: 'http',
    options: [
      '401 — пользователь не аутентифицирован (нет/протух токен); 403 — личность известна, но прав доступа недостаточно',
      '401 — страница не найдена; 403 — ошибка сервера',
      '401 возвращается только для GET, а 403 — для POST',
      'Это синонимы, выбор зависит только от фреймворка',
    ],
    correctIndex: 0,
    explanation:
      'Несмотря на название «Unauthorized», 401 означает отсутствие или невалидность аутентификации (поможет вход/обновление токена). 403 означает отказ в авторизации: сервер знает, кто вы, но роль/права не позволяют выполнить действие.',
    takeaway: 'На 401 клиент обычно обновляет токен или ведёт на /login; на 403 показывает сообщение об отсутствии прав.',
    source: 'bank',
  },
  {
    id: 'net-etag-cache-04',
    topic: 'networking',
    kind: 'concept',
    difficulty: 'middle',
    prompt: 'Как работает условный запрос с ETag и статусом 304 Not Modified?',
    code: `GET /api/profile HTTP/1.1
If-None-Match: "v42-a8f9"

HTTP/1.1 304 Not Modified`,
    codeLang: 'http',
    options: [
      'Если ресурс на сервере не изменился, сервер возвращает пустое тело со статусом 304, и браузер берёт данные из кэша',
      'Статус 304 означает ошибку валидации заголовка ETag',
      'Браузер отменяет кэширование ресурса навсегда',
      '304 используется только для перенаправления на HTTPS',
    ],
    correctIndex: 0,
    explanation:
      'Сервер присылает ETag (хэш/версию ресурса). При повторном запросе браузер отправляет If-None-Match. Если версия совпала, сервер отвечает 304 без тела ответа, экономя трафик и время.',
    takeaway: 'ETag + If-None-Match + 304 позволяют проверять актуальность кэша без повторной передачи всего ответа.',
    source: 'bank',
  },
  {
    id: 'net-ws-vs-sse-05',
    topic: 'networking',
    kind: 'concept',
    difficulty: 'middle',
    prompt: 'Когда для обновлений в реальном времени (например, стриминг ответа AI или лента уведомлений) лучше выбрать SSE вместо WebSocket?',
    code: `const es = new EventSource('/api/stream');
es.onmessage = (e) => appendChunk(e.data);`,
    codeLang: 'js',
    options: [
      'Когда нужен однонаправленный поток «сервер → клиент» поверх обычного HTTP с авто-переподключением из коробки',
      'Когда нужно передавать бинарный голосовой поток в обе стороны с минимальной задержкой',
      'Только если сервер не поддерживает HTTP/1.1',
      'SSE позволяет отправлять сообщения от клиента к серверу по тому же соединению',
    ],
    correctIndex: 0,
    explanation:
      'Server-Sent Events (SSE) работают поверх стандартного HTTP, проще проходят корпоративные прокси и имеют встроенный reconnect. WebSocket оправдан, когда нужен двунаправленный обмен (чат, совместное редактирование, аудио-стриминг).',
    takeaway: 'Однонаправленный поток с сервера (уведомления, стриминг LLM) → SSE; двунаправленный real-time → WebSocket.',
    source: 'bank',
  },
  {
    id: 'net-samesite-cookie-06',
    topic: 'networking',
    kind: 'concept',
    difficulty: 'middle',
    prompt: 'От какой атаки в первую очередь защищает атрибут SameSite=Lax (или Strict) у сессионной cookie?',
    code: `Set-Cookie: session=abc; HttpOnly; Secure; SameSite=Lax`,
    codeLang: 'http',
    options: [
      'От CSRF (межсайтовой подделки запросов), ограничивая отправку куки при кросс-сайтовых запросах',
      'От чтения куки через document.cookie при XSS-атаке',
      'От перехвата трафика по незашифрованному HTTP',
      'От SQL-инъекций на бэкенде',
    ],
    correctIndex: 0,
    explanation:
      'Защиту от чтения из JS даёт HttpOnly, от незашифрованного HTTP — Secure, а SameSite управляет тем, отправляется ли cookie при запросах со сторонних сайтов, блокируя большинство CSRF-атак.',
    takeaway: 'Триада безопасной auth-cookie: HttpOnly (от XSS-кражи) + Secure (только HTTPS) + SameSite=Lax/Strict (от CSRF).',
    source: 'bank',
  },
];
