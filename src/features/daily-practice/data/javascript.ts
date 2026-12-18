import type { PracticeQuestion } from '@/types/daily-practice';

export const JAVASCRIPT_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'js-event-loop-01',
    topic: 'javascript',
    kind: 'output',
    difficulty: 'junior',
    prompt: 'В каком порядке выведутся значения в консоль?',
    code: `console.log('1');

setTimeout(() => console.log('2'), 0);

Promise.resolve().then(() => console.log('3'));

console.log('4');`,
    codeLang: 'js',
    options: ['1, 4, 3, 2', '1, 2, 3, 4', '1, 4, 2, 3', '1, 3, 4, 2'],
    correctIndex: 0,
    explanation:
      'Сначала выполняется весь синхронный код (1 и 4). Затем движок полностью очищает очередь микрозадач (колбэк Promise.then → 3), и только потом берёт первую макрозадачу из очереди таймеров (setTimeout → 2).',
    takeaway: 'Микрозадачи (Promise.then, queueMicrotask) всегда выполняются раньше макрозадач (setTimeout).',
    source: 'bank',
  },
  {
    id: 'js-shallow-copy-02',
    topic: 'javascript',
    kind: 'output',
    difficulty: 'junior',
    prompt: 'Что выведет консоль после изменения вложенного свойства?',
    code: `const user = { name: 'Аня', skills: ['JS'] };
const copy = { ...user };

copy.name = 'Олег';
copy.skills.push('React');

console.log(user.name, user.skills.length);`,
    codeLang: 'js',
    options: ['"Аня", 2', '"Аня", 1', '"Олег", 2', '"Олег", 1'],
    correctIndex: 0,
    explanation:
      'Spread-оператор делает поверхностную (shallow) копию: примитивное поле name копируется по значению, поэтому user.name остаётся "Аня". Но массив skills копируется по ссылке — push в copy.skills мутирует и user.skills.',
    takeaway: 'Для глубокого копирования вложенных структур используйте structuredClone() или иммутабельное обновление на каждом уровне.',
    source: 'bank',
  },
  {
    id: 'js-closure-var-03',
    topic: 'javascript',
    kind: 'output',
    difficulty: 'junior',
    prompt: 'Что выведется в консоль через 10 мс?',
    code: `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 10);
}`,
    codeLang: 'js',
    options: ['3, 3, 3', '0, 1, 2', '2, 2, 2', 'undefined, undefined, undefined'],
    correctIndex: 0,
    explanation:
      'У var нет блочной области видимости — все три колбэка замыкаются на одну и ту же переменную i. К моменту срабатывания таймеров цикл уже завершён и i равно 3.',
    takeaway: 'Используйте let в заголовке цикла for: на каждой итерации создаётся отдельное лексическое окружение.',
    source: 'bank',
  },
  {
    id: 'js-this-method-04',
    topic: 'javascript',
    kind: 'output',
    difficulty: 'junior_plus',
    prompt: 'Что выведет вызов greet() в строгом режиме ("use strict")?',
    code: `const user = {
  name: 'Макс',
  sayHi() {
    return this.name;
  },
};

const greet = user.sayHi;
console.log(greet());`,
    codeLang: 'js',
    options: [
      'TypeError (cannot read properties of undefined)',
      '"Макс"',
      'undefined',
      '"" (пустая строка)',
    ],
    correctIndex: 0,
    explanation:
      'При копировании метода в переменную greet теряется контекст вызова. В strict mode this внутри обычной функции становится undefined, и обращение к this.name выбрасывает TypeError.',
    takeaway: 'Контекст this определяется в момент вызова функции; чтобы его зафиксировать, используйте .bind(user) или стрелочную обёртку.',
    source: 'bank',
  },
  {
    id: 'js-tdz-05',
    topic: 'javascript',
    kind: 'output',
    difficulty: 'junior_plus',
    prompt: 'Что произойдёт при выполнении этого кода?',
    code: `let x = 10;

function test() {
  console.log(x);
  let x = 20;
}

test();`,
    codeLang: 'js',
    options: [
      'ReferenceError (Temporal Dead Zone)',
      'Выведет 10',
      'Выведет undefined',
      'Выведет 20',
    ],
    correctIndex: 0,
    explanation:
      'Объявление let x внутри test «поднимается» в область видимости функции и перекрывает внешнюю x, но до строки инициализации находится во временной мёртвой зоне (TDZ). Обращение к ней раньше инициализации бросает ReferenceError.',
    takeaway: 'let и const тоже всплывают в блоке, но недоступны до строки объявления (TDZ).',
    source: 'bank',
  },
  {
    id: 'js-promise-all-06',
    topic: 'javascript',
    kind: 'concept',
    difficulty: 'junior_plus',
    prompt: 'Чем Promise.allSettled() отличается от Promise.all() при ошибке одного из промисов?',
    code: `const results = await Promise.allSettled([
  Promise.resolve('ok'),
  Promise.reject(new Error('fail')),
]);`,
    codeLang: 'js',
    options: [
      'allSettled ждёт все промисы и возвращает статусы fulfilled/rejected для каждого',
      'allSettled отменяет оставшиеся fetch-запросы при первой ошибке',
      'allSettled возвращает только успешно выполненные результаты',
      'allSettled повторяет упавшие промисы ещё один раз',
    ],
    correctIndex: 0,
    explanation:
      'Promise.all отклоняется сразу при первом reject (fail-fast). Promise.allSettled никогда не отклоняется сам: он дожидается завершения всех промисов и возвращает массив объектов { status: "fulfilled", value } или { status: "rejected", reason }.',
    takeaway: 'Используйте Promise.allSettled, когда частичный сбой (например, один из виджетов) не должен ломать загрузку остальных.',
    source: 'bank',
  },
  {
    id: 'js-array-sort-07',
    topic: 'javascript',
    kind: 'bug',
    difficulty: 'junior',
    prompt: 'В чём скрытый баг этой функции сортировки цен?',
    code: `function getSortedPrices(prices) {
  return prices.sort();
}

const list = [100, 20, 5];
console.log(getSortedPrices(list));`,
    codeLang: 'js',
    options: [
      'sort() без компаратора сортирует как строки ([100, 20, 5]) и мутирует исходный массив',
      'sort() работает только с массивами строк и выбросит TypeError',
      'sort() возвращает undefined вместо массива',
      'sort() удаляет дубликаты чисел',
    ],
    correctIndex: 0,
    explanation:
      'Без функции сравнения Array.prototype.sort преобразует элементы в строки ("100" < "20" < "5") и мутирует исходный массив на месте. Для чисел нужен компаратор (a, b) => a - b и копия или toSorted().',
    takeaway: 'Для безопасной сортировки чисел используйте prices.toSorted((a, b) => a - b) или [...prices].sort((a, b) => a - b).',
    source: 'bank',
  },
  {
    id: 'js-async-microtask-08',
    topic: 'javascript',
    kind: 'output',
    difficulty: 'middle',
    prompt: 'Что выведет консоль?',
    code: `async function run() {
  console.log('A');
  await Promise.resolve();
  console.log('B');
}

console.log('C');
run();
console.log('D');`,
    codeLang: 'js',
    options: ['C, A, D, B', 'C, A, B, D', 'A, C, D, B', 'C, D, A, B'],
    correctIndex: 0,
    explanation:
      'Тело async-функции до первого await выполняется синхронно (поэтому C, затем A). На await выполнение run приостанавливается, а продолжение ("B") попадает в очередь микрозадач. Сначала завершится синхронный код ("D"), потом микрозадача ("B").',
    takeaway: 'Код внутри async-функции до первого await синхронен; всё после await выполняется в микрозадаче.',
    source: 'bank',
  },
  {
    id: 'js-weakmap-09',
    topic: 'javascript',
    kind: 'concept',
    difficulty: 'middle',
    prompt: 'Зачем использовать WeakMap вместо обычного Map для кэширования метаданных DOM-узлов?',
    code: `const meta = new WeakMap();
meta.set(domElement, { clicks: 1 });`,
    codeLang: 'js',
    options: [
      'Ключи-объекты не удерживаются от сборки мусора, что предотвращает утечки памяти',
      'WeakMap работает быстрее при переборе через for..of',
      'WeakMap позволяет хранить примитивные строки как ключи',
      'WeakMap автоматически сериализуется в JSON',
    ],
    correctIndex: 0,
    explanation:
      'WeakMap держит слабые ссылки на ключи-объекты: когда DOM-элемент удаляется и на него больше нет ссылок в коде, сборщик мусора освободит и запись в WeakMap. В обычном Map объект остался бы в памяти навсегда.',
    takeaway: 'WeakMap идеально подходит для привязки приватных данных или кэша к объектам без риска утечек памяти.',
    source: 'bank',
  },
  {
    id: 'js-nullish-coalescing-10',
    topic: 'javascript',
    kind: 'output',
    difficulty: 'junior',
    prompt: 'Что выведет этот код?',
    code: `const count = 0;
const a = count || 10;
const b = count ?? 10;

console.log(a, b);`,
    codeLang: 'js',
    options: ['10, 0', '0, 0', '10, 10', '0, 10'],
    correctIndex: 0,
    explanation:
      'Оператор || подставляет значение по умолчанию для любого falsy-значения (0, "", false, NaN, null, undefined). Оператор ?? реагирует только на null и undefined, сохраняя 0.',
    takeaway: 'Используйте ?? вместо || для значений по умолчанию, когда 0, "" или false — валидные данные.',
    source: 'bank',
  },
];
