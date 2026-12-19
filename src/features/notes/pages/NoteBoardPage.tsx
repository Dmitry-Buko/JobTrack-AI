import {
  AlertCircle,
  ArrowLeft,
  Check,
  Download,
  Eraser,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Palette,
  Plus,
  Redo2,
  Scan,
  Undo2,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { useTheme } from '@/components/theme/ThemeProvider';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { PageLoader } from '@/components/ui/PageLoader';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/utils';
import {
  BOARD_BG_COLORS,
  BOARD_BG_PATTERNS,
  type BoardTool,
  type NoteBoard,
} from '@/types/notes';

import { useGetBoardQuery, useUpdateBoardMetaMutation } from '../api/notesApi';
import { WhiteboardCanvas } from '../components/whiteboard/WhiteboardCanvas';
import { WhiteboardToolbar } from '../components/whiteboard/WhiteboardToolbar';
import { useWhiteboardState, type SaveStatus } from '../hooks/useWhiteboardState';
import { downloadBoardSvg } from '../lib/exportBoard';
import {
  computeFitViewport,
  screenToWorld,
  stepZoom,
  zoomAtPoint,
} from '../lib/geometry';
import {
  fileToImageElement,
  importMsWhiteboardFile,
} from '../lib/msWhiteboardImport';
import {
  BOARD_ACCENT_STYLES,
  BOARD_BG_PATTERN_LABELS,
  BOARD_BG_STYLES,
} from '../lib/presets';

const SHORTCUT_TO_TOOL: Record<string, BoardTool> = {
  v: 'select',
  h: 'hand',
  p: 'pen',
  m: 'highlighter',
  e: 'eraser',
  s: 'sticky',
  t: 'text',
  c: 'code',
  r: 'shape',
  a: 'arrow',
};

function SaveIndicator({
  status,
  onRetry,
}: {
  status: SaveStatus;
  onRetry: () => void;
}) {
  if (status === 'saving' || status === 'dirty') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted">
        <Loader2 className="size-3.5 animate-spin" aria-hidden />
        <span className="hidden sm:inline">Сохранение...</span>
      </span>
    );
  }
  if (status === 'error') {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2.5 py-0.5 text-[12px] font-medium text-danger-strong transition hover:brightness-95"
      >
        <AlertCircle className="size-3.5" aria-hidden />
        Повторить
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-success-strong">
      <Check className="size-3.5" aria-hidden />
      <span className="hidden sm:inline">Сохранено</span>
    </span>
  );
}

