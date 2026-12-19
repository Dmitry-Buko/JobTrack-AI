import type {
  BoardAccentColor,
  BoardBackground,
  BoardBgColor,
  BoardBgPattern,
  BoardContent,
  CodeLanguage,
  ShapeKind,
  StickyColor,
} from '@/types/notes';

export interface PresetBoardTopic {
  slug: string;
  title: string;
  badge: string;
  description: string;
  color: BoardAccentColor;
}

/** Предустановленные темы досок, синхронизированные с разделами тренажёра. */
export const PRESET_BOARD_TOPICS: PresetBoardTopic[] = [
  {
    slug: 'javascript',
    title: 'JavaScript',
    badge: 'JS',
    description: 'Замыкания, Event Loop, прототипы, промисы и асинхронность',
    color: 'yellow',
  },
  {
    slug: 'typescript',
    title: 'TypeScript',
    badge: 'TS',
    description: 'Дженерики, utility types, type guards, narrowing и infer',
    color: 'blue',
  },
  {
    slug: 'react',
    title: 'React',
    badge: 'React',
    description: 'Хуки, жизненный цикл, рендеринг, мемоизация и архитектура',
    color: 'cyan',
  },
  {
    slug: 'redux_toolkit',
    title: 'Redux Toolkit',
    badge: 'RTK',
    description: 'Slices, createAsyncThunk, селекторы и RTK Query кэш',
    color: 'purple',
  },
  {
    slug: 'html_css',
    title: 'HTML & CSS',
    badge: 'CSS',
    description: 'Семантика, Flexbox, Grid, каскад, специфичность и адаптив',
    color: 'orange',
  },
  {
    slug: 'browser_apis',
    title: 'Браузерные API',
    badge: 'Web',
    description: 'DOM, Storage, Observers, Workers, безопасность и CORS',
    color: 'emerald',
  },
  {
    slug: 'networking',
    title: 'Сеть и HTTP',
    badge: 'HTTP',
    description: 'REST, заголовки, JWT/OAuth, кэширование, WebSocket и SSE',
    color: 'indigo',
  },
];

export const EMPTY_BOARD_CONTENT: BoardContent = {
  version: 1,
  elements: [],
  viewport: { x: 0, y: 0, zoom: 1 },
};

export interface BoardAccentStyle {
  label: string;
  badgeBg: string;
  badgeText: string;
  dot: string;
  ring: string;
}

export const BOARD_ACCENT_STYLES: Record<BoardAccentColor, BoardAccentStyle> = {
  yellow: {
    label: 'Жёлтый',
    badgeBg: 'bg-amber-400/20 dark:bg-amber-400/20',
    badgeText: 'text-amber-700 dark:text-amber-300',
    dot: '#eab308',
    ring: 'ring-amber-400/50',
  },
  blue: {
    label: 'Синий',
    badgeBg: 'bg-blue-500/18 dark:bg-blue-400/20',
    badgeText: 'text-blue-700 dark:text-blue-300',
    dot: '#3b82f6',
    ring: 'ring-blue-500/50',
  },
  cyan: {
    label: 'Голубой',
    badgeBg: 'bg-cyan-500/18 dark:bg-cyan-400/20',
    badgeText: 'text-cyan-700 dark:text-cyan-300',
    dot: '#06b6d4',
    ring: 'ring-cyan-500/50',
  },
  purple: {
    label: 'Фиолетовый',
    badgeBg: 'bg-purple-500/18 dark:bg-purple-400/20',
    badgeText: 'text-purple-700 dark:text-purple-300',
    dot: '#a855f7',
    ring: 'ring-purple-500/50',
  },
  orange: {
    label: 'Оранжевый',
    badgeBg: 'bg-orange-500/18 dark:bg-orange-400/20',
    badgeText: 'text-orange-700 dark:text-orange-300',
    dot: '#f97316',
    ring: 'ring-orange-500/50',
  },
  emerald: {
    label: 'Изумрудный',
    badgeBg: 'bg-emerald-500/18 dark:bg-emerald-400/20',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    dot: '#10b981',
    ring: 'ring-emerald-500/50',
  },
  indigo: {
    label: 'Индиго',
    badgeBg: 'bg-indigo-500/18 dark:bg-indigo-400/20',
    badgeText: 'text-indigo-700 dark:text-indigo-300',
    dot: '#6366f1',
    ring: 'ring-indigo-500/50',
  },
  rose: {
    label: 'Розовый',
    badgeBg: 'bg-rose-500/18 dark:bg-rose-400/20',
    badgeText: 'text-rose-700 dark:text-rose-300',
    dot: '#f43f5e',
    ring: 'ring-rose-500/50',
  },
  slate: {
    label: 'Графитовый',
    badgeBg: 'bg-slate-500/18 dark:bg-slate-400/20',
    badgeText: 'text-slate-700 dark:text-slate-300',
    dot: '#64748b',
    ring: 'ring-slate-500/50',
  },
};

export interface StickyColorStyle {
  label: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  swatch: string;
  exportBg: string;
  exportBorder: string;
}

