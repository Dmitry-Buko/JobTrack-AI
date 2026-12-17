import type { BoardElement } from '@/types/notes';

import { getContentBounds, pointsToSvgPath } from '../lib/geometry';
import { STICKY_COLOR_STYLES } from '../lib/presets';

interface BoardPreviewSvgProps {
  elements: BoardElement[];
  accentDot: string;
}

/** Мини-превью содержимого доски для карточки в галерее тем. */
export function BoardPreviewSvg({ elements, accentDot }: BoardPreviewSvgProps) {
  if (elements.length === 0) {
    return (
      <div className="relative flex h-28 w-full items-center justify-center overflow-hidden rounded-2xl border border-separator/50 bg-surface-muted/45">
        <div
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
        <span className="relative rounded-full bg-surface/80 px-3 py-1 text-[12px] font-medium text-muted backdrop-blur-sm">
          Пустая доска
        </span>
      </div>
    );
  }

  const bounds = getContentBounds(elements);
  const pad = 32;
  const minX = (bounds?.minX ?? 0) - pad;
  const minY = (bounds?.minY ?? 0) - pad;
  const width = Math.max(220, (bounds?.width ?? 220) + pad * 2);
  const height = Math.max(120, (bounds?.height ?? 120) + pad * 2);

  const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex).slice(-60);

  return (
    <div className="relative h-28 w-full overflow-hidden rounded-2xl border border-separator/50 bg-surface-muted/45">
      <svg
        viewBox={`${minX} ${minY} ${width} ${height}`}
        className="h-full w-full"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden
      >
        {sorted.map((el) => {
          if (el.type === 'path') {
            return (
              <path
                key={el.id}
                d={pointsToSvgPath(el.points)}
                fill="none"
                stroke={el.stroke}
                strokeWidth={Math.max(el.strokeWidth, 3)}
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
                strokeWidth={Math.max(el.strokeWidth, 3)}
                strokeLinecap="round"
              />
            );
          }
          if (el.type === 'shape') {
            if (el.shapeKind === 'ellipse') {
              return (
                <ellipse
                  key={el.id}
                  cx={el.x + el.width / 2}
                  cy={el.y + el.height / 2}
                  rx={el.width / 2}
                  ry={el.height / 2}
                  fill={el.fill}
                  stroke={el.stroke}
                  strokeWidth={Math.max(el.strokeWidth, 2)}
                />
              );
            }
            return (
              <rect
                key={el.id}
                x={el.x}
                y={el.y}
                width={el.width}
                height={el.height}
                rx={el.shapeKind === 'rounded' ? 12 : 2}
                fill={el.fill}
                stroke={el.stroke}
                strokeWidth={Math.max(el.strokeWidth, 2)}
              />
            );
          }
          if (el.type === 'sticky') {
            const style = STICKY_COLOR_STYLES[el.color];
            return (
              <rect
                key={el.id}
                x={el.x}
                y={el.y}
                width={el.width}
                height={el.height}
                rx={12}
                fill={style.exportBg}
                stroke={style.exportBorder}
                strokeWidth={2}
              />
            );
          }
          if (el.type === 'code') {
            return (
              <rect
                key={el.id}
                x={el.x}
                y={el.y}
                width={el.width}
                height={el.height}
                rx={12}
                fill="#0f172a"
                stroke={accentDot}
                strokeWidth={2}
              />
            );
          }
          if (el.type === 'image') {
            return (
              <rect
                key={el.id}
                x={el.x}
                y={el.y}
                width={el.width}
                height={el.height}
                rx={10}
                fill="#e2e8f0"
                stroke={accentDot}
                strokeOpacity={0.6}
                strokeWidth={2}
              />
            );
          }
          return (
            <rect
              key={el.id}
              x={el.x}
              y={el.y}
              width={el.width}
              height={Math.max(24, el.height)}
              rx={6}
              fill={accentDot}
              fillOpacity={0.22}
            />
          );
        })}
      </svg>
    </div>
  );
}
