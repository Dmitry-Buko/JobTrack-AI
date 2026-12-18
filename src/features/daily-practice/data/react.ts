import type { PracticeQuestion } from '@/types/daily-practice';

export const REACT_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'react-batching-01',
    topic: 'react',
    kind: 'output',
    difficulty: 'junior',
    prompt: 'Какое значение count отобразится после одного клика по кнопке?',
    code: `function Counter() {
  const [count, setCount] = useState(0);

  const handleClick = () => {
    setCount(count + 1);
    setCount(count + 1);
    setCount(count + 1);
  };

  return <button onClick={handleClick}>{count}</button>;
}`,
    codeLang: 'tsx',
    options: ['1', '3', '0', 'Будет 3 ре-рендера и в итоге 3'],
    correctIndex: 0,
    explanation:
      'Внутри одного рендера count — это константный снимок (0). Все три вызова передают 0 + 1 = 1 и объединяются в один ре-рендер (batching). Чтобы прибавить 3, нужно использовать функциональное обновление: setCount((c) => c + 1).',
    takeaway: 'Если новое состояние зависит от предыдущего — всегда передавайте updater-функцию setState((prev) => ...).',
    source: 'bank',
  },
  {
    id: 'react-stale-closure-02',
    topic: 'react',
    kind: 'bug',
    difficulty: 'junior_plus',
    prompt: 'Почему таймер в этом компоненте всегда логирует 0, даже если count растёт?',
    code: `function Timer({ count }: { count: number }) {
  useEffect(() => {
    const id = setInterval(() => {
      console.log(count);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return <span>{count}</span>;
}`,
    codeLang: 'tsx',
    options: [
      'Пустой массив зависимостей [] заморозил в замыкании начальное значение count (stale closure)',
      'setInterval нельзя использовать внутри useEffect',
      'React не обновляет пропсы внутри дочерних компонентов',
      'Нужно обернуть console.log в useCallback',
    ],
    correctIndex: 0,
    explanation:
      'Эффект с [] запускается один раз при монтировании, поэтому колбэк интервала навсегда замкнулся на count из первого рендера. Решение — добавить count в зависимости или читать актуальное значение через ref.',
    takeaway: 'Никогда не «обманывайте» массив зависимостей useEffect — пропущенная зависимость почти всегда ведёт к stale closure.',
    source: 'bank',
  },
  {
    id: 'react-key-index-03',
    topic: 'react',
    kind: 'bug',
    difficulty: 'junior',
    prompt: 'К какой проблеме приведёт key={index} в списке с редактируемыми полями при удалении первого элемента?',
    code: `{items.map((item, index) => (
  <li key={index}>
    <span>{item.title}</span>
    <input defaultValue="" />
  </li>
))}`,
    codeLang: 'tsx',
    options: [
      'React переиспользует DOM-инпуты по индексу, и введённый текст «съедет» на соседние элементы',
      'React выбросит исключение и упадёт с белым экраном',
      'Список перестанет обновляться при удалении',
      'Никаких проблем не будет, key влияет только на предупреждение в консоли',
    ],
    correctIndex: 0,
    explanation:
      'key связывает внутреннее состояние компонента (и DOM-элемента вроде неуправляемого input) с конкретной записью. Когда индексы сдвигаются, элемент с новым контентом получает старый key и наследует чужое состояние.',
    takeaway: 'Используйте стабильный уникальный id элемента в key; индекс допустим только для статичных непереставляемых списков.',
    source: 'bank',
  },
  {
    id: 'react-effect-cleanup-04',
    topic: 'react',
    kind: 'output',
    difficulty: 'junior_plus',
    prompt: 'Что выведется в консоль при смене пропса id с 1 на 2 (без StrictMode)?',
    code: `useEffect(() => {
  console.log('sub', id);
  return () => console.log('unsub', id);
}, [id]);`,
    codeLang: 'tsx',
    options: [
      'Сначала "unsub 1", затем "sub 2"',
      'Сначала "sub 2", затем "unsub 1"',
      'Только "sub 2" — cleanup вызывается лишь при размонтировании',
      'Сначала "unsub 2", затем "sub 2"',
    ],
    correctIndex: 0,
    explanation:
      'Перед каждым повторным запуском эффекта React сначала вызывает cleanup от предыдущего рендера (со старым значением id = 1), и только потом запускает новый эффект с id = 2.',
    takeaway: 'Cleanup в useEffect запускается не только при unmount, но и перед каждым повторным выполнением эффекта.',
    source: 'bank',
  },
  {
    id: 'react-useref-vs-state-05',
    topic: 'react',
    kind: 'output',
    difficulty: 'junior',
    prompt: 'Что увидит пользователь на экране после трёх кликов по кнопке?',
    code: `function Clicks() {
  const countRef = useRef(0);

  return (
    <button onClick={() => { countRef.current += 1; }}>
      Кликов: {countRef.current}
    </button>
  );
}`,
    codeLang: 'tsx',
    options: ['Кликов: 0', 'Кликов: 3', 'Кликов: 1', 'Ошибку: нельзя мутировать ref'],
    correctIndex: 0,
    explanation:
      'Изменение ref.current не запускает ре-рендер компонента. Значение в памяти станет 3, но JSX не перерисуется, поэтому на экране останется 0.',
    takeaway: 'useState — для данных, влияющих на UI; useRef — для мутабельных значений между рендерами (таймеры, DOM-узлы) без ре-рендера.',
    source: 'bank',
  },
  {
    id: 'react-memo-callback-06',
    topic: 'react',
    kind: 'bug',
    difficulty: 'middle',
    prompt: 'Почему React.memo на Child всё равно не спасает от ре-рендера при каждом обновлении Parent?',
    code: `const Child = React.memo(({ onSave }: { onSave: () => void }) => {
  return <button onClick={onSave}>Save</button>;
});

function Parent() {
  const [text, setText] = useState('');
  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <Child onSave={() => console.log('saved')} />
    </>
  );
}`,
    codeLang: 'tsx',
    options: [
      'Стрелочная функция onSave создаётся заново на каждом рендере Parent, поэтому ссылка в пропсах всегда новая',
      'React.memo не работает с функциональными компонентами',
      'input внутри фрагмента всегда заставляет перерисовывать всех соседей',
      'onSave не возвращает значение',
    ],
    correctIndex: 0,
    explanation:
      'React.memo сравнивает пропсы поверхностно (Object.is). Новая инлайн-функция () => ... не равна предыдущей по ссылке, поэтому мемоизация сбрасывается. Нужен useCallback (или вынос функции наружу).',
    takeaway: 'React.memo эффективен только тогда, когда передаваемые объектные и функциональные пропсы сохраняют стабильную ссылку.',
    source: 'bank',
  },
  {
    id: 'react-derived-state-07',
    topic: 'react',
    kind: 'concept',
    difficulty: 'junior_plus',
    prompt: 'Как лучше вычислять отфильтрованный список items по строке query?',
    code: `// Вариант A: useEffect + setFilteredItems
// Вариант B: const filtered = useMemo(() => items.filter(...), [items, query])`,
    codeLang: 'tsx',
    options: [
      'Вариант B (или прямое вычисление в рендере): без лишнего состояния и второго ре-рендера',
      'Вариант A, потому что фильтрация — это сайд-эффект',
      'Оба варианта делают одинаковое количество рендеров',
      'Вариант B запрещён в React 19',
    ],
    correctIndex: 0,
    explanation:
      'Хранить производные данные в отдельном useState и синхронизировать их через useEffect — антипаттерн: компонент сначала рендерится со старыми данными, потом запускает эффект и рендерится повторно. Вычисляйте в теле рендера (или с useMemo для тяжёлых списков).',
    takeaway: 'Если значение можно вычислить из props и state прямо во время рендера — не кладите его в отдельный useState + useEffect.',
    source: 'bank',
  },
  {
    id: 'react-strict-mode-08',
    topic: 'react',
    kind: 'concept',
    difficulty: 'junior_plus',
    prompt: 'Зачем React StrictMode в режиме разработки (dev) дважды запускает useEffect при монтировании?',
    code: `<StrictMode>
  <App />
</StrictMode>`,
    codeLang: 'tsx',
    options: [
      'Чтобы сразу выявить эффекты без корректной функции очистки (cleanup), например забытые подписки',
      'Чтобы прогреть кэш браузера',
      'Это баг Vite HMR, который проявляется и в production',
      'Чтобы проверить производительность анимаций',
    ],
    correctIndex: 0,
    explanation:
      'В dev-режиме StrictMode выполняет цикл mount → unmount → mount. Если эффект создаёт WebSocket, таймер или подписку и не отменяет её в cleanup, проблема сразу станет заметна. В production-сборке двойного запуска нет.',
    takeaway: 'Если в dev-режиме эффект ломается от двойного вызова — почините его cleanup или используйте AbortController.',
    source: 'bank',
  },
  {
    id: 'react-context-rerender-09',
    topic: 'react',
    kind: 'bug',
    difficulty: 'middle',
    prompt: 'Почему все потребители ThemeContext перерисовываются при любом ре-рендере App, даже если theme не менялась?',
    code: `function App() {
  const [theme, setTheme] = useState('light');
  const [count, setCount] = useState(0);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <Toolbar />
    </ThemeContext.Provider>
  );
}`,
    codeLang: 'tsx',
    options: [
      'Объект value={{ theme, setTheme }} пересоздаётся на каждом рендере App с новой ссылкой',
      'useState нельзя передавать в Context',
      'Context всегда перерисовывает всё приложение раз в секунду',
      'Toolbar не обёрнут в Suspense',
    ],
    correctIndex: 0,
    explanation:
      'Context сравнивает новое и старое value через Object.is. Так как литерал объекта создаётся заново при смене count, все компоненты с useContext(ThemeContext) считают значение изменившимся. Решение — обернуть value в useMemo.',
    takeaway: 'Всегда мемоизируйте объектное значение Context.Provider через useMemo (или разделяйте контексты состояния и dispatch).',
    source: 'bank',
  },
  {
    id: 'react-key-reset-10',
    topic: 'react',
    kind: 'concept',
    difficulty: 'middle',
    prompt: 'Как проще и чище всего сбросить локальное состояние формы EditProfile при переключении userId?',
    code: `<EditProfile key={userId} userId={userId} />`,
    codeLang: 'tsx',
    options: [
      'Передать key={userId}: при смене ключа React пересоздаст компонент с чистым состоянием',
      'Вызвать forceUpdate() из родителя',
      'Вручную обнулять каждое поле в useEffect',
      'Хранить все поля формы в window',
    ],
    correctIndex: 0,
    explanation:
      'Смена key сигнализирует React, что это другой экземпляр компонента: старое поддерево размонтируется, а новое инициализируется с начальным состоянием. Это избавляет от хрупких useEffect-сбросов и рассинхронизации полей.',
    takeaway: 'key можно использовать не только в списках, но и как декларативный способ сброса состояния компонента.',
    source: 'bank',
  },
];
