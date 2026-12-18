import type { PracticeQuestion } from '@/types/daily-practice';

export const TYPESCRIPT_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'ts-unknown-vs-any-01',
    topic: 'typescript',
    kind: 'bug',
    difficulty: 'junior',
    prompt: 'Почему TypeScript выдаст ошибку компиляции в последней строке?',
    code: `function parse(raw: unknown) {
  return raw.toUpperCase();
}`,
    codeLang: 'ts',
    options: [
      'Тип unknown запрещает обращаться к методам без предварительного сужения типа (typeof raw === "string")',
      'В TypeScript у строк нет метода toUpperCase',
      'unknown можно использовать только как возвращаемый тип функции',
      'Нужно явно указать возвращаемый тип : string',
    ],
    correctIndex: 0,
    explanation:
      'В отличие от any, который отключает проверку типов, unknown — безопасный «верхний» тип: присвоить ему можно что угодно, но использовать значение нельзя, пока тип не сужен (type guard / narrowing).',
    takeaway: 'Для внешних данных (JSON, catch(err)) всегда предпочитайте unknown вместо any и сужайте тип проверкой или Zod.',
    source: 'bank',
  },
  {
    id: 'ts-discriminated-union-02',
    topic: 'typescript',
    kind: 'concept',
    difficulty: 'junior_plus',
    prompt: 'Как TypeScript понимает, что внутри ветки "error" существует поле message?',
    code: `type State =
  | { status: 'loading' }
  | { status: 'success'; data: string[] }
  | { status: 'error'; message: string };

function render(state: State) {
  if (state.status === 'error') {
    return state.message;
  }
}`,
    codeLang: 'ts',
    options: [
      'По общему литеральному полю-дискриминанту status (discriminated union narrowing)',
      'TypeScript автоматически добавляет message во все ветки union',
      'Только благодаря строгому сравнению === вместо ==',
      'Через проверку в рантайме, которую генерирует компилятор',
    ],
    correctIndex: 0,
    explanation:
      'Поле status с уникальными строковыми литералами в каждом варианте объединения работает как дискриминант. Проверка state.status === "error" сужает тип State до единственного подходящего члена union.',
    takeaway: 'Discriminated unions — лучший способ моделировать состояния загрузки, ответа API и Redux-экшенов.',
    source: 'bank',
  },
  {
    id: 'ts-keyof-generic-03',
    topic: 'typescript',
    kind: 'concept',
    difficulty: 'junior_plus',
    prompt: 'Что гарантирует сигнатура этой дженерик-функции?',
    code: `function pickValue<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}`,
    codeLang: 'ts',
    options: [
      'key может быть только существующим ключом obj, а возвращаемый тип точно равен типу этого свойства',
      'obj обязан быть плоским объектом со строковыми значениями',
      'Функция создаёт глубокую копию свойства obj[key]',
      'key автоматически приводится к строке в рантайме',
    ],
    correctIndex: 0,
    explanation:
      'Ограничение K extends keyof T запрещает передать несуществующий ключ на этапе компиляции, а indexed access type T[K] выводит точный тип значения именно для переданного ключа.',
    takeaway: 'Связка <T, K extends keyof T>(obj: T, key: K): T[K] — базовый паттерн типобезопасной работы с полями объекта.',
    source: 'bank',
  },
  {
    id: 'ts-as-const-04',
    topic: 'typescript',
    kind: 'output',
    difficulty: 'junior_plus',
    prompt: 'Какой тип выведет TypeScript для переменной status без "as const" и с "as const"?',
    code: `const a = { status: 'open' };
const b = { status: 'open' } as const;`,
    codeLang: 'ts',
    options: [
      'a.status — string; b.status — readonly "open"',
      'Оба имеют тип "open"',
      'a.status — "open"; b.status — readonly string',
      'as const замораживает объект через Object.freeze в рантайме',
    ],
    correctIndex: 0,
    explanation:
      'Обычный объект допускает мутацию полей, поэтому TS расширяет тип до string. Конструкция as const делает все поля readonly и сохраняет узкие литеральные типы ("open") на уровне компиляции (в рантайме ничего не замораживается).',
    takeaway: 'as const не вызывает Object.freeze в JS, но идеально подходит для константных словарей и кортежей.',
    source: 'bank',
  },
  {
    id: 'ts-utility-types-05',
    topic: 'typescript',
    kind: 'concept',
    difficulty: 'junior',
    prompt: 'Чем отличается Omit<User, "id"> от Partial<User>?',
    code: `interface User {
  id: string;
  name: string;
  email: string;
}`,
    codeLang: 'ts',
    options: [
      'Omit удаляет поле id (name и email остаются обязательными), а Partial делает все поля опциональными',
      'Omit делает поле id опциональным, а Partial удаляет его',
      'Они эквивалентны, если id — единственное обязательное поле',
      'Omit работает только с type, но не с interface',
    ],
    correctIndex: 0,
    explanation:
      'Omit<User, "id"> создаёт тип { name: string; email: string } — удобно для формы создания записи, когда id генерирует сервер. Partial<User> делает каждое поле необязательным — удобно для PATCH-обновлений.',
    takeaway: 'Используйте Omit для DTO создания сущности и Partial для частичного обновления.',
    source: 'bank',
  },
  {
    id: 'ts-never-exhaustive-06',
    topic: 'typescript',
    kind: 'concept',
    difficulty: 'middle',
    prompt: 'Зачем в ветке default пишут проверку через тип never?',
    code: `type Role = 'admin' | 'user';

function getLabel(role: Role): string {
  switch (role) {
    case 'admin': return 'Админ';
    case 'user': return 'Пользователь';
    default: {
      const _exhaustive: never = role;
      return _exhaustive;
    }
  }
}`,
    codeLang: 'ts',
    options: [
      'Чтобы компилятор сразу выдал ошибку, если в Role добавят новый вариант и забудут обработать его в switch',
      'Чтобы функция могла возвращать undefined без ошибки',
      'Чтобы ускорить выполнение switch в V8',
      'Чтобы запретить передачу null в рантайме',
    ],
    correctIndex: 0,
    explanation:
      'Когда все ветки union обработаны, в default переменная role сужается до never. Если позже добавить в Role значение "guest" и не добавить case, присваивание role в never сломает компиляцию (exhaustive check).',
    takeaway: 'Exhaustive check через never страхует switch/if-цепочки при расширении enum и union-типов.',
    source: 'bank',
  },
  {
    id: 'ts-structural-typing-07',
    topic: 'typescript',
    kind: 'concept',
    difficulty: 'junior_plus',
    prompt: 'Почему передача переменной extra в printPoint не вызывает ошибку, хотя у неё есть лишнее поле z?',
    code: `interface Point { x: number; y: number }
function printPoint(p: Point) { console.log(p.x, p.y); }

const extra = { x: 1, y: 2, z: 3 };
printPoint(extra);`,
    codeLang: 'ts',
    options: [
      'TypeScript использует структурную типизацию: extra содержит все требуемые поля Point',
      'Потому что interface в TS не проверяет лишние поля никогда',
      'Компилятор автоматически удаляет лишнее поле z',
      'Это баг, который исправляется только включением strict: true',
    ],
    correctIndex: 0,
    explanation:
      'В TS совместимость типов определяется их структурой (shape), а не именем. Проверка избыточных свойств (excess property check) срабатывает только при передаче свежего объектного литерала напрямую: printPoint({ x: 1, y: 2, z: 3 }) уже выдаст ошибку.',
    takeaway: 'TS — структурно типизированный язык: объект совместим с типом, если у него есть все нужные свойства.',
    source: 'bank',
  },
  {
    id: 'ts-satisfies-08',
    topic: 'typescript',
    kind: 'concept',
    difficulty: 'middle',
    prompt: 'Какое преимущество даёт оператор satisfies по сравнению с аннотацией ": Record<string, string | number[]>"?',
    code: `const palette = {
  red: [255, 0, 0],
  green: '#00ff00',
} satisfies Record<string, string | number[]>;

palette.green.toUpperCase();`,
    codeLang: 'ts',
    options: [
      'Проверяет соответствие контракту, но сохраняет точный выведенный тип каждого поля (palette.green остаётся string)',
      'Преобразует значения в нужный тип в рантайме',
      'Делает объект глубоко иммутабельным как as const',
      'Отключает проверку лишних ключей',
    ],
    correctIndex: 0,
    explanation:
      'Явная аннотация : Record<string, string | number[]> «размыла» бы тип palette.green до string | number[], и вызов toUpperCase() сломался бы. Оператор satisfies валидирует структуру, не теряя конкретных типов свойств.',
    takeaway: 'satisfies валидирует объект по схеме, сохраняя автодополнение и узкие типы его полей.',
    source: 'bank',
  },
];
