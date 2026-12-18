import type { PracticeQuestion } from '@/types/daily-practice';

export const HTML_CSS_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'css-specificity-01',
    topic: 'html_css',
    kind: 'output',
    difficulty: 'junior',
    prompt: 'Какого цвета будет текст внутри <p id="lead" class="note">?',
    code: `#lead { color: blue; }
.card .note.note { color: green; }
p.note { color: red; }`,
    codeLang: 'css',
    options: ['blue', 'green', 'red', 'Чёрный (правила отменят друг друга)'],
    correctIndex: 0,
    explanation:
      'Специфичность считается по кортежам (ID, классы/атрибуты, теги). У #lead специфичность (1, 0, 0), что всегда перебивает любое количество классов вроде (0, 3, 0).',
    takeaway: 'Один ID-селектор (1, 0, 0) весит больше, чем любое количество классов (0, N, 0).',
    source: 'bank',
  },
  {
    id: 'css-flex-min-width-02',
    topic: 'html_css',
    kind: 'bug',
    difficulty: 'junior_plus',
    prompt: 'Почему text-overflow: ellipsis не обрезает длинную строку внутри flex-элемента, и блок вылезает за пределы контейнера?',
    code: `.row { display: flex; }
.title {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}`,
    codeLang: 'css',
    options: [
      'У flex-элементов по умолчанию min-width: auto — нужно явно задать min-width: 0',
      'white-space: nowrap не работает внутри display: flex',
      'Нужно заменить flex: 1 на flex: 0',
      'text-overflow работает только с display: grid',
    ],
    correctIndex: 0,
    explanation:
      'По спецификации Flexbox у прямых потомков min-width равен auto (не меньше минимального контента), поэтому длинный nowrap-текст распирает блок. Добавление min-width: 0 разрешает сжиматься и включает ellipsis.',
    takeaway: 'Если truncate/ellipsis не срабатывает внутри flex- или grid-контейнера — добавьте min-width: 0 (в Tailwind: min-w-0).',
    source: 'bank',
  },
  {
    id: 'css-stacking-context-03',
    topic: 'html_css',
    kind: 'bug',
    difficulty: 'middle',
    prompt: 'Почему .tooltip с z-index: 9999 всё равно оказывается ПОД соседним блоком .sidebar с z-index: 2?',
    code: `.header { position: relative; z-index: 1; }
.tooltip { position: absolute; z-index: 9999; }
.sidebar { position: relative; z-index: 2; }`,
    codeLang: 'css',
    options: [
      '.header создал изолированный контекст наложения (stacking context) с z-index: 1, и дети не могут «выпрыгнуть» выше него',
      'Браузер ограничивает максимальный z-index значением 999',
      'position: absolute не поддерживает z-index',
      'Нужно добавить display: block на .tooltip',
    ],
    correctIndex: 0,
    explanation:
      'z-index работает только в пределах своего stacking context. Поскольку .header имеет z-index: 1, а .sidebar — z-index: 2, всё поддерево .header (включая .tooltip с 9999) остаётся ниже .sidebar. Решение — вынести тултип через Portal в корень body.',
    takeaway: 'z-index сравнивается только между соседями одного stacking context (его также создают transform, opacity < 1, filter, isolation: isolate).',
    source: 'bank',
  },
  {
    id: 'html-button-vs-div-04',
    topic: 'html_css',
    kind: 'concept',
    difficulty: 'junior',
    prompt: 'Чем нативный <button type="button"> принципиально лучше <div onClick={...}> для интерактивных действий?',
    code: `<button type="button" onClick={onSave}>Сохранить</button>`,
    codeLang: 'html',
    options: [
      'Автоматически доступен с клавиатуры (Tab, Enter, Space), имеет роль button для скринридеров и атрибут disabled',
      'Работает быстрее при обработке кликов мышью',
      'Только на <button> можно вешать CSS hover',
      'Разницы нет, если добавить cursor: pointer',
    ],
    correctIndex: 0,
    explanation:
      'Нативный <button> из коробки попадает в порядок фокуса (Tab), активируется по Enter и Space, корректно озвучивается ассистивными технологиями и поддерживает disabled. На <div> всё это пришлось бы эмулировать вручную.',
    takeaway: 'Используйте <button> для действий и <a href> для навигации; внутри <form> явно указывайте type="button", если кнопка не отправляет форму.',
    source: 'bank',
  },
  {
    id: 'css-sticky-overflow-05',
    topic: 'html_css',
    kind: 'bug',
    difficulty: 'junior_plus',
    prompt: 'Почему position: sticky на шапке таблицы не «прилипает» при прокрутке страницы?',
    code: `.wrapper { overflow: hidden; }
.sticky-head { position: sticky; top: 0; }`,
    codeLang: 'css',
    options: [
      'overflow: hidden у родителя .wrapper ломает sticky — нужно заменить на overflow: clip или убрать',
      'position: sticky работает только с bottom: 0',
      'Для sticky обязательно задавать width: 100vw',
      'sticky не поддерживается внутри элементов с классами',
    ],
    correctIndex: 0,
    explanation:
      'Любой предок с overflow: hidden / auto / scroll становится scroll-контейнером для sticky-элемента. Если этот предок сам не скроллится, sticky «прилипать» не к чему. overflow: clip обрезает переполнение, не создавая scroll-контейнер.',
    takeaway: 'Если position: sticky не работает — проверьте предков на overflow: hidden и замените на overflow: clip.',
    source: 'bank',
  },
  {
    id: 'css-box-sizing-06',
    topic: 'html_css',
    kind: 'output',
    difficulty: 'junior',
    prompt: 'Какой итоговой ширины (в пикселях) будет блок .box?',
    code: `.box {
  box-sizing: border-box;
  width: 200px;
  padding: 20px;
  border: 5px solid #000;
}`,
    codeLang: 'css',
    options: ['200px', '250px', '240px', '210px'],
    correctIndex: 0,
    explanation:
      'При box-sizing: border-box свойства padding и border входят внутрь указанной width (200px), а область контента сжимается до 150px. В режиме по умолчанию (content-box) ширина стала бы 200 + 40 + 10 = 250px.',
    takeaway: 'Глобальное правило *, *::before, *::after { box-sizing: border-box } делает расчёт размеров предсказуемым.',
    source: 'bank',
  },
];
