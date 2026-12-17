export const MAX_HISTORY_LENGTH = 50;

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function createHistory<T>(initial: T): HistoryState<T> {
  return {
    past: [],
    present: initial,
    future: [],
  };
}

export function pushHistory<T>(
  state: HistoryState<T>,
  next: T,
  maxLength = MAX_HISTORY_LENGTH,
): HistoryState<T> {
  const nextPast = [...state.past, state.present];
  const trimmedPast =
    nextPast.length > maxLength ? nextPast.slice(nextPast.length - maxLength) : nextPast;
  return {
    past: trimmedPast,
    present: next,
    future: [],
  };
}

/** Обновляет текущее состояние без записи новой точки в историю (для плавного drag/typing). */
export function replacePresent<T>(state: HistoryState<T>, next: T): HistoryState<T> {
  return {
    ...state,
    present: next,
  };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  return {
    past: [...state.past, state.present],
    present: next,
    future: state.future.slice(1),
  };
}

export function canUndo<T>(state: HistoryState<T>): boolean {
  return state.past.length > 0;
}

export function canRedo<T>(state: HistoryState<T>): boolean {
  return state.future.length > 0;
}
