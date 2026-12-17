import { describe, expect, it } from 'vitest';

import { EMPTY_BOARD_CONTENT } from './presets';
import { boardFormSchema, parseBoardContent } from './schema';

describe('notes/schema', () => {
  it('parses valid board content', () => {
    const raw = {
      version: 1,
      viewport: { x: 10, y: -20, zoom: 1.25 },
      elements: [
        {
          id: 's1',
          type: 'sticky',
          x: 10,
          y: 20,
          width: 200,
          height: 150,
          text: 'Closure',
          color: 'yellow',
          zIndex: 1,
        },
        {
          id: 'p1',
          type: 'path',
          points: [
            [0, 0],
            [15, 25],
          ],
          stroke: '#007aff',
          strokeWidth: 4,
          opacity: 1,
          zIndex: 2,
        },
      ],
    };

    const parsed = parseBoardContent(raw);
    expect(parsed.elements).toHaveLength(2);
    expect(parsed.viewport.zoom).toBe(1.25);
  });

  it('falls back to empty board content when data is invalid', () => {
    expect(parseBoardContent(null)).toEqual(EMPTY_BOARD_CONTENT);
    expect(parseBoardContent({ version: 2, elements: 'bad' })).toEqual(EMPTY_BOARD_CONTENT);
  });

  it('validates board creation form values', () => {
    expect(
      boardFormSchema.safeParse({ title: '  System Design  ', description: '', color: 'blue' })
        .success,
    ).toBe(true);
    expect(
      boardFormSchema.safeParse({ title: '   ', description: '', color: 'blue' }).success,
    ).toBe(false);
  });
});
