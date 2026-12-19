import { useCallback, useEffect, useRef, useState } from 'react';

import type {
  BoardBackground,
  BoardContent,
  BoardElement,
  BoardTool,
  BoardViewport,
  NoteBoard,
  ShapeKind,
  StickyColor,
} from '@/types/notes';

import { useSaveBoardContentMutation } from '../api/notesApi';
import { createElementId } from '../lib/geometry';
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  replacePresent,
  undoHistory,
  type HistoryState,
} from '../lib/history';
import {
  DEFAULT_BOARD_BACKGROUND,
  HIGHLIGHTER_COLORS,
  PEN_COLORS,
} from '../lib/presets';

export type SaveStatus = 'saved' | 'dirty' | 'saving' | 'error';

const AUTOSAVE_DELAY_MS = 800;

export function useWhiteboardState(board: NoteBoard) {
  const [saveBoardContent] = useSaveBoardContentMutation();

  const [history, setHistory] = useState<HistoryState<BoardElement[]>>(() =>
    createHistory(board.content.elements),
  );
  const [viewport, setViewportState] = useState<BoardViewport>(() => board.content.viewport);
  const [background, setBackgroundState] = useState<BoardBackground>(
    () => board.content.background ?? DEFAULT_BOARD_BACKGROUND,
  );
  const [tool, setTool] = useState<BoardTool>('select');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [penColor, setPenColor] = useState<string>(PEN_COLORS[1]);
  const [highlighterColor, setHighlighterColor] = useState<string>(HIGHLIGHTER_COLORS[0]);
  const [strokeWidth, setStrokeWidth] = useState<number>(4);
  const [stickyColor, setStickyColor] = useState<StickyColor>('yellow');
  const [shapeKind, setShapeKind] = useState<ShapeKind>('rounded');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');

  const boardIdRef = useRef(board.id);
  const latestContentRef = useRef<BoardContent>(board.content);
  const isDirtyRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  // Сброс локального состояния при переключении на другую доску.
  useEffect(() => {
    if (boardIdRef.current !== board.id) {
      boardIdRef.current = board.id;
      setHistory(createHistory(board.content.elements));
      setViewportState(board.content.viewport);
      setBackgroundState(board.content.background ?? DEFAULT_BOARD_BACKGROUND);
      setSelectedId(null);
      setEditingId(null);
      setSaveStatus('saved');
      isDirtyRef.current = false;
      latestContentRef.current = board.content;
    }
  }, [board.id, board.content]);

  const flushSave = useCallback(async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (!isDirtyRef.current) return;

    const payload = latestContentRef.current;
    const id = boardIdRef.current;
    isDirtyRef.current = false;
    setSaveStatus('saving');

    try {
      await saveBoardContent({ id, content: payload }).unwrap();
      if (!isDirtyRef.current) {
        setSaveStatus('saved');
      }
    } catch {
      isDirtyRef.current = true;
      setSaveStatus('error');
    }
  }, [saveBoardContent]);

  const scheduleSave = useCallback(
    (
      nextElements: BoardElement[],
      nextViewport: BoardViewport,
      nextBackground?: BoardBackground,
    ) => {
      latestContentRef.current = {
        version: 1,
        elements: nextElements,
        viewport: nextViewport,
        background: nextBackground ?? latestContentRef.current.background,
      };
      isDirtyRef.current = true;
      setSaveStatus('dirty');

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        void flushSave();
      }, AUTOSAVE_DELAY_MS);
    },
    [flushSave],
  );

  // Сохранение при размонтировании страницы, если остались несохранённые правки.
  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (isDirtyRef.current) {
        void saveBoardContent({
          id: boardIdRef.current,
          content: latestContentRef.current,
        });
      }
    };
  }, [saveBoardContent]);

  const elements = history.present;

  const nextZIndex = useCallback((list: BoardElement[]) => {
    let max = 0;
    for (const el of list) {
      if (el.zIndex > max) max = el.zIndex;
    }
    return max + 1;
  }, []);

  const commitElements = useCallback(
    (updater: (prev: BoardElement[]) => BoardElement[]) => {
      setHistory((prev) => {
        const next = updater(prev.present);
        scheduleSave(next, latestContentRef.current.viewport);
        return pushHistory(prev, next);
      });
    },
    [scheduleSave],
  );

  /** Сохраняет текущее состояние в стек Undo перед началом серии preview-изменений (drag/resize). */
  const snapshotHistory = useCallback(() => {
    setHistory((prev) => pushHistory(prev, prev.present));
  }, []);

  const previewElements = useCallback(
    (updater: (prev: BoardElement[]) => BoardElement[]) => {
      setHistory((prev) => {
        const next = updater(prev.present);
        scheduleSave(next, latestContentRef.current.viewport);
        return replacePresent(prev, next);
      });
    },
    [scheduleSave],
  );

  const setViewport = useCallback(
    (updater: BoardViewport | ((prev: BoardViewport) => BoardViewport)) => {
      setViewportState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        scheduleSave(latestContentRef.current.elements, next);
        return next;
      });
    },
    [scheduleSave],
  );

  const setBackground = useCallback(
    (updater: BoardBackground | ((prev: BoardBackground) => BoardBackground)) => {
      setBackgroundState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        scheduleSave(
          latestContentRef.current.elements,
          latestContentRef.current.viewport,
          next,
        );
        return next;
      });
    },
    [scheduleSave],
  );

  const addElement = useCallback(
    (element: BoardElement, select = true) => {
      commitElements((prev) => [...prev, element]);
      if (select) setSelectedId(element.id);
    },
    [commitElements],
  );

  const updateElement = useCallback(
    (id: string, patch: Partial<BoardElement>, recordHistory = false) => {
      const apply = (prev: BoardElement[]) =>
        prev.map((el) => (el.id === id ? ({ ...el, ...patch } as BoardElement) : el));
      if (recordHistory) {
        commitElements(apply);
      } else {
        previewElements(apply);
      }
    },
    [commitElements, previewElements],
  );

  const deleteElement = useCallback(
    (id: string) => {
      commitElements((prev) => prev.filter((el) => el.id !== id));
      setSelectedId((curr) => (curr === id ? null : curr));
      setEditingId((curr) => (curr === id ? null : curr));
    },
    [commitElements],
  );

  const duplicateElement = useCallback(
    (id: string) => {
      const target = elements.find((el) => el.id === id);
      if (!target) return;
      const newId = createElementId();
      const offset = 28;
      let copy: BoardElement;

      if (target.type === 'path') {
        copy = {
          ...target,
          id: newId,
          zIndex: nextZIndex(elements),
          points: target.points.map(([x, y]) => [x + offset, y + offset] as [number, number]),
        };
      } else if (target.type === 'arrow') {
        copy = {
          ...target,
          id: newId,
          zIndex: nextZIndex(elements),
          x1: target.x1 + offset,
          y1: target.y1 + offset,
          x2: target.x2 + offset,
          y2: target.y2 + offset,
        };
      } else {
        copy = {
          ...target,
          id: newId,
          zIndex: nextZIndex(elements),
          x: target.x + offset,
          y: target.y + offset,
        };
      }

      addElement(copy, true);
    },
    [elements, nextZIndex, addElement],
  );

  const bringToFront = useCallback(
    (id: string) => {
      commitElements((prev) => {
        const z = nextZIndex(prev);
        return prev.map((el) => (el.id === id ? { ...el, zIndex: z } : el));
      });
    },
    [commitElements, nextZIndex],
  );

  const clearBoard = useCallback(() => {
    commitElements(() => []);
    setSelectedId(null);
    setEditingId(null);
  }, [commitElements]);

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (!canUndo(prev)) return prev;
      const next = undoHistory(prev);
      scheduleSave(next.present, latestContentRef.current.viewport);
      return next;
    });
    setSelectedId(null);
    setEditingId(null);
  }, [scheduleSave]);

  const redo = useCallback(() => {
    setHistory((prev) => {
      if (!canRedo(prev)) return prev;
      const next = redoHistory(prev);
      scheduleSave(next.present, latestContentRef.current.viewport);
      return next;
    });
    setSelectedId(null);
    setEditingId(null);
  }, [scheduleSave]);

  const selectedElement = selectedId
    ? elements.find((el) => el.id === selectedId) ?? null
    : null;

  return {
    elements,
    viewport,
    background,
    tool,
    selectedId,
    selectedElement,
    editingId,
    penColor,
    highlighterColor,
    strokeWidth,
    stickyColor,
    shapeKind,
    saveStatus,
    canUndo: canUndo(history),
    canRedo: canRedo(history),
    nextZIndex,
    setTool,
    setSelectedId,
    setEditingId,
    setPenColor,
    setHighlighterColor,
    setStrokeWidth,
    setStickyColor,
    setShapeKind,
    setViewport,
    setBackground,
    commitElements,
    previewElements,
    snapshotHistory,
    addElement,
    updateElement,
    deleteElement,
    duplicateElement,
    bringToFront,
    clearBoard,
    undo,
    redo,
    flushSave,
  };
}
