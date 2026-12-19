import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';

import { cn } from '@/lib/utils';
import type {
  ArrowElement,
  BoardBackground,
  BoardElement,
  BoardTool,
  BoardViewport,
  CodeElement,
  PathElement,
  ShapeElement,
  ShapeKind,
  StickyColor,
  StickyElement,
  TextElement,
} from '@/types/notes';

import {
  createElementId,
  getElementBounds,
  hitTestElement,
  pointsToSvgPath,
  screenToWorld,
  simplifyPoints,
  zoomAtPoint,
} from '../../lib/geometry';
import { BOARD_BG_STYLES } from '../../lib/presets';
import {
  WhiteboardItem,
  type HtmlBoardElement,
  type ResizeHandle,
} from './WhiteboardItem';

interface WhiteboardCanvasProps {
  containerRef: RefObject<HTMLDivElement | null>;
  elements: BoardElement[];
  viewport: BoardViewport;
  background: BoardBackground;
  tool: BoardTool;
  selectedId: string | null;
  editingId: string | null;
  penColor: string;
  highlighterColor: string;
  strokeWidth: number;
  stickyColor: StickyColor;
  shapeKind: ShapeKind;
  spacePressed: boolean;
  nextZIndex: (list: BoardElement[]) => number;
  onViewportChange: (
    updater: BoardViewport | ((prev: BoardViewport) => BoardViewport),
  ) => void;
  onSelect: (id: string | null) => void;
  onEdit: (id: string | null) => void;
  onToolChange: (tool: BoardTool) => void;
  onAddElement: (element: BoardElement, select?: boolean) => void;
  onUpdateElement: (
    id: string,
    patch: Partial<BoardElement>,
    recordHistory?: boolean,
  ) => void;
  onPreviewElements: (updater: (prev: BoardElement[]) => BoardElement[]) => void;
  onSnapshotHistory: () => void;
}

type DragMode =
  | { type: 'pan'; startX: number; startY: number; originX: number; originY: number }
  | { type: 'draw-path'; element: PathElement }
  | { type: 'draw-shape'; startX: number; startY: number; element: ShapeElement }
  | { type: 'draw-arrow'; element: ArrowElement }
  | { type: 'erase'; erasedAny: boolean }
  | {
      type: 'move-element';
      id: string;
      startWorldX: number;
      startWorldY: number;
      initial: BoardElement;
      moved: boolean;
    }
  | {
      type: 'resize-element';
      id: string;
      handle: ResizeHandle;
      startWorldX: number;
      startWorldY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    }
  | {
      type: 'move-arrow-end';
      id: string;
      end: 'start' | 'end';
    };

