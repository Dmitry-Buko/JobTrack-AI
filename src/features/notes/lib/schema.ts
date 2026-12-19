import { z } from 'zod';

import {
  BOARD_ACCENT_COLORS,
  BOARD_BG_COLORS,
  BOARD_BG_PATTERNS,
  CODE_LANGUAGES,
  SHAPE_KINDS,
  STICKY_COLORS,
  type BoardContent,
} from '@/types/notes';

import { EMPTY_BOARD_CONTENT } from './presets';

const pointSchema = z.tuple([z.number().finite(), z.number().finite()]);

const stickyElementSchema = z.object({
  id: z.string().min(1),
  type: z.literal('sticky'),
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().positive(),
  height: z.number().positive(),
  text: z.string(),
  color: z.enum(STICKY_COLORS),
  fontSize: z.number().positive().optional(),
  zIndex: z.number().finite(),
});

const textElementSchema = z.object({
  id: z.string().min(1),
  type: z.literal('text'),
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().positive(),
  height: z.number().positive(),
  text: z.string(),
  fontSize: z.number().positive(),
  color: z.string(),
  zIndex: z.number().finite(),
});

const codeElementSchema = z.object({
  id: z.string().min(1),
  type: z.literal('code'),
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().positive(),
  height: z.number().positive(),
  title: z.string(),
  language: z.enum(CODE_LANGUAGES),
  code: z.string(),
  zIndex: z.number().finite(),
});

const shapeElementSchema = z.object({
  id: z.string().min(1),
  type: z.literal('shape'),
  shapeKind: z.enum(SHAPE_KINDS),
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().positive(),
  height: z.number().positive(),
  fill: z.string(),
  stroke: z.string(),
  strokeWidth: z.number().positive(),
  text: z.string(),
  zIndex: z.number().finite(),
});

const arrowElementSchema = z.object({
  id: z.string().min(1),
  type: z.literal('arrow'),
  x1: z.number().finite(),
  y1: z.number().finite(),
  x2: z.number().finite(),
  y2: z.number().finite(),
  stroke: z.string(),
  strokeWidth: z.number().positive(),
  arrowEnd: z.boolean(),
  dashed: z.boolean().optional(),
  zIndex: z.number().finite(),
});

const pathElementSchema = z.object({
  id: z.string().min(1),
  type: z.literal('path'),
  points: z.array(pointSchema).min(1),
  stroke: z.string(),
  strokeWidth: z.number().positive(),
  opacity: z.number().min(0.05).max(1),
  zIndex: z.number().finite(),
});

const imageElementSchema = z.object({
  id: z.string().min(1),
  type: z.literal('image'),
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().positive(),
  height: z.number().positive(),
  src: z.string().min(1),
  alt: z.string().optional(),
  zIndex: z.number().finite(),
});

export const boardElementSchema = z.discriminatedUnion('type', [
  stickyElementSchema,
  textElementSchema,
  codeElementSchema,
  shapeElementSchema,
  arrowElementSchema,
  pathElementSchema,
  imageElementSchema,
]);

export const boardViewportSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  zoom: z.number().min(0.01).max(5),
});

export const boardBackgroundSchema = z.object({
  color: z.enum(BOARD_BG_COLORS),
  pattern: z.enum(BOARD_BG_PATTERNS),
});

export const boardContentSchema = z.object({
  version: z.literal(1),
  elements: z.array(boardElementSchema),
  viewport: boardViewportSchema,
  background: boardBackgroundSchema.optional(),
});

export const boardFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Введите название доски')
    .max(120, 'Название не должно превышать 120 символов'),
  description: z
    .string()
    .trim()
    .max(240, 'Описание не должно превышать 240 символов')
    .optional()
    .default(''),
  color: z.enum(BOARD_ACCENT_COLORS),
});

export type BoardFormValues = z.infer<typeof boardFormSchema>;

/** Безопасный разбор JSONB-содержимого доски с fallback к пустому состоянию. */
export function parseBoardContent(raw: unknown): BoardContent {
  const parsed = boardContentSchema.safeParse(raw);
  if (parsed.success) {
    return parsed.data;
  }
  return {
    ...EMPTY_BOARD_CONTENT,
    elements: [],
    viewport: { ...EMPTY_BOARD_CONTENT.viewport },
  };
}
