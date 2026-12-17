import { describe, expect, it } from 'vitest';

import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  replacePresent,
  undoHistory,
} from './history';

describe('notes/history', () => {
  it('supports push, undo, redo and clears future on new push', () => {
    let state = createHistory<string[]>(['a']);
    expect(canUndo(state)).toBe(false);
    expect(canRedo(state)).toBe(false);

    state = pushHistory(state, ['a', 'b']);
    state = pushHistory(state, ['a', 'b', 'c']);
    expect(canUndo(state)).toBe(true);

    state = undoHistory(state);
    expect(state.present).toEqual(['a', 'b']);
    expect(canRedo(state)).toBe(true);

    state = redoHistory(state);
    expect(state.present).toEqual(['a', 'b', 'c']);

    state = undoHistory(state);
    state = pushHistory(state, ['a', 'b', 'd']);
    expect(canRedo(state)).toBe(false);
    expect(state.present).toEqual(['a', 'b', 'd']);
  });

  it('caps history stack to maxLength', () => {
    let state = createHistory(0);
    for (let i = 1; i <= 10; i += 1) {
      state = pushHistory(state, i, 3);
    }
    expect(state.past).toEqual([7, 8, 9]);
    expect(state.present).toBe(10);
  });

  it('replaces present without pushing to past', () => {
    let state = createHistory(1);
    state = pushHistory(state, 2);
    state = replacePresent(state, 3);
    expect(state.past).toEqual([1]);
    expect(state.present).toBe(3);
  });
});
