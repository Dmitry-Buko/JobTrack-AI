import type { BoardBackground, BoardElement } from '@/types/notes';

import { getContentBounds, pointsToSvgPath } from './geometry';
import { BOARD_BG_STYLES, DEFAULT_BOARD_BACKGROUND, STICKY_COLOR_STYLES } from './presets';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderMultilineText(
  text: string,
  x: number,
  y: number,
  fontSize: number,
  fill: string,
  fontFamily = 'Inter, system-ui, sans-serif',
): string {
  const lines = text.split('\n').slice(0, 30);
  const lineHeight = fontSize * 1.4;
  return lines
    .map(
      (line, idx) =>
        `<text x="${x}" y="${y + fontSize + idx * lineHeight}" font-size="${fontSize}" font-family="${fontFamily}" fill="${fill}">${escapeXml(line || ' ')}</text>`,
    )
    .join('');
}

/** Генерирует автономный SVG-документ из всех элементов доски. */
export function buildBoardSvg(
  elements: BoardElement[],
  isDark: boolean,
  background: BoardBackground = DEFAULT_BOARD_BACKGROUND,
): string {
  const bounds = getContentBounds(elements);
  const pad = 48;
  const minX = bounds ? bounds.minX - pad : 0;
  const minY = bounds ? bounds.minY - pad : 0;
  const width = bounds ? Math.ceil(bounds.width + pad * 2) : 800;
  const height = bounds ? Math.ceil(bounds.height + pad * 2) : 500;
  const bgStyle = BOARD_BG_STYLES[background.color] ?? BOARD_BG_STYLES.auto;
  const bg = isDark ? bgStyle.exportBgDark : bgStyle.exportBgLight;
  const isDarkSurface =
    background.color === 'slate' ||
    background.color === 'midnight' ||
    (background.color === 'auto' && isDark);
  const defaultText = isDarkSurface ? '#f8fafc' : '#0f172a';

  const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex);
  const parts: string[] = [];

  for (const el of sorted) {
    if (el.type === 'path') {
      const d = pointsToSvgPath(el.points);
      parts.push(
        `<path d="${d}" fill="none" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" stroke-opacity="${el.opacity}" stroke-linecap="round" stroke-linejoin="round" />`,
      );
    } else if (el.type === 'arrow') {
      const dash = el.dashed ? ' stroke-dasharray="8 6"' : '';
      const marker = el.arrowEnd ? ` marker-end="url(#arrow-${el.id})"` : '';
      parts.push(
        `<defs><marker id="arrow-${el.id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${escapeXml(el.stroke)}" /></marker></defs>` +
          `<line x1="${el.x1}" y1="${el.y1}" x2="${el.x2}" y2="${el.y2}" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" stroke-linecap="round"${dash}${marker} />`,
      );
    } else if (el.type === 'shape') {
      let shapeSvg = '';
      if (el.shapeKind === 'ellipse') {
        shapeSvg = `<ellipse cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" rx="${el.width / 2}" ry="${el.height / 2}" fill="${escapeXml(el.fill)}" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" />`;
      } else if (el.shapeKind === 'diamond') {
        const cx = el.x + el.width / 2;
        const cy = el.y + el.height / 2;
        const pts = `${cx},${el.y} ${el.x + el.width},${cy} ${cx},${el.y + el.height} ${el.x},${cy}`;
        shapeSvg = `<polygon points="${pts}" fill="${escapeXml(el.fill)}" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" stroke-linejoin="round" />`;
      } else {
        const rx = el.shapeKind === 'rounded' ? 16 : 2;
        shapeSvg = `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${rx}" fill="${escapeXml(el.fill)}" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" />`;
      }
      const label = el.text
        ? `<text x="${el.x + el.width / 2}" y="${el.y + el.height / 2 + 5}" text-anchor="middle" font-size="14" font-family="Inter, system-ui, sans-serif" fill="${defaultText}">${escapeXml(el.text)}</text>`
        : '';
      parts.push(shapeSvg + label);
    } else if (el.type === 'sticky') {
      const style = STICKY_COLOR_STYLES[el.color];
      parts.push(
        `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="14" fill="${style.exportBg}" stroke="${style.exportBorder}" stroke-width="1.5" />` +
          renderMultilineText(el.text, el.x + 14, el.y + 14, el.fontSize ?? 14, '#1e293b'),
      );
    } else if (el.type === 'text') {
      parts.push(
        renderMultilineText(
          el.text,
          el.x + 6,
          el.y + 6,
          el.fontSize,
          el.color || defaultText,
        ),
      );
    } else if (el.type === 'code') {
      parts.push(
        `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="14" fill="#0f172a" stroke="#334155" stroke-width="1.5" />` +
          `<text x="${el.x + 14}" y="${el.y + 24}" font-size="12" font-weight="600" font-family="Inter, system-ui, sans-serif" fill="#94a3b8">${escapeXml(el.title || el.language.toUpperCase())}</text>` +
          renderMultilineText(el.code, el.x + 14, el.y + 38, 12.5, '#e2e8f0', 'ui-monospace, SFMono-Regular, monospace'),
      );
    } else if (el.type === 'image') {
      parts.push(
        `<image href="${escapeXml(el.src)}" x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" preserveAspectRatio="xMidYMid meet" />`,
      );
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" width="${width}" height="${height}">
  <rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="${bg}" />
  ${parts.join('\n  ')}
</svg>`;
}

export function downloadBoardSvg(
  title: string,
  elements: BoardElement[],
  isDark: boolean,
  background?: BoardBackground,
): void {
  const svg = buildBoardSvg(elements, isDark, background);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const safeName = title
    .trim()
    .toLowerCase()
    .replace(/[^a-zа-яё0-9_-]+/gi, '-')
    .replace(/^-+|-+$/g, '');
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName || 'whiteboard'}.svg`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
