import type { PracticeQuestion } from '@/types/daily-practice';

export const BROWSER_APIS_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'browser-event-bubbling-01',
    topic: 'browser_apis',
    kind: 'output',
    difficulty: 'junior',
    prompt: 'В каком порядке сработают обработчики при клике на кнопку внутри div?',
    code: `div.addEventListener('click', () => console.log('div-capture'), true);
div.addEventListener('click', () => console.log('div-bubble'));
btn.addEventListener('click', () => console.log('btn'));`,
    codeLang: 'js',
    options: [
      'div-capture, btn, div-bubble',
      'btn, div-bubble, div-capture',
      'div-bubble, btn, div-capture',
      'div-capture, div-bubble, btn',
    ],
    correctIndex: 0,
    explanation:
      'Событие проходит 3 фазы: погружение (capturing — сверху вниз, поэтому сначала div-capture с capture: true), цель (target — btn) и всплытие (bubbling — снизу вверх, поэтому последним div-bubble).',
    takeaway: 'Жизненный цикл DOM-события: Capturing (window → target) → Target → Bubbling (target → window).',
    source: 'bank',
  },
  {
    id: 'browser-abort-controller-02',
    topic: 'browser_apis',
    kind: 'concept',
    difficulty: 'junior_plus',
    prompt: 'Зачем передавать signal от AbortController в fetch внутри useEffect при поиске?',
    code: `const controller = new AbortController();
fetch('/api/search?q=' + query, { signal: controller.signal });
// в cleanup:
return () => controller.abort();`,
    codeLang: 'js',
    options: [
      'Чтобы отменить устаревший запрос при новом вводе и избежать race condition (когда старый ответ перезаписывает новый)',
      'Чтобы кэшировать ответы браузера в IndexedDB',
      'Чтобы ускорить парсинг JSON в два раза',
      'Без AbortController fetch не отправляет GET-параметры',
    ],
    correctIndex: 0,
    explanation:
      'При быстром вводе предыдущий запрос может прийти позже нового и перезаписать актуальные результаты. controller.abort() отменяет устаревший запрос и снимает нагрузку с сети.',
    takeaway: 'AbortController — стандартный способ отменять fetch-запросы и снимать слушатели событий при размонтировании.',
    source: 'bank',
  },
  {
    id: 'browser-storage-03',
    topic: 'browser_apis',
    kind: 'concept',
    difficulty: 'junior',
    prompt: 'В чём ключевое отличие localStorage от sessionStorage?',
    code: `localStorage.setItem('theme', 'dark');
sessionStorage.setItem('draft', 'hello');`,
    codeLang: 'js',
    options: [
      'localStorage общий для всех вкладок origin и переживает перезапуск браузера; sessionStorage живёт только в рамках одной вкладки',
      'sessionStorage автоматически отправляется на сервер с каждым HTTP-запросом',
      'localStorage хранит данные в зашифрованном виде, недоступном из JS',
      'В sessionStorage можно хранить объекты без JSON.stringify',
    ],
    correctIndex: 0,
    explanation:
      'Оба хранилища синхронные, хранят пары string/string и привязаны к origin. Но localStorage сохраняется после закрытия браузера и разделяется между вкладками, а sessionStorage изолирован в одной вкладке и очищается при её закрытии.',
    takeaway: 'Ни localStorage, ни sessionStorage не защищены от XSS — не храните в них секреты, если доступны HttpOnly-куки.',
    source: 'bank',
  },
  {
    id: 'browser-intersection-observer-04',
    topic: 'browser_apis',
    kind: 'concept',
    difficulty: 'junior_plus',
    prompt: 'Почему для ленивой подгрузки изображений и infinite scroll предпочитают IntersectionObserver, а не событие scroll + getBoundingClientRect()?',
    code: `const observer = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting) loadMore();
});`,
    codeLang: 'js',
    options: [
      'IntersectionObserver работает асинхронно без постоянного вызова layout/reflow на каждый пиксель прокрутки',
      'Событие scroll не работает на мобильных устройствах',
      'IntersectionObserver автоматически сжимает картинки',
      'getBoundingClientRect() возвращает неверные координаты при скролле',
    ],
    correctIndex: 0,
    explanation:
      'Чтение getBoundingClientRect() в частом обработчике scroll провоцирует синхронный пересчёт геометрии (forced reflow) и подтормаживание скролла. IntersectionObserver уведомляет колбэк только при реальном пересечении области видимости.',
    takeaway: 'Для отслеживания видимости элементов в viewport всегда используйте IntersectionObserver вместо scroll-листенеров.',
    source: 'bank',
  },
  {
    id: 'browser-raf-vs-timeout-05',
    topic: 'browser_apis',
    kind: 'concept',
    difficulty: 'middle',
    prompt: 'Почему плавные JS-анимации делают через requestAnimationFrame, а не setInterval(..., 16)?',
    code: `function step() {
  updatePosition();
  requestAnimationFrame(step);
}`,
    codeLang: 'js',
    options: [
      'rAF синхронизируется с частотой обновления экрана (60/120 Гц) перед отрисовкой кадра и приостанавливается в фоновых вкладках',
      'requestAnimationFrame выполняется в отдельном потоке GPU',
      'setInterval не может работать быстрее 100 мс',
      'rAF гарантирует выполнение ровно каждые 16.00 мс независимо от нагрузки',
    ],
    correctIndex: 0,
    explanation:
      'requestAnimationFrame вызывается браузером ровно перед фазой paint в такт с монитором, избегая «рваных» кадров и лишних расчётов в неактивных вкладках.',
    takeaway: 'Используйте CSS-анимации (transform/opacity) где возможно, а для JS-анимаций — requestAnimationFrame.',
    source: 'bank',
  },
  {
    id: 'browser-event-delegation-06',
    topic: 'browser_apis',
    kind: 'concept',
    difficulty: 'junior',
    prompt: 'Как работает делегирование событий (event delegation) для списка из 500 элементов?',
    code: `list.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-id]');
  if (!btn) return;
  openItem(btn.dataset.id);
});`,
    codeLang: 'js',
    options: [
      'Вешается один обработчик на родителя, который ловит всплывшие клики и находит нужный элемент через target.closest()',
      'Браузер автоматически копирует обработчик на каждый <li>',
      'Событие перехватывается только если у кнопки есть атрибут href',
      'Делегирование работает только для событий focus и blur',
    ],
    correctIndex: 0,
    explanation:
      'Вместо 500 отдельных слушателей используется один на контейнере за счёт всплытия событий. Это экономит память и автоматически работает для динамически добавленных элементов. Метод closest() нужен на случай клика по иконке внутри кнопки.',
    takeaway: 'При делегировании всегда используйте event.target.closest(selector), а не прямое сравнение event.target.tagName.',
    source: 'bank',
  },
];
