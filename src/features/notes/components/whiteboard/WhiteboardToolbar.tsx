import {
  ArrowUpRight,
  Code2,
  Copy,
  Eraser,
  Hand,
  Highlighter,
  Layers,
  MousePointer2,
  Pen,
  Shapes,
  StickyNote,
  Trash2,
  Type,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  SHAPE_KINDS,
  STICKY_COLORS,
  type BoardElement,
  type BoardTool,
  type ShapeKind,
  type StickyColor,
} from '@/types/notes';

import {
  HIGHLIGHTER_COLORS,
  PEN_COLORS,
  SHAPE_KIND_LABELS,
  STICKY_COLOR_STYLES,
  STROKE_WIDTHS,
} from '../../lib/presets';

interface ToolDef {
  id: BoardTool;
  label: string;
  shortcut: string;
  icon: LucideIcon;
}

const TOOLS: ToolDef[] = [
  { id: 'select', label: 'Выбор', shortcut: 'V', icon: MousePointer2 },
  { id: 'hand', label: 'Рука (Space)', shortcut: 'H', icon: Hand },
  { id: 'pen', label: 'Перо', shortcut: 'P', icon: Pen },
  { id: 'highlighter', label: 'Маркер', shortcut: 'M', icon: Highlighter },
  { id: 'eraser', label: 'Ластик', shortcut: 'E', icon: Eraser },
  { id: 'sticky', label: 'Стикер', shortcut: 'S', icon: StickyNote },
  { id: 'text', label: 'Текст', shortcut: 'T', icon: Type },
  { id: 'code', label: 'Блок кода', shortcut: 'C', icon: Code2 },
  { id: 'shape', label: 'Фигура', shortcut: 'R', icon: Shapes },
  { id: 'arrow', label: 'Стрелка', shortcut: 'A', icon: ArrowUpRight },
];

interface WhiteboardToolbarProps {
  tool: BoardTool;
  selectedElement: BoardElement | null;
  penColor: string;
  highlighterColor: string;
  strokeWidth: number;
  stickyColor: StickyColor;
  shapeKind: ShapeKind;
  onToolChange: (tool: BoardTool) => void;
  onPenColorChange: (color: string) => void;
  onHighlighterColorChange: (color: string) => void;
  onStrokeWidthChange: (width: number) => void;
  onStickyColorChange: (color: StickyColor) => void;
  onShapeKindChange: (kind: ShapeKind) => void;
  onUpdateSelected: (patch: Partial<BoardElement>) => void;
  onDuplicateSelected: () => void;
  onBringToFront: () => void;
  onDeleteSelected: () => void;
}

