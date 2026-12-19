import { describe, expect, it } from 'vitest';

import type { BoardElement } from '@/types/notes';

import {
  clampZoom,
  computeFitViewport,
  getContentBounds,
  hitTestElement,
  pointsToSvgPath,
  screenToWorld,
  simplifyPoints,
  stepZoom,
  worldToScreen,
  zoomAtPoint,
} from './geometry';

describe('notes/geometry', () => {
  it('converts screen <-> world coordinates accurately', () => {
    const viewport = { x: 100, y: 50, zoom: 2 };
    const rect = { left: 20, top: 10 };

    const world = screenToWorld(220, 160, rect, viewport);
    expect(world).toEqual({ x: 50, y: 50 });

    const screen = worldToScreen(world.x, world.y, viewport);
    expect(screen).toEqual({ x: 200, y: 150 });
  });

  it('zooms around pivot point without shifting world point under cursor', () => {
    const viewport = { x: 40, y: -20, zoom: 1 };
    const pivotX = 300;
    const pivotY = 200;

    const before = screenToWorld(pivotX, pivotY, { left: 0, top: 0 }, viewport);
    const zoomed = zoomAtPoint(viewport, 2, pivotX, pivotY);
    const after = screenToWorld(pivotX, pivotY, { left: 0, top: 0 }, zoomed);

    expect(zoomed.zoom).toBe(2);
    expect(after.x).toBeCloseTo(before.x, 5);
    expect(after.y).toBeCloseTo(before.y, 5);
  });

  it('clamps zoom to [0.01, 3] and steps smoothly down to 1%', () => {
    expect(clampZoom(0.001)).toBe(0.01);
    expect(clampZoom(0.05)).toBe(0.05);
    expect(clampZoom(10)).toBe(3);
    expect(clampZoom(1.5)).toBe(1.5);

    let z = 0.25;
    for (let i = 0; i < 30; i += 1) {
      z = stepZoom(z, -1);
    }
    expect(z).toBe(0.01);
    expect(stepZoom(0.01, 1)).toBe(0.02);
  });

  it('simplifies dense freehand strokes while keeping endpoints', () => {
    const points: [number, number][] = [
      [0, 0],
      [0.5, 0.5],
      [1, 1],
      [10, 0],
      [10.2, 0.1],
      [20, 0],
    ];
    const simplified = simplifyPoints(points, 3);
    expect(simplified[0]).toEqual([0, 0]);
    expect(simplified[simplified.length - 1]).toEqual([20, 0]);
    expect(simplified.length).toBeLessThan(points.length);
  });

  it('builds SVG path string from points', () => {
    expect(pointsToSvgPath([])).toBe('');
    expect(pointsToSvgPath([[10, 20]])).toContain('M 10.0 20.0');
    expect(
      pointsToSvgPath([
        [0, 0],
        [10, 10],
        [20, 0],
      ]),
    ).toContain('Q 10.0 10.0');
  });

  it('computes content bounds and fits viewport', () => {
    const elements: BoardElement[] = [
      {
        id: '1',
        type: 'sticky',
        x: 100,
        y: 100,
        width: 200,
        height: 150,
        text: 'JS',
        color: 'yellow',
        zIndex: 1,
      },
      {
        id: '2',
        type: 'arrow',
        x1: 300,
        y1: 200,
        x2: 500,
        y2: 400,
        stroke: '#007aff',
        strokeWidth: 3,
        arrowEnd: true,
        zIndex: 2,
      },
    ];

    const bounds = getContentBounds(elements);
    expect(bounds).toEqual({
      minX: 100,
      minY: 100,
      maxX: 500,
      maxY: 400,
      width: 400,
      height: 300,
    });

    const fit = computeFitViewport(elements, 1000, 700);
    expect(fit.zoom).toBeGreaterThanOrEqual(0.25);
    expect(fit.zoom).toBeLessThanOrEqual(1.2);
  });

  it('hit-tests path and arrow elements accurately', () => {
    const arrow: BoardElement = {
      id: 'a1',
      type: 'arrow',
      x1: 0,
      y1: 0,
      x2: 100,
      y2: 0,
      stroke: '#000',
      strokeWidth: 3,
      arrowEnd: true,
      zIndex: 1,
    };

    expect(hitTestElement(arrow, 50, 4, 8)).toBe(true);
    expect(hitTestElement(arrow, 50, 40, 8)).toBe(false);
  });
});