export function WhiteboardCanvas({
  containerRef,
  elements,
  viewport,
  background,
  tool,
  selectedId,
  editingId,
  penColor,
  highlighterColor,
  strokeWidth,
  stickyColor,
  shapeKind,
  spacePressed,
  nextZIndex,
  onViewportChange,
  onSelect,
  onEdit,
  onToolChange,
  onAddElement,
  onUpdateElement,
  onPreviewElements,
  onSnapshotHistory,
}: WhiteboardCanvasProps) {
  const dragRef = useRef<DragMode | null>(null);
  const [draftElement, setDraftElement] = useState<BoardElement | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  // Обработка колеса мыши / тачпада: Ctrl+Wheel — зум к курсору, обычный Wheel — панорамирование.
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = node.getBoundingClientRect();

      if (event.ctrlKey || event.metaKey) {
        const factor = Math.exp(-event.deltaY * 0.0022);
        const pivotX = event.clientX - rect.left;
        const pivotY = event.clientY - rect.top;
        onViewportChange((prev) => zoomAtPoint(prev, prev.zoom * factor, pivotX, pivotY));
      } else {
        onViewportChange((prev) => ({
          ...prev,
          x: prev.x - event.deltaX,
          y: prev.y - event.deltaY,
        }));
      }
    };

    node.addEventListener('wheel', handleWheel, { passive: false });
    return () => node.removeEventListener('wheel', handleWheel);
  }, [containerRef, onViewportChange]);

  const effectivePan = tool === 'hand' || spacePressed;

  const getRect = () =>
    containerRef.current?.getBoundingClientRect() ?? { left: 0, top: 0 };

  const eraseAt = (worldX: number, worldY: number) => {
    const hit = [...elements]
      .sort((a, b) => b.zIndex - a.zIndex)
      .find((el) => hitTestElement(el, worldX, worldY, 12 / viewport.zoom));
    if (!hit) return;

    if (dragRef.current?.type === 'erase' && !dragRef.current.erasedAny) {
      onSnapshotHistory();
      dragRef.current.erasedAny = true;
    }
    onPreviewElements((prev) => prev.filter((el) => el.id !== hit.id));
    if (selectedId === hit.id) onSelect(null);
  };

  const handleCanvasPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button === 1 || effectivePan) {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = {
        type: 'pan',
        startX: event.clientX,
        startY: event.clientY,
        originX: viewport.x,
        originY: viewport.y,
      };
      setIsPanning(true);
      return;
    }

    if (event.button !== 0) return;

    const world = screenToWorld(event.clientX, event.clientY, getRect(), viewport);
    onEdit(null);

    if (tool === 'pen' || tool === 'highlighter') {
      event.currentTarget.setPointerCapture(event.pointerId);
      const isHighlighter = tool === 'highlighter';
      const pathEl: PathElement = {
        id: createElementId(),
        type: 'path',
        points: [[world.x, world.y]],
        stroke: isHighlighter ? highlighterColor : penColor,
        strokeWidth: isHighlighter ? Math.max(16, strokeWidth * 4) : strokeWidth,
        opacity: isHighlighter ? 0.36 : 1,
        zIndex: nextZIndex(elements),
      };
      dragRef.current = { type: 'draw-path', element: pathEl };
      setDraftElement(pathEl);
      onSelect(null);
      return;
    }

    if (tool === 'eraser') {
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = { type: 'erase', erasedAny: false };
      eraseAt(world.x, world.y);
      return;
    }

    if (tool === 'sticky') {
      const width = 220;
      const height = 180;
      const sticky: StickyElement = {
        id: createElementId(),
        type: 'sticky',
        x: world.x - width / 2,
        y: world.y - height / 2,
        width,
        height,
        text: '',
        color: stickyColor,
        fontSize: 15,
        zIndex: nextZIndex(elements),
      };
      onAddElement(sticky, true);
      onEdit(sticky.id);
      onToolChange('select');
      return;
    }

    if (tool === 'text') {
      const width = 260;
      const height = 64;
      const textEl: TextElement = {
        id: createElementId(),
        type: 'text',
        x: world.x - width / 2,
        y: world.y - height / 2,
        width,
        height,
        text: '',
        fontSize: 18,
        color: '',
        zIndex: nextZIndex(elements),
      };
      onAddElement(textEl, true);
      onEdit(textEl.id);
      onToolChange('select');
      return;
    }

    if (tool === 'code') {
      const width = 340;
      const height = 210;
      const codeEl: CodeElement = {
        id: createElementId(),
        type: 'code',
        x: world.x - width / 2,
        y: world.y - height / 2,
        width,
        height,
        title: 'Пример кода',
        language: 'ts',
        code: '',
        zIndex: nextZIndex(elements),
      };
      onAddElement(codeEl, true);
      onEdit(codeEl.id);
      onToolChange('select');
      return;
    }

    if (tool === 'shape') {
      event.currentTarget.setPointerCapture(event.pointerId);
      const shape: ShapeElement = {
        id: createElementId(),
        type: 'shape',
        shapeKind,
        x: world.x,
        y: world.y,
        width: 2,
        height: 2,
        fill: `${penColor}1f`,
        stroke: penColor,
        strokeWidth: Math.max(2, Math.min(strokeWidth, 4)),
        text: '',
        zIndex: nextZIndex(elements),
      };
      dragRef.current = {
        type: 'draw-shape',
        startX: world.x,
        startY: world.y,
        element: shape,
      };
      setDraftElement(shape);
      onSelect(null);
      return;
    }

    if (tool === 'arrow') {
      event.currentTarget.setPointerCapture(event.pointerId);
      const arrow: ArrowElement = {
        id: createElementId(),
        type: 'arrow',
        x1: world.x,
        y1: world.y,
        x2: world.x,
        y2: world.y,
        stroke: penColor,
        strokeWidth: Math.max(2, Math.min(strokeWidth, 5)),
        arrowEnd: true,
        dashed: false,
        zIndex: nextZIndex(elements),
      };
      dragRef.current = { type: 'draw-arrow', element: arrow };
      setDraftElement(arrow);
      onSelect(null);
      return;
    }

    // Инструмент select — проверяем попадание в SVG-элементы (сверху вниз по zIndex).
    const svgHit = [...elements]
      .filter((el) => el.type === 'path' || el.type === 'arrow' || el.type === 'shape')
      .sort((a, b) => b.zIndex - a.zIndex)
      .find((el) => hitTestElement(el, world.x, world.y, 8 / viewport.zoom));

    if (svgHit) {
      event.currentTarget.setPointerCapture(event.pointerId);
      onSelect(svgHit.id);
      dragRef.current = {
        type: 'move-element',
        id: svgHit.id,
        startWorldX: world.x,
        startWorldY: world.y,
        initial: svgHit,
        moved: false,
      };
    } else {
      onSelect(null);
    }
  };

  const handleCanvasPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    if (drag.type === 'pan') {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      onViewportChange((prev) => ({
        ...prev,
        x: drag.originX + dx,
        y: drag.originY + dy,
      }));
      return;
    }

    const world = screenToWorld(event.clientX, event.clientY, getRect(), viewport);

    if (drag.type === 'draw-path') {
      const nextPoints: [number, number][] = [...drag.element.points, [world.x, world.y]];
      drag.element = { ...drag.element, points: nextPoints };
      setDraftElement(drag.element);
      return;
    }

    if (drag.type === 'draw-shape') {
      const x = Math.min(drag.startX, world.x);
      const y = Math.min(drag.startY, world.y);
      const width = Math.max(4, Math.abs(world.x - drag.startX));
      const height = Math.max(4, Math.abs(world.y - drag.startY));
      drag.element = { ...drag.element, x, y, width, height };
      setDraftElement(drag.element);
      return;
    }

    if (drag.type === 'draw-arrow') {
      drag.element = { ...drag.element, x2: world.x, y2: world.y };
      setDraftElement(drag.element);
      return;
    }

    if (drag.type === 'erase') {
      eraseAt(world.x, world.y);
      return;
    }

    if (drag.type === 'move-element') {
      const dx = world.x - drag.startWorldX;
      const dy = world.y - drag.startWorldY;
      if (!drag.moved && Math.hypot(dx, dy) > 2) {
        onSnapshotHistory();
        drag.moved = true;
      }
      if (!drag.moved) return;

      const init = drag.initial;
      if (init.type === 'path') {
        onUpdateElement(
          drag.id,
          { points: init.points.map(([px, py]) => [px + dx, py + dy] as [number, number]) },
          false,
        );
      } else if (init.type === 'arrow') {
        onUpdateElement(
          drag.id,
          {
            x1: init.x1 + dx,
            y1: init.y1 + dy,
            x2: init.x2 + dx,
            y2: init.y2 + dy,
          },
          false,
        );
      } else {
        onUpdateElement(drag.id, { x: init.x + dx, y: init.y + dy }, false);
      }
      return;
    }

    if (drag.type === 'resize-element') {
      const dx = world.x - drag.startWorldX;
      const dy = world.y - drag.startWorldY;
      const minW = 90;
      const minH = 44;

      let x = drag.origX;
      let y = drag.origY;
      let width = drag.origW;
      let height = drag.origH;

      if (drag.handle === 'se' || drag.handle === 'ne') {
        width = Math.max(minW, drag.origW + dx);
      }
      if (drag.handle === 'sw' || drag.handle === 'nw') {
        width = Math.max(minW, drag.origW - dx);
        x = drag.origX + (drag.origW - width);
      }
      if (drag.handle === 'se' || drag.handle === 'sw') {
        height = Math.max(minH, drag.origH + dy);
      }
      if (drag.handle === 'ne' || drag.handle === 'nw') {
        height = Math.max(minH, drag.origH - dy);
        y = drag.origY + (drag.origH - height);
      }

      onUpdateElement(drag.id, { x, y, width, height }, false);
      return;
    }

    if (drag.type === 'move-arrow-end') {
      if (drag.end === 'start') {
        onUpdateElement(drag.id, { x1: world.x, y1: world.y }, false);
      } else {
        onUpdateElement(drag.id, { x2: world.x, y2: world.y }, false);
      }
    }
  };

  const handleCanvasPointerUp = () => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setIsPanning(false);

    if (drag.type === 'draw-path') {
      const simplified: PathElement = {
        ...drag.element,
        points: simplifyPoints(drag.element.points, 2.2),
      };
      setDraftElement(null);
      onAddElement(simplified, false);
      return;
    }

    if (drag.type === 'draw-shape') {
      const el = drag.element;
      const finalized: ShapeElement =
        el.width < 18 && el.height < 18
          ? { ...el, x: el.x - 90, y: el.y - 55, width: 180, height: 110 }
          : el;
      setDraftElement(null);
      onAddElement(finalized, true);
      onToolChange('select');
      return;
    }

    if (drag.type === 'draw-arrow') {
      const el = drag.element;
      const dist = Math.hypot(el.x2 - el.x1, el.y2 - el.y1);
      const finalized: ArrowElement =
        dist < 14 ? { ...el, x2: el.x1 + 140, y2: el.y1 } : el;
      setDraftElement(null);
      onAddElement(finalized, true);
      onToolChange('select');
    }
  };

  const startMoveHtmlItem = (event: ReactPointerEvent, element: HtmlBoardElement) => {
    if (effectivePan || tool !== 'select') return;
    if (editingId === element.id) return;
    event.stopPropagation();

    const world = screenToWorld(event.clientX, event.clientY, getRect(), viewport);
    onSelect(element.id);
    onEdit(null);
    containerRef.current?.setPointerCapture(event.pointerId);
    dragRef.current = {
      type: 'move-element',
      id: element.id,
      startWorldX: world.x,
      startWorldY: world.y,
      initial: element,
      moved: false,
    };
  };

  const startResizeElement = (
    event: ReactPointerEvent,
    element: HtmlBoardElement | ShapeElement,
    handle: ResizeHandle,
  ) => {
    event.stopPropagation();
    const world = screenToWorld(event.clientX, event.clientY, getRect(), viewport);
    onSnapshotHistory();
    containerRef.current?.setPointerCapture(event.pointerId);
    dragRef.current = {
      type: 'resize-element',
      id: element.id,
      handle,
      startWorldX: world.x,
      startWorldY: world.y,
      origX: element.x,
      origY: element.y,
      origW: element.width,
      origH: element.height,
    };
  };

  const startMoveArrowEnd = (
    event: ReactPointerEvent,
    arrow: ArrowElement,
    end: 'start' | 'end',
  ) => {
    event.stopPropagation();
    onSnapshotHistory();
    containerRef.current?.setPointerCapture(event.pointerId);
    dragRef.current = { type: 'move-arrow-end', id: arrow.id, end };
  };

  const allElements = draftElement ? [...elements, draftElement] : elements;
  const svgElements = allElements
    .filter(
      (el): el is PathElement | ShapeElement | ArrowElement =>
        el.type === 'path' || el.type === 'shape' || el.type === 'arrow',
    )
    .sort((a, b) => a.zIndex - b.zIndex);
  const htmlElements = allElements.filter(
    (el): el is HtmlBoardElement =>
      el.type === 'sticky' ||
      el.type === 'text' ||
      el.type === 'code' ||
      el.type === 'image',
  );

  const selectedElement = selectedId
    ? elements.find((el) => el.id === selectedId) ?? null
    : null;

  const bgStyle = BOARD_BG_STYLES[background.color] ?? BOARD_BG_STYLES.auto;

  // При очень малом масштабе (1%–25%) удваиваем шаг сетки, чтобы узор не сливался в кашу.
  let gridSize = 24 * viewport.zoom;
  while (gridSize < 14) {
    gridSize *= 2;
  }

  const patternImage =
    background.pattern === 'dots'
      ? `radial-gradient(circle, ${bgStyle.patternColor} 1.25px, transparent 1.25px)`
      : background.pattern === 'grid'
        ? `linear-gradient(to right, ${bgStyle.patternColor} 1px, transparent 1px), linear-gradient(to bottom, ${bgStyle.patternColor} 1px, transparent 1px)`
        : undefined;

  // Локально переопределяем --color-text на контрастный, если пользователь выбрал светлый/тёмный фон доски вручную.
  const canvasThemeStyle: Record<string, string | undefined> = {
    backgroundImage: patternImage,
    backgroundSize: patternImage ? `${gridSize}px ${gridSize}px` : undefined,
    backgroundPosition: patternImage ? `${viewport.x}px ${viewport.y}px` : undefined,
  };
  if (background.color === 'white' || background.color === 'cream' || background.color === 'mist') {
    canvasThemeStyle['--color-text'] = '#0f172a';
  } else if (background.color === 'slate' || background.color === 'midnight') {
    canvasThemeStyle['--color-text'] = '#f8fafc';
  }

  const cursorClass = effectivePan
    ? isPanning
      ? 'cursor-grabbing'
      : 'cursor-grab'
    : tool === 'select'
      ? 'cursor-default'
      : tool === 'eraser'
        ? 'cursor-cell'
        : 'cursor-crosshair';

  return (
    <div
      ref={containerRef}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
      onPointerCancel={handleCanvasPointerUp}
      className={cn(
        'relative h-full w-full overflow-hidden touch-none select-none transition-colors duration-200',
        bgStyle.canvasClass,
        cursorClass,
      )}
      style={canvasThemeStyle}
    >
      {/* Мировой слой с единой трансформацией для SVG и HTML */}
      <div
        className="pointer-events-none absolute left-0 top-0 origin-top-left will-change-transform"
        style={{
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        }}
      >
        {/* SVG-слой: перо, маркер, фигуры, стрелки */}
        <svg
          className="pointer-events-none absolute left-0 top-0 overflow-visible"
          width="1"
          height="1"
        >
          <defs>
            {svgElements
              .filter((el): el is ArrowElement => el.type === 'arrow' && el.arrowEnd)
              .map((arrow) => (
                <marker
                  key={arrow.id}
                  id={`wb-arrow-${arrow.id}`}
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={arrow.stroke} />
                </marker>
              ))}
          </defs>

          {svgElements.map((el) => {
            if (el.type === 'path') {
              return (
                <path
                  key={el.id}
                  d={pointsToSvgPath(el.points)}
                  fill="none"
                  stroke={el.stroke}
                  strokeWidth={el.strokeWidth}
                  strokeOpacity={el.opacity}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            }

            if (el.type === 'arrow') {
              return (
                <line
                  key={el.id}
                  x1={el.x1}
                  y1={el.y1}
                  x2={el.x2}
                  y2={el.y2}
                  stroke={el.stroke}
                  strokeWidth={el.strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={el.dashed ? '8 6' : undefined}
                  markerEnd={el.arrowEnd ? `url(#wb-arrow-${el.id})` : undefined}
                />
              );
            }

            // Shape
            const cx = el.x + el.width / 2;
            const cy = el.y + el.height / 2;
            return (
              <g key={el.id}>
                {el.shapeKind === 'ellipse' ? (
                  <ellipse
                    cx={cx}
                    cy={cy}
                    rx={el.width / 2}
                    ry={el.height / 2}
                    fill={el.fill}
                    stroke={el.stroke}
                    strokeWidth={el.strokeWidth}
                  />
                ) : el.shapeKind === 'diamond' ? (
                  <polygon
                    points={`${cx},${el.y} ${el.x + el.width},${cy} ${cx},${el.y + el.height} ${el.x},${cy}`}
                    fill={el.fill}
                    stroke={el.stroke}
                    strokeWidth={el.strokeWidth}
                    strokeLinejoin="round"
                  />
                ) : (
                  <rect
                    x={el.x}
                    y={el.y}
                    width={el.width}
                    height={el.height}
                    rx={el.shapeKind === 'rounded' ? 16 : 2}
                    fill={el.fill}
                    stroke={el.stroke}
                    strokeWidth={el.strokeWidth}
                  />
                )}
              </g>
            );
          })}

          {/* Подсветка выделения для path */}
          {selectedElement?.type === 'path' &&
            (() => {
              const b = getElementBounds(selectedElement);
              return (
                <rect
                  x={b.minX - 6}
                  y={b.minY - 6}
                  width={b.width + 12}
                  height={b.height + 12}
                  rx={8}
                  fill="none"
                  stroke="var(--color-accent)"
                  strokeWidth={1.5 / viewport.zoom}
                  strokeDasharray={`${5 / viewport.zoom} ${4 / viewport.zoom}`}
                />
              );
            })()}
        </svg>

        {/* Подписи и маркеры изменения размера для фигур */}
        {svgElements
          .filter((el): el is ShapeElement => el.type === 'shape')
          .map((shape) => {
            const isSelected = selectedId === shape.id;
            const isEditing = editingId === shape.id;
            return (
              <div
                key={`shape-overlay-${shape.id}`}
                style={{
                  left: shape.x,
                  top: shape.y,
                  width: shape.width,
                  height: shape.height,
                  zIndex: shape.zIndex + 5,
                }}
                onDoubleClick={(e) => {
                  if (tool !== 'select') return;
                  e.stopPropagation();
                  onSelect(shape.id);
                  onEdit(shape.id);
                }}
                className={cn(
                  'absolute flex items-center justify-center p-3 text-center',
                  tool === 'select' && !effectivePan
                    ? 'pointer-events-auto'
                    : 'pointer-events-none',
                  isSelected && 'ring-2 ring-accent ring-offset-2 ring-offset-transparent',
                )}
                onPointerDown={(e) => {
                  if (tool !== 'select' || effectivePan || isEditing) return;
                  e.stopPropagation();
                  const world = screenToWorld(e.clientX, e.clientY, getRect(), viewport);
                  onSelect(shape.id);
                  containerRef.current?.setPointerCapture(e.pointerId);
                  dragRef.current = {
                    type: 'move-element',
                    id: shape.id,
                    startWorldX: world.x,
                    startWorldY: world.y,
                    initial: shape,
                    moved: false,
                  };
                }}
              >
                {isEditing ? (
                  <input
                    autoFocus
                    value={shape.text}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => onUpdateElement(shape.id, { text: e.target.value })}
                    onBlur={() => onEdit(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === 'Escape') onEdit(null);
                    }}
                    placeholder="Подпись..."
                    className="w-full bg-transparent text-center text-[14px] font-medium text-text outline-none"
                  />
                ) : (
                  shape.text && (
                    <span className="pointer-events-none break-words text-[14px] font-medium text-text">
                      {shape.text}
                    </span>
                  )
                )}

                {isSelected && !isEditing && tool === 'select' && (
                  <>
                    {(
                      [
                        ['nw', '-left-1.5 -top-1.5 cursor-nwse-resize'],
                        ['ne', '-right-1.5 -top-1.5 cursor-nesw-resize'],
                        ['sw', '-bottom-1.5 -left-1.5 cursor-nesw-resize'],
                        ['se', '-bottom-1.5 -right-1.5 cursor-nwse-resize'],
                      ] as [ResizeHandle, string][]
                    ).map(([handle, posClass]) => (
                      <div
                        key={handle}
                        onPointerDown={(e) => startResizeElement(e, shape, handle)}
                        className={cn(
                          'absolute z-20 size-3 rounded-full border-2 border-accent bg-surface shadow-sm',
                          posClass,
                        )}
                      />
                    ))}
                  </>
                )}
              </div>
            );
          })}

        {/* Маркеры концов выделенной стрелки */}
        {selectedElement?.type === 'arrow' && tool === 'select' && !effectivePan && (
          <>
            <div
              style={{ left: selectedElement.x1 - 6, top: selectedElement.y1 - 6, zIndex: 999 }}
              onPointerDown={(e) => startMoveArrowEnd(e, selectedElement, 'start')}
              className="pointer-events-auto absolute size-3 cursor-move rounded-full border-2 border-accent bg-surface shadow-sm"
            />
            <div
              style={{ left: selectedElement.x2 - 6, top: selectedElement.y2 - 6, zIndex: 999 }}
              onPointerDown={(e) => startMoveArrowEnd(e, selectedElement, 'end')}
              className="pointer-events-auto absolute size-3 cursor-move rounded-full border-2 border-accent bg-surface shadow-sm"
            />
          </>
        )}

        {/* HTML-слой: стикеры, текстовые блоки, блоки кода */}
        {htmlElements.map((el) => (
          <WhiteboardItem
            key={el.id}
            element={el}
            selected={selectedId === el.id}
            editing={editingId === el.id}
            interactive={tool === 'select' && !effectivePan}
            onPointerDown={startMoveHtmlItem}
            onDoubleClick={(item) => {
              onSelect(item.id);
              onEdit(item.id);
            }}
            onResizePointerDown={startResizeElement}
            onChange={(id, patch) => onUpdateElement(id, patch, false)}
            onFinishEditing={() => onEdit(null)}
          />
        ))}
      </div>
    </div>
  );
}