function NoteBoardWorkspace({ board }: { board: NoteBoard }) {
  const { theme } = useTheme();
  const toast = useToast();
  const [updateBoardMeta] = useUpdateBoardMetaMutation();

  const state = useWhiteboardState(board);
  const canvasRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [spacePressed, setSpacePressed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [bgMenuOpen, setBgMenuOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [titleDraft, setTitleDraft] = useState(board.title);
  const [editingTitle, setEditingTitle] = useState(false);

  const getViewportCenterWorld = useCallback(() => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const w = rect?.width ?? 800;
    const h = rect?.height ?? 600;
    return screenToWorld(
      (rect?.left ?? 0) + w / 2,
      (rect?.top ?? 0) + h / 2,
      rect ?? { left: 0, top: 0 },
      state.viewport,
    );
  }, [state.viewport]);

  const handleImportFile = useCallback(
    async (file: File) => {
      setIsImporting(true);
      try {
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.zip') || lower.endsWith('.html') || lower.endsWith('.htm')) {
          const result = await importMsWhiteboardFile(
            file,
            state.nextZIndex(state.elements),
          );
          if (result.elements.length === 0) {
            toast.info('В файле не найдено элементов Microsoft Whiteboard');
            return;
          }
          const combined = [...state.elements, ...result.elements];
          state.commitElements(() => combined);
          const rect = canvasRef.current?.getBoundingClientRect();
          state.setViewport(
            computeFitViewport(combined, rect?.width ?? 1000, rect?.height ?? 700),
          );
          toast.success(
            `Импортировано ${result.elements.length} элементов (текст: ${result.counts.text}, картинки: ${result.counts.image}, фигуры: ${result.counts.shape}, штрихи: ${result.counts.ink})`,
          );
        } else if (file.type.startsWith('image/')) {
          const center = getViewportCenterWorld();
          const imgEl = await fileToImageElement(
            file,
            center.x,
            center.y,
            state.nextZIndex(state.elements),
          );
          state.addElement(imgEl, true);
          toast.success('Изображение добавлено на доску');
        } else {
          toast.error('Поддерживаются файлы .zip / .html из MS Whiteboard и изображения');
        }
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : 'Не удалось импортировать файл',
        );
      } finally {
        setIsImporting(false);
      }
    },
    [state, toast, getViewportCenterWorld],
  );

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void handleImportFile(file);
    }
  };

  // Вставка изображений из буфера обмена (Ctrl+V)
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            void handleImportFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleImportFile]);

  useEffect(() => {
    setTitleDraft(board.title);
  }, [board.title]);

  const handleSaveTitle = async () => {
    setEditingTitle(false);
    const trimmed = titleDraft.trim();
    if (!trimmed || trimmed === board.title) {
      setTitleDraft(board.title);
      return;
    }
    try {
      await updateBoardMeta({ id: board.id, changes: { title: trimmed } }).unwrap();
    } catch {
      setTitleDraft(board.title);
      toast.error('Не удалось переименовать доску');
    }
  };

  const handleZoomStep = useCallback(
    (direction: 1 | -1) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      const cx = (rect?.width ?? 800) / 2;
      const cy = (rect?.height ?? 600) / 2;
      state.setViewport((prev) =>
        zoomAtPoint(prev, stepZoom(prev.zoom, direction), cx, cy),
      );
    },
    [state],
  );

  const handleFitContent = useCallback(() => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const w = rect?.width ?? 800;
    const h = rect?.height ?? 600;
    state.setViewport(computeFitViewport(state.elements, w, h));
  }, [state]);

  // Горячие клавиши доски
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      );
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;

      if (event.code === 'Space') {
        event.preventDefault();
        setSpacePressed(true);
        return;
      }

      const key = event.key.toLowerCase();
      const ctrlOrMeta = event.ctrlKey || event.metaKey;

      if (ctrlOrMeta && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) {
          state.redo();
        } else {
          state.undo();
        }
        return;
      }

      if (ctrlOrMeta && key === 'y') {
        event.preventDefault();
        state.redo();
        return;
      }

      if (ctrlOrMeta && key === 's') {
        event.preventDefault();
        void state.flushSave();
        return;
      }

      if (ctrlOrMeta && key === 'd' && state.selectedId) {
        event.preventDefault();
        state.duplicateElement(state.selectedId);
        return;
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (state.selectedId) {
          event.preventDefault();
          state.deleteElement(state.selectedId);
        }
        return;
      }

      if (event.key === 'Escape') {
        state.setSelectedId(null);
        state.setEditingId(null);
        setBgMenuOpen(false);
        if (isFullscreen) setIsFullscreen(false);
        return;
      }

      if (!ctrlOrMeta && !event.altKey && SHORTCUT_TO_TOOL[key]) {
        state.setTool(SHORTCUT_TO_TOOL[key]);
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        setSpacePressed(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [state, isFullscreen]);

  const accent = BOARD_ACCENT_STYLES[board.color] ?? BOARD_ACCENT_STYLES.blue;

  return (
    <div
      className={cn(
        'relative flex flex-col overflow-hidden',
        isFullscreen
          ? 'fixed inset-0 z-50 bg-bg'
          : 'h-[calc(100dvh-56px)] lg:h-[100dvh]',
      )}
    >
      {/* Верхняя плавающая панель */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex items-center justify-between gap-2">
        <div className="glass-shell pointer-events-auto flex min-w-0 items-center gap-2 rounded-full px-2.5 py-1.5">
          <Link
            to="/notes"
            aria-label="Назад к темам"
            title="Назад к темам"
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-text transition hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </Link>

          <span
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: accent.dot }}
            aria-hidden
          />

          {editingTitle && !board.is_preset ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => void handleSaveTitle()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSaveTitle();
                if (e.key === 'Escape') {
                  setTitleDraft(board.title);
                  setEditingTitle(false);
                }
              }}
              className="w-40 rounded-lg bg-surface-muted px-2 py-0.5 text-[14px] font-semibold text-text outline-none ring-2 ring-accent/60 sm:w-56"
            />
          ) : (
            <button
              type="button"
              disabled={board.is_preset}
              onClick={() => {
                if (!board.is_preset) setEditingTitle(true);
              }}
              title={board.is_preset ? board.title : 'Нажмите, чтобы переименовать'}
              className="max-w-[160px] truncate text-[14px] font-semibold text-text sm:max-w-xs"
            >
              {board.title}
            </button>
          )}

          <div className="mx-1 h-4 w-px bg-separator/60" aria-hidden />
          <SaveIndicator
            status={state.saveStatus}
            onRetry={() => void state.flushSave()}
          />
        </div>

        <div className="relative flex items-center gap-1">
        <div className="glass-shell pointer-events-auto flex items-center gap-1 rounded-full px-2 py-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".zip,.html,.htm,image/*"
            onChange={handleFileInputChange}
            className="hidden"
          />

          <button
            type="button"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
            title="Импорт из MS Whiteboard (.zip / .html) или картинка"
            aria-label="Импорт из MS Whiteboard или картинка"
            className="flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold text-accent transition hover:bg-accent-soft disabled:opacity-50"
          >
            {isImporting ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Upload className="size-3.5" aria-hidden />
            )}
            <span className="hidden sm:inline">Импорт</span>
          </button>

          <div className="h-4 w-px bg-separator/60" aria-hidden />

          <button
            type="button"
            onClick={() => setBgMenuOpen((prev) => !prev)}
            title="Фон доски"
            aria-label="Настроить фон доски"
            aria-expanded={bgMenuOpen}
            className={cn(
              'flex size-8 items-center justify-center rounded-full transition',
              bgMenuOpen
                ? 'bg-accent text-accent-contrast'
                : 'text-text hover:bg-black/[0.06] dark:hover:bg-white/[0.08]',
            )}
          >
            <Palette className="size-4" aria-hidden />
          </button>

          <button
            type="button"
            onClick={() => {
              downloadBoardSvg(
                board.title,
                state.elements,
                theme === 'dark',
                state.background,
              );
              toast.success('Доска экспортирована в SVG');
            }}
            title="Экспорт в SVG"
            aria-label="Экспорт в SVG"
            className="flex size-8 items-center justify-center rounded-full text-text transition hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
          >
            <Download className="size-4" aria-hidden />
          </button>

          <button
            type="button"
            disabled={state.elements.length === 0}
            onClick={() => setClearConfirmOpen(true)}
            title="Очистить доску"
            aria-label="Очистить доску"
            className="flex size-8 items-center justify-center rounded-full text-danger-strong transition hover:bg-danger-soft disabled:opacity-35"
          >
            <Eraser className="size-4" aria-hidden />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            title={isFullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
            aria-label={isFullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
            className="flex size-8 items-center justify-center rounded-full text-text transition hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
          >
            {isFullscreen ? (
              <Minimize2 className="size-4" aria-hidden />
            ) : (
              <Maximize2 className="size-4" aria-hidden />
            )}
          </button>
        </div>

        {bgMenuOpen && (
          <div className="glass-shell pointer-events-auto absolute right-0 top-12 z-40 w-60 space-y-3 rounded-2xl p-3.5 animate-pop-in">
            <div className="space-y-1.5">
              <span className="block text-[12px] font-semibold text-muted">
                Цвет фона
              </span>
              <div className="flex flex-wrap gap-2">
                {BOARD_BG_COLORS.map((color) => {
                  const style = BOARD_BG_STYLES[color];
                  const active = state.background.color === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      title={style.label}
                      aria-label={`Фон: ${style.label}`}
                      aria-pressed={active}
                      onClick={() =>
                        state.setBackground((prev) => ({ ...prev, color }))
                      }
                      style={{ background: style.swatch }}
                      className={cn(
                        'size-7 rounded-full border border-separator/80 transition hover:scale-105',
                        active && 'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                      )}
                    />
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[12px] font-semibold text-muted">
                Разметка
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-muted/80 p-1">
                {BOARD_BG_PATTERNS.map((pattern) => {
                  const active = state.background.pattern === pattern;
                  return (
                    <button
                      key={pattern}
                      type="button"
                      onClick={() =>
                        state.setBackground((prev) => ({ ...prev, pattern }))
                      }
                      className={cn(
                        'rounded-lg px-2 py-1 text-[12px] font-medium transition',
                        active
                          ? 'bg-surface text-text shadow-sm'
                          : 'text-muted hover:text-text',
                      )}
                    >
                      {BOARD_BG_PATTERN_LABELS[pattern]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Подсказка на пустой доске */}
      {state.elements.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
          <div className="glass-card max-w-md rounded-card px-5 py-4 text-center">
            <p className="text-[15px] font-semibold text-text">
              Доска «{board.title}» пуста
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              Выберите инструмент внизу: добавьте стикер (<kbd className="font-mono">S</kbd>),
              блок кода (<kbd className="font-mono">C</kbd>), фигуру (<kbd className="font-mono">R</kbd>)
              или начните рисовать пером (<kbd className="font-mono">P</kbd>).
              Для перемещения холста удерживайте <kbd className="font-mono">Space</kbd>.
            </p>
          </div>
        </div>
      )}

      {/* Интерактивный бесконечный холст */}
      <WhiteboardCanvas
        containerRef={canvasRef}
        elements={state.elements}
        viewport={state.viewport}
        background={state.background}
        tool={state.tool}
        selectedId={state.selectedId}
        editingId={state.editingId}
        penColor={state.penColor}
        highlighterColor={state.highlighterColor}
        strokeWidth={state.strokeWidth}
        stickyColor={state.stickyColor}
        shapeKind={state.shapeKind}
        spacePressed={spacePressed}
        nextZIndex={state.nextZIndex}
        onViewportChange={state.setViewport}
        onSelect={state.setSelectedId}
        onEdit={state.setEditingId}
        onToolChange={state.setTool}
        onAddElement={state.addElement}
        onUpdateElement={state.updateElement}
        onPreviewElements={state.previewElements}
        onSnapshotHistory={state.snapshotHistory}
      />

      {/* Левый нижний блок: Undo / Redo */}
      <div className="glass-shell pointer-events-auto absolute bottom-20 left-3 z-20 flex items-center gap-1 rounded-full px-1.5 py-1 sm:bottom-4">
        <button
          type="button"
          disabled={!state.canUndo}
          onClick={state.undo}
          title="Отменить (Ctrl+Z)"
          aria-label="Отменить"
          className="flex size-8 items-center justify-center rounded-full text-text transition hover:bg-black/[0.06] disabled:opacity-35 dark:hover:bg-white/[0.08]"
        >
          <Undo2 className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          disabled={!state.canRedo}
          onClick={state.redo}
          title="Повторить (Ctrl+Shift+Z)"
          aria-label="Повторить"
          className="flex size-8 items-center justify-center rounded-full text-text transition hover:bg-black/[0.06] disabled:opacity-35 dark:hover:bg-white/[0.08]"
        >
          <Redo2 className="size-4" aria-hidden />
        </button>
      </div>

      {/* Правый нижний блок: управление зумом */}
      <div className="glass-shell pointer-events-auto absolute bottom-20 right-3 z-20 flex items-center gap-1 rounded-full px-1.5 py-1 sm:bottom-4">
        <button
          type="button"
          onClick={() => handleZoomStep(-1)}
          title="Уменьшить"
          aria-label="Уменьшить масштаб"
          className="flex size-8 items-center justify-center rounded-full text-text transition hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
        >
          <Minus className="size-3.5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => state.setViewport({ x: 0, y: 0, zoom: 1 })}
          title="Сбросить масштаб до 100%"
          className="tabular min-w-[46px] rounded-full px-1.5 py-1 text-center text-[12px] font-semibold text-text transition hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
        >
          {Math.max(1, Math.round(state.viewport.zoom * 100))}%
        </button>
        <button
          type="button"
          onClick={() => handleZoomStep(1)}
          title="Увеличить"
          aria-label="Увеличить масштаб"
          className="flex size-8 items-center justify-center rounded-full text-text transition hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
        >
          <Plus className="size-3.5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={handleFitContent}
          title="Поместить всё на экран"
          aria-label="Поместить всё на экран"
          className="flex size-8 items-center justify-center rounded-full text-text transition hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
        >
          <Scan className="size-3.5" aria-hidden />
        </button>
      </div>

      {/* Нижняя панель инструментов */}
      <WhiteboardToolbar
        tool={state.tool}
        selectedElement={state.selectedElement}
        penColor={state.penColor}
        highlighterColor={state.highlighterColor}
        strokeWidth={state.strokeWidth}
        stickyColor={state.stickyColor}
        shapeKind={state.shapeKind}
        onToolChange={state.setTool}
        onPenColorChange={state.setPenColor}
        onHighlighterColorChange={state.setHighlighterColor}
        onStrokeWidthChange={state.setStrokeWidth}
        onStickyColorChange={state.setStickyColor}
        onShapeKindChange={state.setShapeKind}
        onUpdateSelected={(patch) => {
          if (state.selectedId) {
            state.updateElement(state.selectedId, patch, true);
          }
        }}
        onDuplicateSelected={() => {
          if (state.selectedId) state.duplicateElement(state.selectedId);
        }}
        onBringToFront={() => {
          if (state.selectedId) state.bringToFront(state.selectedId);
        }}
        onDeleteSelected={() => {
          if (state.selectedId) state.deleteElement(state.selectedId);
        }}
      />

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Очистить доску?"
        message="Все стикеры, рисунки, фигуры и блоки кода на этой доске будут удалены. Это действие можно отменить через Undo."
        confirmLabel="Очистить"
        danger
        onConfirm={() => {
          state.clearBoard();
          setClearConfirmOpen(false);
        }}
        onCancel={() => setClearConfirmOpen(false)}
      />
    </div>
  );
}

export function NoteBoardPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: board, isLoading, isError, refetch } = useGetBoardQuery(id ?? '', {
    skip: !id,
  });

  if (isLoading) {
    return <PageLoader />;
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <ErrorState
          title="Не удалось загрузить доску"
          message="Попробуйте повторить запрос или вернитесь к списку тем."
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  if (!board) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
        <h2 className="text-[20px] font-semibold text-text">Доска не найдена</h2>
        <p className="text-[14px] text-muted">
          Возможно, она была удалена или у вас нет к ней доступа.
        </p>
        <Button variant="secondary" onClick={() => navigate('/notes')}>
          Вернуться к заметкам
        </Button>
      </div>
    );
  }

  return <NoteBoardWorkspace key={board.id} board={board} />;
}
