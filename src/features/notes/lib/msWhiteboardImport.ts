import type {
  BoardElement,
  ImageElement,
  PathElement,
  ShapeElement,
  ShapeKind,
  StickyColor,
  StickyElement,
  TextElement,
} from '@/types/notes';

import { createElementId, simplifyPoints } from './geometry';
import { extractHtmlFromZip } from './zipReader';

export interface ImportStats {
  elements: BoardElement[];
  counts: {
    text: number;
    sticky: number;
    shape: number;
    image: number;
    ink: number;
  };
}

function parsePx(value: string | null | undefined, fallback = 0): number {
  if (!value) return fallback;
  const match = /-?\d+(?:\.\d+)?/.exec(value);
  return match ? Number.parseFloat(match[0]) : fallback;
}

function parseMatrixScale(transform: string | null | undefined): { sx: number; sy: number } {
  if (!transform) return { sx: 1, sy: 1 };
  const match =
    /matrix\(\s*(-?\d*\.?\d+(?:e[-+]?\d+)?)\s*,\s*[^,]+,\s*[^,]+,\s*(-?\d*\.?\d+(?:e[-+]?\d+)?)/i.exec(
      transform,
    );
  if (!match) return { sx: 1, sy: 1 };
  const sx = Number.parseFloat(match[1]);
  const sy = Number.parseFloat(match[2]);
  return {
    sx: Number.isFinite(sx) && Math.abs(sx) > 0.001 ? Math.abs(sx) : 1,
    sy: Number.isFinite(sy) && Math.abs(sy) > 0.001 ? Math.abs(sy) : 1,
  };
}

function parseMatrixFull(transform: string | null | undefined): {
  a: number;
  d: number;
  e: number;
  f: number;
} {
  if (!transform) return { a: 1, d: 1, e: 0, f: 0 };
  const match =
    /matrix\(\s*(-?\d*\.?\d+(?:e[-+]?\d+)?)\s*,\s*[^,]+,\s*[^,]+,\s*(-?\d*\.?\d+(?:e[-+]?\d+)?)\s*,\s*(-?\d*\.?\d+(?:e[-+]?\d+)?)\s*,\s*(-?\d*\.?\d+(?:e[-+]?\d+)?)/i.exec(
      transform,
    );
  if (!match) return { a: 1, d: 1, e: 0, f: 0 };
  return {
    a: Number.parseFloat(match[1]) || 1,
    d: Number.parseFloat(match[2]) || 1,
    e: Number.parseFloat(match[3]) || 0,
    f: Number.parseFloat(match[4]) || 0,
  };
}

/** Возвращает пустую строку для чёрного текста, чтобы он автоматически адаптировался под тёмную/светлую тему. */
function normalizeTextColor(raw: string | null | undefined): string {
  if (!raw) return '';
  const cleaned = raw.replace(/\s+/g, '').toLowerCase();
  if (
    cleaned === 'rgb(0,0,0)' ||
    cleaned === 'rgba(0,0,0,1)' ||
    cleaned === '#000' ||
    cleaned === '#000000' ||
    cleaned === 'rgb(31,31,31)'
  ) {
    return '';
  }
  return raw.trim();
}

function mapStickyColor(bg: string): StickyColor {
  const lower = bg.toLowerCase();
  if (lower.includes('pink') || lower.includes('244') || lower.includes('255, 200')) return 'pink';
  if (lower.includes('blue') || lower.includes('153, 201') || lower.includes('191, 224')) {
    return 'blue';
  }
  if (lower.includes('green') || lower.includes('183, 234')) return 'green';
  if (lower.includes('purple') || lower.includes('214, 193')) return 'purple';
  if (lower.includes('orange') || lower.includes('255, 212')) return 'orange';
  return 'yellow';
}

function detectShapeKind(ariaLabel: string, ariaDesc: string): ShapeKind {
  const combined = `${ariaLabel} ${ariaDesc}`.toLowerCase();
  if (combined.includes('oval') || combined.includes('овал') || combined.includes('circle')) {
    return 'ellipse';
  }
  if (combined.includes('diamond') || combined.includes('ромб')) {
    return 'diamond';
  }
  if (combined.includes('rounded') || combined.includes('скругл')) {
    return 'rounded';
  }
  return 'rect';
}

function extractDraftText(root: Element): string {
  const blocks = root.querySelectorAll('div[data-block="true"]');
  if (blocks.length > 0) {
    return Array.from(blocks)
      .map((block) => (block.textContent ?? '').replace(/\u00a0/g, ' '))
      .join('\n')
      .trim();
  }
  return (root.textContent ?? '').replace(/\u00a0/g, ' ').trim();
}

function parseRgbaOpacity(colorStr: string | null | undefined): {
  stroke: string;
  opacity: number;
} {
  if (!colorStr) return { stroke: '#007aff', opacity: 1 };
  const rgba = /rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/i.exec(colorStr);
  if (rgba) {
    const [, r, g, b, a] = rgba;
    const alpha = Math.max(0.15, Math.min(1, Number.parseFloat(a) || 1));
    return { stroke: `rgb(${r}, ${g}, ${b})`, opacity: alpha };
  }
  return { stroke: colorStr.trim(), opacity: 1 };
}

/** Сжимает растровое изображение через Canvas до компактного WebP/JPEG для быстрого хранения в Supabase. */
export async function compressImageDataUrl(
  dataUrl: string,
  maxDimension = 1280,
  quality = 0.78,
): Promise<{ src: string; width: number; height: number }> {
  // SVG-стикеры и очень маленькие картинки оставляем без перекодирования
  if (dataUrl.startsWith('data:image/svg+xml') || typeof document === 'undefined') {
    return { src: dataUrl, width: 0, height: 0 };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const origW = img.naturalWidth || 400;
      const origH = img.naturalHeight || 300;
      const scale = Math.min(1, maxDimension / Math.max(origW, origH));
      const targetW = Math.max(1, Math.round(origW * scale));
      const targetH = Math.max(1, Math.round(origH * scale));

      // Если исходник уже компактный (< 80 KB) и не требует ресайза — оставляем
      if (scale === 1 && dataUrl.length < 80_000) {
        resolve({ src: dataUrl, width: origW, height: origH });
        return;
      }

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ src: dataUrl, width: origW, height: origH });
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      let out = canvas.toDataURL('image/webp', quality);
      if (!out.startsWith('data:image/webp')) {
        out = canvas.toDataURL('image/jpeg', quality);
      }
      resolve({
        src: out.length < dataUrl.length ? out : dataUrl,
        width: targetW,
        height: targetH,
      });
    };
    img.onerror = () => resolve({ src: dataUrl, width: 0, height: 0 });
    img.src = dataUrl;
  });
}

