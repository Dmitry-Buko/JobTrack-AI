import type { BoardElement, BoardViewport } from '@/types/notes';

export const MIN_ZOOM = 0.01;
export const MAX_ZOOM = 3;

export interface Point {
  x: number;
  y: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(zoom.toFixed(4))));
}

/** Плавный шаг масштабирования (сохраняет пропорциональную градацию от 300% до 1%). */
export function stepZoom(currentZoom: number, direction: 1 | -1): number {
  const factor = direction > 0 ? 1.2 : 1 / 1.2;
  const next = currentZoom * factor;
  // На самых малых масштабах гарантируем изменение минимум на 1%
  const delta = Math.abs(next - currentZoom);
  if (delta < 0.01) {
    return clampZoom(currentZoom + direction * 0.01);
  }
  return clampZoom(next);
}

/** Перевод экранных координат события (clientX, clientY) в мировые координаты холста. */
export function screenToWorld(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, 'left' | 'top'>,
  viewport: BoardViewport,
): Point {
  const localX = clientX - rect.left;
  const localY = clientY - rect.top;
  return {
    x: (localX - viewport.x) / viewport.zoom,
    y: (localY - viewport.y) / viewport.zoom,
  };
}

/** Перевод мировых координат холста в локальные координаты внутри контейнера. */
export function worldToScreen(
  worldX: number,
  worldY: number,
  viewport: BoardViewport,
): Point {
  return {
    x: worldX * viewport.zoom + viewport.x,
    y: worldY * viewport.zoom + viewport.y,
  };
}

/** Масштабирование холста относительно экранной точки (курсора). */
export function zoomAtPoint(
  viewport: BoardViewport,
  nextZoomRaw: number,
  pivotLocalX: number,
  pivotLocalY: number,
): BoardViewport {
  const nextZoom = clampZoom(nextZoomRaw);
  if (nextZoom === viewport.zoom) return viewport;

  const worldX = (pivotLocalX - viewport.x) / viewport.zoom;
  const worldY = (pivotLocalY - viewport.y) / viewport.zoom;

  return {
    x: pivotLocalX - worldX * nextZoom,
    y: pivotLocalY - worldY * nextZoom,
    zoom: nextZoom,
  };
}

/** Прореживание точек штриха пера, чтобы уменьшить объём JSONB без потери плавности. */
export function simplifyPoints(
  points: [number, number][],
  minDistance = 2.5,
): [number, number][] {
  if (points.length <= 2) return points;
  const minSq = minDistance * minDistance;
  const result: [number, number][] = [points[0]];

  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = result[result.length - 1];
    const curr = points[i];
    const dx = curr[0] - prev[0];
    const dy = curr[1] - prev[1];
    if (dx * dx + dy * dy >= minSq) {
      result.push(curr);
    }
  }

  const last = points[points.length - 1];
  const prev = result[result.length - 1];
  if (last[0] !== prev[0] || last[1] !== prev[1]) {
    result.push(last);
  }
  return result;
}

/** Сглаживание массива точек в SVG path через квадратичные кривые Безье. */
export function pointsToSvgPath(points: [number, number][]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const [x, y] = points[0];
    return `M ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + 0.1).toFixed(1)} ${(y + 0.1).toFixed(1)}`;
  }
  if (points.length === 2) {
    return `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)} L ${points[1][0].toFixed(1)} ${points[1][1].toFixed(1)}`;
  }

  let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const midX = (points[i][0] + points[i + 1][0]) / 2;
    const midY = (points[i][1] + points[i + 1][1]) / 2;
    d += ` Q ${points[i][0].toFixed(1)} ${points[i][1].toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
  return d;
}

export function getElementBounds(element: BoardElement): Bounds {
  if (element.type === 'path') {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [x, y] of element.points) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    const pad = element.strokeWidth / 2;
    minX -= pad;
    minY -= pad;
    maxX += pad;
    maxY += pad;
    return {
      minX,
      minY,
      maxX,
      maxY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    };
  }

  if (element.type === 'arrow') {
    const minX = Math.min(element.x1, element.x2);
    const minY = Math.min(element.y1, element.y2);
    const maxX = Math.max(element.x1, element.x2);
    const maxY = Math.max(element.y1, element.y2);
    return {
      minX,
      minY,
      maxX,
      maxY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    };
  }

  return {
    minX: element.x,
    minY: element.y,
    maxX: element.x + element.width,
    maxY: element.y + element.height,
    width: element.width,
    height: element.height,
  };
}

export function getContentBounds(elements: BoardElement[]): Bounds | null {
  if (elements.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const el of elements) {
    const b = getElementBounds(el);
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

/** Подбирает viewport так, чтобы все элементы доски поместились в видимую область. */
export function computeFitViewport(
  elements: BoardElement[],
  canvasWidth: number,
  canvasHeight: number,
  padding = 80,
): BoardViewport {
  const bounds = getContentBounds(elements);
  if (!bounds || canvasWidth <= 0 || canvasHeight <= 0) {
    return { x: 0, y: 0, zoom: 1 };
  }

  const availW = Math.max(100, canvasWidth - padding * 2);
  const availH = Math.max(100, canvasHeight - padding * 2);
  const zoom = clampZoom(Math.min(1.2, availW / bounds.width, availH / bounds.height));
  const centerX = bounds.minX + bounds.width / 2;
  const centerY = bounds.minY + bounds.height / 2;

  return {
    x: canvasWidth / 2 - centerX * zoom,
    y: canvasHeight / 2 - centerY * zoom,
    zoom,
  };
}

export function distanceToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(px - x1, py - y1);
  }
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

/** Проверка попадания точки (в мировых координатах) в элемент — для ластика и выбора. */
export function hitTestElement(
  element: BoardElement,
  worldX: number,
  worldY: number,
  tolerance = 10,
): boolean {
  if (element.type === 'path') {
    const threshold = Math.max(tolerance, element.strokeWidth / 2 + 6);
    if (element.points.length === 1) {
      return Math.hypot(worldX - element.points[0][0], worldY - element.points[0][1]) <= threshold;
    }
    for (let i = 0; i < element.points.length - 1; i += 1) {
      const [x1, y1] = element.points[i];
      const [x2, y2] = element.points[i + 1];
      if (distanceToSegment(worldX, worldY, x1, y1, x2, y2) <= threshold) {
        return true;
      }
    }
    return false;
  }

  if (element.type === 'arrow') {
    const threshold = Math.max(tolerance, element.strokeWidth / 2 + 8);
    return (
      distanceToSegment(worldX, worldY, element.x1, element.y1, element.x2, element.y2) <=
      threshold
    );
  }

  return (
    worldX >= element.x - tolerance &&
    worldX <= element.x + element.width + tolerance &&
    worldY >= element.y - tolerance &&
    worldY <= element.y + element.height + tolerance
  );
}

export function createElementId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `el_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}
