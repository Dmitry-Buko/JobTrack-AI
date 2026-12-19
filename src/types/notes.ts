export const BOARD_ACCENT_COLORS = [
  'yellow',
  'blue',
  'cyan',
  'purple',
  'orange',
  'emerald',
  'indigo',
  'rose',
  'slate',
] as const;
export type BoardAccentColor = (typeof BOARD_ACCENT_COLORS)[number];

export const STICKY_COLORS = [
  'yellow',
  'pink',
  'blue',
  'green',
  'purple',
  'orange',
] as const;
export type StickyColor = (typeof STICKY_COLORS)[number];

export const CODE_LANGUAGES = [
  'js',
  'ts',
  'tsx',
  'css',
  'html',
  'json',
  'sql',
  'plain',
] as const;
export type CodeLanguage = (typeof CODE_LANGUAGES)[number];

export const SHAPE_KINDS = ['rect', 'rounded', 'ellipse', 'diamond'] as const;
export type ShapeKind = (typeof SHAPE_KINDS)[number];

export const BOARD_BG_COLORS = [
  'auto',
  'white',
  'cream',
  'mist',
  'slate',
  'midnight',
] as const;
export type BoardBgColor = (typeof BOARD_BG_COLORS)[number];

export const BOARD_BG_PATTERNS = ['dots', 'grid', 'none'] as const;
export type BoardBgPattern = (typeof BOARD_BG_PATTERNS)[number];

export interface BoardBackground {
  color: BoardBgColor;
  pattern: BoardBgPattern;
}

export type BoardTool =
  | 'select'
  | 'hand'
  | 'pen'
  | 'highlighter'
  | 'eraser'
  | 'sticky'
  | 'text'
  | 'code'
  | 'shape'
  | 'arrow';

export interface BaseBoardElement {
  id: string;
  zIndex: number;
}

export interface StickyElement extends BaseBoardElement {
  type: 'sticky';
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  color: StickyColor;
  fontSize?: number;
}

export interface TextElement extends BaseBoardElement {
  type: 'text';
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  fontSize: number;
  color: string;
}

export interface CodeElement extends BaseBoardElement {
  type: 'code';
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  language: CodeLanguage;
  code: string;
}

export interface ShapeElement extends BaseBoardElement {
  type: 'shape';
  shapeKind: ShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  text: string;
}

export interface ArrowElement extends BaseBoardElement {
  type: 'arrow';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke: string;
  strokeWidth: number;
  arrowEnd: boolean;
  dashed?: boolean;
}

export interface PathElement extends BaseBoardElement {
  type: 'path';
  points: [number, number][];
  stroke: string;
  strokeWidth: number;
  opacity: number;
}

export interface ImageElement extends BaseBoardElement {
  type: 'image';
  x: number;
  y: number;
  width: number;
  height: number;
  src: string;
  alt?: string;
}

export type BoardElement =
  | StickyElement
  | TextElement
  | CodeElement
  | ShapeElement
  | ArrowElement
  | PathElement
  | ImageElement;

export interface BoardViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface BoardContent {
  version: 1;
  elements: BoardElement[];
  viewport: BoardViewport;
  background?: BoardBackground;
}

export interface NoteBoard {
  id: string;
  user_id: string;
  slug: string | null;
  title: string;
  description: string | null;
  color: BoardAccentColor;
  is_preset: boolean;
  content: BoardContent;
  created_at: string;
  updated_at: string;
}

export interface NoteBoardInsert {
  slug?: string | null;
  title: string;
  description?: string | null;
  color: BoardAccentColor;
  is_preset?: boolean;
  content?: BoardContent;
}

export interface NoteBoardMetaUpdate {
  title?: string;
  description?: string | null;
  color?: BoardAccentColor;
}
