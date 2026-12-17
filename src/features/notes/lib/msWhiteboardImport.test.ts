import { describe, expect, it } from 'vitest';

import { parseMsWhiteboardHtml } from './msWhiteboardImport';

const SAMPLE_HTML = `
<html><body>
<div id="canvasContent">
  <div class="anchor topLeft" data-whiteboard-type="PlainText" style="left: 100px; top: 50px;">
    <div class="textbox" style="max-width: 400px; font-size: 24px;">
      <div class="textBoxCore" style="color: rgb(0, 0, 0);">
        <div data-block="true">HTML Semantics</div>
        <div data-block="true">Flexbox & Grid</div>
      </div>
    </div>
  </div>
  <div class="anchor center" data-whiteboard-type="Shape" style="left: 500px; top: 300px;">
    <svg class="shape" width="100" height="80" aria-label="овальный" aria-describedby="Canvas.Entity.Shapes.Oval">
      <g fill="rgba(153, 201, 239, 1)" stroke="rgba(31, 31, 31, 1)"></g>
    </svg>
    <div data-block="true">Box Model</div>
  </div>
  <div class="anchor center" data-whiteboard-type="AzureImage" style="left: 600px; top: 400px; transform: matrix(2, 0, 0, 2, 0, 0);">
    <div class="imageComponent" style="width: 100px; height: 50px;" aria-label="Схема">
      <img src="data:image/*;base64,iVBORw0KGgo=" />
    </div>
  </div>
  <div class="anchor topLeft" data-whiteboard-type="InkGroup" style="left: 10px; top: 20px;">
    <svg class="inkGroup ink Highlighter">
      <g class="inkStroke" transform="matrix(0.5, 0, 0, 0.5, 0, 0)">
        <path fill="rgba(253,132,45,0.4)" d="M0,0" />
        <polyline class="inkHitTestOverlay" points="0,0 20,10 40,20" />
      </g>
    </svg>
  </div>
</div>
</body></html>
`;

describe('notes/msWhiteboardImport', () => {
  it('parses PlainText, Shape, AzureImage, and InkGroup elements', async () => {
    const result = await parseMsWhiteboardHtml(SAMPLE_HTML, 1, { compressImages: false });

    expect(result.counts).toEqual({
      text: 1,
      sticky: 0,
      shape: 1,
      image: 1,
      ink: 1,
    });
    expect(result.elements).toHaveLength(4);

    const textEl = result.elements.find((e) => e.type === 'text');
    expect(textEl?.type).toBe('text');
    if (textEl?.type === 'text') {
      expect(textEl.text).toBe('HTML Semantics\nFlexbox & Grid');
      expect(textEl.color).toBe(''); // Чёрный нормализуется для поддержки тёмной темы
    }

    const shapeEl = result.elements.find((e) => e.type === 'shape');
    expect(shapeEl?.type).toBe('shape');
    if (shapeEl?.type === 'shape') {
      expect(shapeEl.shapeKind).toBe('ellipse');
      expect(shapeEl.x).toBe(450); // centered: 500 - 100/2
      expect(shapeEl.y).toBe(260); // centered: 300 - 80/2
      expect(shapeEl.text).toBe('Box Model');
    }

    const imgEl = result.elements.find((e) => e.type === 'image');
    expect(imgEl?.type).toBe('image');
    if (imgEl?.type === 'image') {
      expect(imgEl.width).toBe(200); // 100 * scale(2)
      expect(imgEl.height).toBe(100); // 50 * scale(2)
      expect(imgEl.src.startsWith('data:image/png;base64,')).toBe(true);
    }

    const inkEl = result.elements.find((e) => e.type === 'path');
    expect(inkEl?.type).toBe('path');
    if (inkEl?.type === 'path') {
      expect(inkEl.points[0]).toEqual([10, 20]);
      expect(inkEl.opacity).toBeCloseTo(0.4, 2);
    }
  });
});