export function WhiteboardToolbar({
  tool,
  selectedElement,
  penColor,
  highlighterColor,
  strokeWidth,
  stickyColor,
  shapeKind,
  onToolChange,
  onPenColorChange,
  onHighlighterColorChange,
  onStrokeWidthChange,
  onStickyColorChange,
  onShapeKindChange,
  onUpdateSelected,
  onDuplicateSelected,
  onBringToFront,
  onDeleteSelected,
}: WhiteboardToolbarProps) {
  const showPenOptions = tool === 'pen' || tool === 'shape' || tool === 'arrow';
  const showHighlighterOptions = tool === 'highlighter';
  const showStickyOptions = tool === 'sticky';
  const showShapeOptions = tool === 'shape';
  const showSelectedActions = tool === 'select' && selectedElement !== null;

  const hasSubPanel =
    showPenOptions ||
    showHighlighterOptions ||
    showStickyOptions ||
    showShapeOptions ||
    showSelectedActions;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-30 flex flex-col items-center gap-2 px-3">
      {/* Контекстная панель свойств инструмента или выделенного элемента */}
      {hasSubPanel && (
        <div className="glass-shell pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl px-3 py-2 animate-pop-in">
          {showPenOptions && (
            <>
              <div className="flex items-center gap-1.5">
                {PEN_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Цвет ${color}`}
                    onClick={() => onPenColorChange(color)}
                    style={{ backgroundColor: color }}
                    className={cn(
                      'size-5 rounded-full border border-black/15 transition hover:scale-110 dark:border-white/25',
                      penColor === color && 'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                    )}
                  />
                ))}
              </div>
              <div className="h-4 w-px bg-separator/60" aria-hidden />
              <div className="flex items-center gap-1">
                {STROKE_WIDTHS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    aria-label={`Толщина ${w}px`}
                    onClick={() => onStrokeWidthChange(w)}
                    className={cn(
                      'flex size-7 items-center justify-center rounded-lg transition',
                      strokeWidth === w
                        ? 'bg-accent/18 text-accent'
                        : 'text-muted hover:bg-surface-muted',
                    )}
                  >
                    <span
                      className="rounded-full bg-current"
                      style={{ width: w + 4, height: w + 4 }}
                    />
                  </button>
                ))}
              </div>
            </>
          )}

          {showShapeOptions && (
            <>
              <div className="h-4 w-px bg-separator/60" aria-hidden />
              <div className="flex items-center gap-1">
                {SHAPE_KINDS.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => onShapeKindChange(kind)}
                    className={cn(
                      'rounded-lg px-2 py-1 text-[12px] font-medium transition',
                      shapeKind === kind
                        ? 'bg-accent text-accent-contrast'
                        : 'text-muted hover:bg-surface-muted hover:text-text',
                    )}
                  >
                    {SHAPE_KIND_LABELS[kind]}
                  </button>
                ))}
              </div>
            </>
          )}

          {showHighlighterOptions && (
            <div className="flex items-center gap-1.5">
              {HIGHLIGHTER_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Цвет маркера ${color}`}
                  onClick={() => onHighlighterColorChange(color)}
                  style={{ backgroundColor: color }}
                  className={cn(
                    'size-5 rounded-full border border-black/15 transition hover:scale-110',
                    highlighterColor === color &&
                      'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                  )}
                />
              ))}
            </div>
          )}

          {showStickyOptions && (
            <div className="flex items-center gap-1.5">
              {STICKY_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  title={STICKY_COLOR_STYLES[color].label}
                  aria-label={`Цвет стикера: ${STICKY_COLOR_STYLES[color].label}`}
                  onClick={() => onStickyColorChange(color)}
                  style={{ backgroundColor: STICKY_COLOR_STYLES[color].swatch }}
                  className={cn(
                    'size-5 rounded-full border border-black/15 transition hover:scale-110',
                    stickyColor === color &&
                      'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                  )}
                />
              ))}
            </div>
          )}

          {showSelectedActions && selectedElement && (
            <>
              {selectedElement.type === 'sticky' && (
                <>
                  <div className="flex items-center gap-1.5">
                    {STICKY_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        title={STICKY_COLOR_STYLES[color].label}
                        aria-label={`Сменить цвет стикера: ${STICKY_COLOR_STYLES[color].label}`}
                        onClick={() => onUpdateSelected({ color })}
                        style={{ backgroundColor: STICKY_COLOR_STYLES[color].swatch }}
                        className={cn(
                          'size-5 rounded-full border border-black/15 transition hover:scale-110',
                          selectedElement.color === color &&
                            'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                        )}
                      />
                    ))}
                  </div>
                  <div className="h-4 w-px bg-separator/60" aria-hidden />
                </>
              )}

              {(selectedElement.type === 'shape' || selectedElement.type === 'arrow') && (
                <>
                  <div className="flex items-center gap-1.5">
                    {PEN_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Сменить цвет ${color}`}
                        onClick={() =>
                          onUpdateSelected(
                            selectedElement.type === 'shape'
                              ? { stroke: color, fill: `${color}1f` }
                              : { stroke: color },
                          )
                        }
                        style={{ backgroundColor: color }}
                        className={cn(
                          'size-5 rounded-full border border-black/15 transition hover:scale-110',
                          selectedElement.stroke === color &&
                            'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                        )}
                      />
                    ))}
                  </div>
                  <div className="h-4 w-px bg-separator/60" aria-hidden />
                </>
              )}

              <button
                type="button"
                onClick={onBringToFront}
                title="На передний план"
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-text transition hover:bg-surface-muted"
              >
                <Layers className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">Наверх</span>
              </button>
              <button
                type="button"
                onClick={onDuplicateSelected}
                title="Дублировать (Ctrl+D)"
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-text transition hover:bg-surface-muted"
              >
                <Copy className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">Копия</span>
              </button>
              <button
                type="button"
                onClick={onDeleteSelected}
                title="Удалить (Delete)"
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-danger-strong transition hover:bg-danger-soft"
              >
                <Trash2 className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">Удалить</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Основной док инструментов в духе Microsoft Whiteboard / Liquid Glass */}
      <div
        role="toolbar"
        aria-label="Инструменты доски"
        className="glass-shell pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full px-2 py-1.5"
      >
        {TOOLS.map((item) => {
          const Icon = item.icon;
          const active = tool === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onToolChange(item.id)}
              title={`${item.label} (${item.shortcut})`}
              aria-label={item.label}
              aria-pressed={active}
              className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-full transition duration-150 active:scale-95',
                active
                  ? 'glass-pill-primary text-accent-contrast'
                  : 'text-text hover:bg-black/[0.06] dark:hover:bg-white/[0.09]',
              )}
            >
              <Icon className="size-[18px]" strokeWidth={1.85} aria-hidden />
            </button>
          );
        })}
      </div>
    </div>
  );
}