/** Парсит HTML-экспорт Microsoft Whiteboard в массив элементов нашей доски. */
export async function parseMsWhiteboardHtml(
  html: string,
  startZIndex = 1,
  options?: { compressImages?: boolean },
): Promise<ImportStats> {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const anchors = doc.querySelectorAll<HTMLElement>('#canvasContent > .anchor[data-whiteboard-type]');

  const elements: BoardElement[] = [];
  const counts = { text: 0, sticky: 0, shape: 0, image: 0, ink: 0 };
  let z = startZIndex;
  const shouldCompress = options?.compressImages ?? true;

  for (const anchor of anchors) {
    const wbType = anchor.getAttribute('data-whiteboard-type') ?? '';
    const isCentered = anchor.classList.contains('center');
    const left = parsePx(anchor.style.left, 0);
    const top = parsePx(anchor.style.top, 0);
    const { sx, sy } = parseMatrixScale(anchor.style.transform);

    if (wbType === 'PlainText') {
      const text = extractDraftText(anchor);
      if (!text) continue;

      const textbox = anchor.querySelector<HTMLElement>('.textbox');
      const core = anchor.querySelector<HTMLElement>('.textBoxCore');
      const rawFontSize = parsePx(textbox?.style.fontSize, 20);
      const fontSize = Math.max(12, Math.min(48, Math.round(rawFontSize * sx)));
      const maxWidth = parsePx(textbox?.style.maxWidth, 420);
      const lines = text.split('\n');
      const longestLine = Math.max(...lines.map((l) => l.length), 10);
      const approxWidth = Math.max(
        180,
        Math.min(maxWidth * sx, longestLine * fontSize * 0.62 + 28),
      );
      const wrappedLines = lines.reduce(
        (acc, line) => acc + Math.max(1, Math.ceil((line.length * fontSize * 0.58) / approxWidth)),
        0,
      );
      const approxHeight = Math.max(48, Math.round(wrappedLines * fontSize * 1.45 + 20));
      const x = isCentered ? left - approxWidth / 2 : left;
      const y = isCentered ? top - approxHeight / 2 : top;

      const el: TextElement = {
        id: createElementId(),
        type: 'text',
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(approxWidth),
        height: approxHeight,
        text,
        fontSize,
        color: normalizeTextColor(core?.style.color),
        zIndex: z++,
      };
      elements.push(el);
      counts.text += 1;
      continue;
    }

    if (wbType === 'Note' || wbType === 'StickyNote') {
      const text = extractDraftText(anchor);
      const width = Math.round(240 * sx);
      const height = Math.round(220 * sy);
      const x = isCentered ? left - width / 2 : left;
      const y = isCentered ? top - height / 2 : top;
      const styleBg = anchor.querySelector<HTMLElement>('[style*="background"]')?.style.backgroundColor ?? '';

      const sticky: StickyElement = {
        id: createElementId(),
        type: 'sticky',
        x: Math.round(x),
        y: Math.round(y),
        width,
        height,
        text,
        color: mapStickyColor(styleBg),
        fontSize: 15,
        zIndex: z++,
      };
      elements.push(sticky);
      counts.sticky += 1;
      continue;
    }

    if (wbType === 'Shape') {
      const svg = anchor.querySelector('svg.shape');
      const g = svg?.querySelector('g');
      const rawW = parsePx(svg?.getAttribute('width'), 120);
      const rawH = parsePx(svg?.getAttribute('height'), 80);
      const width = Math.max(32, Math.round(rawW * sx));
      const height = Math.max(32, Math.round(rawH * sy));
      const x = isCentered ? left - width / 2 : left;
      const y = isCentered ? top - height / 2 : top;
      const fill = g?.getAttribute('fill') || 'rgba(56, 152, 255, 0.18)';
      const stroke = g?.getAttribute('stroke') || '#007aff';
      const ariaLabel = svg?.getAttribute('aria-label') ?? '';
      const ariaDesc = svg?.getAttribute('aria-describedby') ?? '';
      const text = extractDraftText(anchor);

      const shape: ShapeElement = {
        id: createElementId(),
        type: 'shape',
        shapeKind: detectShapeKind(ariaLabel, ariaDesc),
        x: Math.round(x),
        y: Math.round(y),
        width,
        height,
        fill,
        stroke,
        strokeWidth: 2,
        text,
        zIndex: z++,
      };
      elements.push(shape);
      counts.shape += 1;
      continue;
    }

    if (wbType === 'AzureImage' || wbType === 'ReactionStickers') {
      const img = anchor.querySelector<HTMLImageElement>('img[src]');
      const rawSrc = img?.getAttribute('src');
      if (!rawSrc || !rawSrc.startsWith('data:image')) continue;

      const comp = anchor.querySelector<HTMLElement>('.imageComponent');
      const rawW = parsePx(comp?.style.width, wbType === 'ReactionStickers' ? 64 : 360);
      const rawH = parsePx(comp?.style.height, wbType === 'ReactionStickers' ? 64 : 260);
      const width = Math.max(24, Math.round(rawW * sx));
      const height = Math.max(24, Math.round(rawH * sy));
      const x = isCentered ? left - width / 2 : left;
      const y = isCentered ? top - height / 2 : top;

      // Фиксим нестандартный MIME `data:image/*;base64,` на `data:image/png;base64,`
      const normalizedSrc = rawSrc.replace(/^data:image\/\*;base64,/i, 'data:image/png;base64,');
      const finalSrc = shouldCompress
        ? (await compressImageDataUrl(normalizedSrc)).src
        : normalizedSrc;

      const imageEl: ImageElement = {
        id: createElementId(),
        type: 'image',
        x: Math.round(x),
        y: Math.round(y),
        width,
        height,
        src: finalSrc,
        alt: comp?.getAttribute('aria-label') ?? undefined,
        zIndex: z++,
      };
      elements.push(imageEl);
      counts.image += 1;
      continue;
    }

    if (wbType === 'InkGroup') {
      const svg = anchor.querySelector('svg.inkGroup');
      const isHighlighter = svg?.classList.contains('Highlighter') ?? false;
      const strokeGroups = anchor.querySelectorAll('g.inkStroke');

      for (const group of strokeGroups) {
        const poly = group.querySelector('polyline[points]');
        const pointsAttr = poly?.getAttribute('points')?.trim();
        if (!pointsAttr) continue;

        const { a, d, e, f } = parseMatrixFull(group.getAttribute('transform'));
        const rawPoints: [number, number][] = [];
        for (const pair of pointsAttr.split(/\s+/)) {
          const [pxStr, pyStr] = pair.split(',');
          const px = Number.parseFloat(pxStr);
          const py = Number.parseFloat(pyStr);
          if (Number.isFinite(px) && Number.isFinite(py)) {
            const worldX = left + (px * a + e) * sx;
            const worldY = top + (py * d + f) * sy;
            rawPoints.push([Number(worldX.toFixed(1)), Number(worldY.toFixed(1))]);
          }
        }
        if (rawPoints.length === 0) continue;

        const pathEl = group.querySelector('path[fill]');
        const { stroke, opacity } = parseRgbaOpacity(pathEl?.getAttribute('fill'));

        const ink: PathElement = {
          id: createElementId(),
          type: 'path',
          points: simplifyPoints(rawPoints, 3),
          stroke,
          strokeWidth: isHighlighter ? 18 : 3.5,
          opacity: isHighlighter ? Math.min(opacity, 0.42) : opacity,
          zIndex: z++,
        };
        elements.push(ink);
        counts.ink += 1;
      }
    }
  }

  return { elements, counts };
}

