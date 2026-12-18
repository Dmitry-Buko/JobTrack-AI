import type { PracticeQuestion } from '@/types/daily-practice';

export const REDUX_TOOLKIT_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'rtk-immer-return-01',
    topic: 'redux_toolkit',
    kind: 'bug',
    difficulty: 'junior_plus',
    prompt: 'Что произойдёт при вызове этого редьюсера в createSlice?',
    code: `reducers: {
  addTodo(state, action: PayloadAction<string>) {
    state.items.push(action.payload);
    return { ...state, updated: true };
  },
}`,
    codeLang: 'ts',
    options: [
      'Immer выбросит ошибку: нельзя одновременно мутировать draft-state и возвращать новый объект',
      'Оба изменения спокойно применятся',
      'Поле updated проигнорируется',
      'TypeScript не скомпилирует push на массиве',
    ],
    correctIndex: 0,
    explanation:
      'Redux Toolkit использует Immer под капотом. Редьюсер должен либо мутировать переданный draft state (и ничего не возвращать), либо вернуть полностью новое значение — смешивать оба подхода нельзя.',
    takeaway: 'В редьюсерах RTK: либо мутируйте draft-state, либо возвращайте новый state — но никогда оба сразу.',
    source: 'bank',
  },
  {
    id: 'rtk-query-tags-02',
    topic: 'redux_toolkit',
    kind: 'concept',
    difficulty: 'junior_plus',
    prompt: 'Зачем в RTK Query указывают providesTags у query и invalidatesTags у mutation?',
    code: `getJobs: builder.query({
  query: () => '/jobs',
  providesTags: ['Jobs'],
}),
createJob: builder.mutation({
  query: (body) => ({ url: '/jobs', method: 'POST', body }),
  invalidatesTags: ['Jobs'],
}),`,
    codeLang: 'ts',
    options: [
      'После успешной мутации кэш с тегом Jobs автоматически устаревает и активный запрос перезапрашивает свежие данные',
      'Теги нужны только для отображения в Redux DevTools',
      'Они шифруют HTTP-запрос перед отправкой',
      'Без тегов мутации в RTK Query вообще не отправляются',
    ],
    correctIndex: 0,
    explanation:
      'Система тегов в RTK Query реализует декларативную инвалидацию кэша: когда createJob завершается успешно, все активные подписки с тегом "Jobs" автоматически рефетчатся.',
    takeaway: 'providesTags + invalidatesTags избавляют от ручного обновления списков после POST/PATCH/DELETE.',
    source: 'bank',
  },
  {
    id: 'rtk-create-selector-03',
    topic: 'redux_toolkit',
    kind: 'concept',
    difficulty: 'middle',
    prompt: 'Какую проблему решает мемоизированный селектор createSelector?',
    code: `const selectActiveJobs = createSelector(
  [(state: RootState) => state.jobs.items],
  (items) => items.filter((job) => job.active),
);`,
    codeLang: 'ts',
    options: [
      'Не пересчитывает .filter() и возвращает ту же ссылку на массив, если state.jobs.items не менялся',
      'Кэширует ответ сервера в localStorage',
      'Выполняет фильтрацию в отдельном Web Worker',
      'Автоматически отменяет лишние сетевые запросы',
    ],
    correctIndex: 0,
    explanation:
      'Обычный useSelector с .filter() возвращает новый массив на каждый экшен в store, провоцируя лишние ре-рендеры (и предупреждения в RTK). createSelector кэширует результат по ссылкам входных селекторов.',
    takeaway: 'Если селектор возвращает производный массив или объект — оборачивайте его в createSelector.',
    source: 'bank',
  },
  {
    id: 'rtk-extra-reducers-04',
    topic: 'redux_toolkit',
    kind: 'concept',
    difficulty: 'junior',
    prompt: 'Когда в createSlice используют extraReducers вместо обычного reducers?',
    code: `extraReducers: (builder) => {
  builder.addCase(fetchUser.fulfilled, (state, action) => {
    state.profile = action.payload;
  });
}`,
    codeLang: 'ts',
    options: [
      'Чтобы реагировать на внешние экшены (createAsyncThunk или экшены других слайсов), не создавая новый action creator',
      'Только для синхронных экшенов внутри того же слайса',
      'Чтобы запускать асинхронные fetch-запросы прямо внутри редьюсера',
      'extraReducers устарел и заменён на middleware',
    ],
    correctIndex: 0,
    explanation:
      'Поле reducers генерирует новые action creators для самого слайса. Поле extraReducers позволяет подписаться на уже существующие экшены (например, pending/fulfilled/rejected от createAsyncThunk или logout из authSlice).',
    takeaway: 'reducers — свои экшены слайса; extraReducers — реакция на чужие и асинхронные экшены.',
    source: 'bank',
  },
  {
    id: 'rtk-async-thunk-reject-05',
    topic: 'redux_toolkit',
    kind: 'bug',
    difficulty: 'middle',
    prompt: 'Почему при ответе 404 этот createAsyncThunk всё равно переходит в fulfilled, а не в rejected?',
    code: `export const loadJob = createAsyncThunk('jobs/load', async (id: string) => {
  const res = await fetch('/api/jobs/' + id);
  return res.json();
});`,
    codeLang: 'ts',
    options: [
      'fetch не отклоняет промис при HTTP 404 — нужно проверять !res.ok и возвращать rejectWithValue()',
      'createAsyncThunk никогда не переходит в rejected',
      'Нужно передавать try/catch вторым аргументом',
      'res.json() всегда выбрасывает ошибку на 404',
    ],
    correctIndex: 0,
    explanation:
      'fetch отклоняется только при сетевом сбое, а на 404/500 резолвится с res.ok === false. Без проверки !res.ok и вызова thunkAPI.rejectWithValue(...) thunk считает запрос успешным.',
    takeaway: 'В createAsyncThunk с fetch всегда проверяйте res.ok и используйте thunkAPI.rejectWithValue для типобезопасных ошибок.',
    source: 'bank',
  },
  {
    id: 'rtk-middleware-06',
    topic: 'redux_toolkit',
    kind: 'bug',
    difficulty: 'junior',
    prompt: 'Почему после добавления RTK Query API-слайса в store кэш не инвалидируется и polling не работает?',
    code: `export const store = configureStore({
  reducer: {
    [jobsApi.reducerPath]: jobsApi.reducer,
  },
});`,
    codeLang: 'ts',
    options: [
      'Забыли подключить jobsApi.middleware в configureStore({ middleware })',
      'Нужно вызывать jobsApi.start() вручную в main.tsx',
      'RTK Query несовместим с configureStore',
      'reducerPath обязан называться "api"',
    ],
    correctIndex: 0,
    explanation:
      'Именно middleware RTK Query управляет жизненным циклом кэша, подписками, refetchOnFocus, polling и инвалидацией тегов. Без .concat(jobsApi.middleware) эти механизмы не работают.',
    takeaway: 'Для каждого createApi в store нужно подключать и reducer, и middleware.',
    source: 'bank',
  },
];