export const STICKY_COLOR_STYLES: Record<StickyColor, StickyColorStyle> = {
  yellow: {
    label: 'Жёлтый',
    bgClass: 'bg-[#fef3a6] dark:bg-[#423815]',
    borderClass: 'border-[#ecd862] dark:border-[#6e5c1f]',
    textClass: 'text-[#3b2f06] dark:text-[#fef3c7]',
    swatch: '#fde047',
    exportBg: '#fef3a6',
    exportBorder: '#ecd862',
  },
  pink: {
    label: 'Розовый',
    bgClass: 'bg-[#ffd6e7] dark:bg-[#4a1c31]',
    borderClass: 'border-[#f5a8c8] dark:border-[#7a2e52]',
    textClass: 'text-[#4a102a] dark:text-[#fce7f3]',
    swatch: '#f472b6',
    exportBg: '#ffd6e7',
    exportBorder: '#f5a8c8',
  },
  blue: {
    label: 'Голубой',
    bgClass: 'bg-[#d6ecff] dark:bg-[#16324d]',
    borderClass: 'border-[#9ed0ff] dark:border-[#245380]',
    textClass: 'text-[#0c2d4d] dark:text-[#e0f2fe]',
    swatch: '#60a5fa',
    exportBg: '#d6ecff',
    exportBorder: '#9ed0ff',
  },
  green: {
    label: 'Зелёный',
    bgClass: 'bg-[#d4f7dc] dark:bg-[#143d24]',
    borderClass: 'border-[#96e3aa] dark:border-[#21663c]',
    textClass: 'text-[#0e3a1d] dark:text-[#dcfce7]',
    swatch: '#4ade80',
    exportBg: '#d4f7dc',
    exportBorder: '#96e3aa',
  },
  purple: {
    label: 'Сиреневый',
    bgClass: 'bg-[#e8dbff] dark:bg-[#2f1d4d]',
    borderClass: 'border-[#c8adff] dark:border-[#503282]',
    textClass: 'text-[#2b1452] dark:text-[#f3e8ff]',
    swatch: '#c084fc',
    exportBg: '#e8dbff',
    exportBorder: '#c8adff',
  },
  orange: {
    label: 'Персиковый',
    bgClass: 'bg-[#ffe2c6] dark:bg-[#4a2912]',
    borderClass: 'border-[#f7bc85] dark:border-[#7d441c]',
    textClass: 'text-[#4d2407] dark:text-[#ffedd5]',
    swatch: '#fb923c',
    exportBg: '#ffe2c6',
    exportBorder: '#f7bc85',
  },
};

export const PEN_COLORS = [
  '#1e293b',
  '#007aff',
  '#ef4444',
  '#22c55e',
  '#f59e0b',
  '#a855f7',
  '#ec4899',
  '#f8fafc',
] as const;

export const HIGHLIGHTER_COLORS = [
  '#fde047',
  '#4ade80',
  '#38bdf8',
  '#f472b6',
  '#fb923c',
  '#c084fc',
] as const;

export const STROKE_WIDTHS = [2, 4, 7] as const;

export const SHAPE_KIND_LABELS: Record<ShapeKind, string> = {
  rounded: 'Скруглённый',
  rect: 'Прямоугольник',
  ellipse: 'Овал',
  diamond: 'Ромб',
};

export const DEFAULT_BOARD_BACKGROUND: BoardBackground = {
  color: 'auto',
  pattern: 'dots',
};

export interface BoardBgStyle {
  label: string;
  swatch: string;
  canvasClass: string;
  patternColor: string;
  exportBgLight: string;
  exportBgDark: string;
}

export const BOARD_BG_STYLES: Record<BoardBgColor, BoardBgStyle> = {
  auto: {
    label: 'По теме',
    swatch: 'linear-gradient(135deg, #ffffff 50%, #0b101b 50%)',
    canvasClass: 'bg-surface/75 dark:bg-[#0b101b]/90',
    patternColor: 'color-mix(in srgb, var(--color-text) 16%, transparent)',
    exportBgLight: '#f8fafc',
    exportBgDark: '#0f172a',
  },
  white: {
    label: 'Белый',
    swatch: '#ffffff',
    canvasClass: 'bg-[#ffffff]',
    patternColor: 'rgba(15, 23, 42, 0.16)',
    exportBgLight: '#ffffff',
    exportBgDark: '#ffffff',
  },
  cream: {
    label: 'Кремовый',
    swatch: '#fbf7ee',
    canvasClass: 'bg-[#fbf7ee]',
    patternColor: 'rgba(120, 96, 56, 0.2)',
    exportBgLight: '#fbf7ee',
    exportBgDark: '#fbf7ee',
  },
  mist: {
    label: 'Светло-серый',
    swatch: '#eef2f6',
    canvasClass: 'bg-[#eef2f6]',
    patternColor: 'rgba(51, 65, 85, 0.18)',
    exportBgLight: '#eef2f6',
    exportBgDark: '#eef2f6',
  },
  slate: {
    label: 'Графитовый',
    swatch: '#1e2430',
    canvasClass: 'bg-[#1e2430]',
    patternColor: 'rgba(226, 232, 240, 0.16)',
    exportBgLight: '#1e2430',
    exportBgDark: '#1e2430',
  },
  midnight: {
    label: 'Ночной',
    swatch: '#090e1a',
    canvasClass: 'bg-[#090e1a]',
    patternColor: 'rgba(148, 163, 184, 0.18)',
    exportBgLight: '#090e1a',
    exportBgDark: '#090e1a',
  },
};

export const BOARD_BG_PATTERN_LABELS: Record<BoardBgPattern, string> = {
  dots: 'Точки',
  grid: 'Сетка',
  none: 'Чистый',
};

export const CODE_LANGUAGE_LABELS: Record<CodeLanguage, string> = {
  js: 'JS',
  ts: 'TS',
  tsx: 'TSX',
  css: 'CSS',
  html: 'HTML',
  json: 'JSON',
  sql: 'SQL',
  plain: 'Text',
};