/** Импортирует файл (.zip или .html) из Microsoft Whiteboard. */
export async function importMsWhiteboardFile(
  file: File,
  startZIndex = 1,
): Promise<ImportStats> {
  const name = file.name.toLowerCase();
  let html: string | null = null;

  if (name.endsWith('.zip')) {
    const buffer = await file.arrayBuffer();
    html = await extractHtmlFromZip(buffer);
    if (!html) {
      throw new Error('В ZIP-архиве не найден HTML-файл доски Microsoft Whiteboard');
    }
  } else if (name.endsWith('.html') || name.endsWith('.htm')) {
    html = await file.text();
  } else {
    throw new Error('Поддерживаются файлы .zip и .html из Microsoft Whiteboard');
  }

  return parseMsWhiteboardHtml(html, startZIndex, { compressImages: true });
}

/** Конвертирует файл изображения в сжатый ImageElement для размещения на доске. */
export async function fileToImageElement(
  file: File,
  centerX: number,
  centerY: number,
  zIndex: number,
): Promise<ImageElement> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Не удалось прочитать файл изображения'));
    reader.readAsDataURL(file);
  });

  const compressed = await compressImageDataUrl(dataUrl);
  const maxInitialW = 460;
  const naturalW = compressed.width || 400;
  const naturalH = compressed.height || 300;
  const scale = Math.min(1, maxInitialW / naturalW);
  const width = Math.max(80, Math.round(naturalW * scale));
  const height = Math.max(60, Math.round(naturalH * scale));

  return {
    id: createElementId(),
    type: 'image',
    x: Math.round(centerX - width / 2),
    y: Math.round(centerY - height / 2),
    width,
    height,
    src: compressed.src,
    alt: file.name,
    zIndex,
  };
}
