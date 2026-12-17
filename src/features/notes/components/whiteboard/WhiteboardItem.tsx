import { Check, Code2, Copy } from 'lucide-react';
import { useState, type PointerEvent as ReactPointerEvent } from 'react';

import { cn } from '@/lib/utils';
import {
  CODE_LANGUAGES,
  type CodeElement,
  type CodeLanguage,
  type ImageElement,
  type StickyElement,
  type TextElement,
} from '@/types/notes';

import { CODE_LANGUAGE_LABELS, STICKY_COLOR_STYLES } from '../../lib/presets';

export type HtmlBoardElement = StickyElement | TextElement | CodeElement | ImageElement;

export type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se';

interface WhiteboardItemProps {
  element: HtmlBoardElement;
  selected: boolean;
  editing: boolean;
  interactive: boolean;
  onPointerDown: (event: ReactPointerEvent, element: HtmlBoardElement) => void;
  onDoubleClick: (element: HtmlBoardElement) => void;
  onResizePointerDown: (
    event: ReactPointerEvent,
    element: HtmlBoardElement,
    handle: ResizeHandle,
  ) => void;
  onChange: (id: string, patch: Partial<HtmlBoardElement>) => void;
  onFinishEditing: () => void;
}

const HANDLES: { id: ResizeHandle; className: string }[] = [
  { id: 'nw', className: '-left-1.5 -top-1.5 cursor-nwse-resize' },
  { id: 'ne', className: '-right-1.5 -top-1.5 cursor-nesw-resize' },
  { id: 'sw', className: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
  { id: 'se', className: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
];

export function WhiteboardItem({
  element,
  selected,
  editing,
  interactive,
  onPointerDown,
  onDoubleClick,
  onResizePointerDown,
  onChange,
  onFinishEditing,
}: WhiteboardItemProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    if (element.type !== 'code') return;
    try {
      await navigator.clipboard.writeText(element.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Игнорируем ошибку буфера обмена в небезопасном контексте
    }
  };

  return (
    <div
      style={{
        left: element.x,
        top: element.y,
        width: element.width,
        height: element.height,
        zIndex: element.zIndex + 10,
      }}
      onPointerDown={(event) => {
        if (!interactive) return;
        onPointerDown(event, element);
      }}
      onDoubleClick={(event) => {
        if (!interactive) return;
        event.stopPropagation();
        onDoubleClick(element);
      }}
      className={cn(
        'absolute select-none',
        interactive ? 'pointer-events-auto' : 'pointer-events-none',
        selected && 'ring-2 ring-accent ring-offset-2 ring-offset-transparent',
      )}
    >
      {element.type === 'sticky' && (
        <div
          className={cn(
            'flex h-full w-full flex-col rounded-2xl border p-3.5 shadow-card transition-shadow',
            STICKY_COLOR_STYLES[element.color].bgClass,
            STICKY_COLOR_STYLES[element.color].borderClass,
            STICKY_COLOR_STYLES[element.color].textClass,
          )}
        >
          {editing ? (
            <textarea
              autoFocus
              value={element.text}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) => onChange(element.id, { text: e.target.value })}
              onBlur={onFinishEditing}
              onKeyDown={(e) => {
                if (e.key === 'Escape') onFinishEditing();
              }}
              placeholder="Напишите заметку..."
              style={{ fontSize: element.fontSize ?? 15 }}
              className="h-full w-full resize-none bg-transparent leading-snug outline-none placeholder:opacity-50"
            />
          ) : (
            <div
              style={{ fontSize: element.fontSize ?? 15 }}
              className="h-full w-full overflow-auto whitespace-pre-wrap break-words leading-snug"
            >
              {element.text || (
                <span className="opacity-45">Двойной клик, чтобы написать...</span>
              )}
            </div>
          )}
        </div>
      )}

      {element.type === 'text' && (
        <div
          className={cn(
            'flex h-full w-full rounded-xl p-2',
            selected || editing
              ? 'border border-dashed border-accent/60 bg-surface/55 backdrop-blur-sm'
              : 'border border-transparent',
          )}
        >
          {editing ? (
            <textarea
              autoFocus
              value={element.text}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) => onChange(element.id, { text: e.target.value })}
              onBlur={onFinishEditing}
              onKeyDown={(e) => {
                if (e.key === 'Escape') onFinishEditing();
              }}
              placeholder="Введите текст..."
              style={{ fontSize: element.fontSize, color: element.color || undefined }}
              className="h-full w-full resize-none bg-transparent font-medium leading-snug text-text outline-none placeholder:text-muted/60"
            />
          ) : (
            <div
              style={{ fontSize: element.fontSize, color: element.color || undefined }}
              className="h-full w-full overflow-auto whitespace-pre-wrap break-words font-medium leading-snug text-text"
            >
              {element.text || <span className="text-muted/60">Текст...</span>}
            </div>
          )}
        </div>
      )}

      {element.type === 'code' && (
        <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0d1321] text-slate-100 shadow-pop">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/85 px-3 py-1.5">
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <Code2 className="size-3.5 shrink-0 text-sky-400" aria-hidden />
              <input
                type="text"
                value={element.title}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => onChange(element.id, { title: e.target.value })}
                placeholder="Сниппет кода"
                aria-label="Заголовок блока кода"
                className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-slate-200 outline-none placeholder:text-slate-500"
              />
            </div>
            <div
              className="flex items-center gap-1"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <select
                value={element.language}
                onChange={(e) =>
                  onChange(element.id, { language: e.target.value as CodeLanguage })
                }
                aria-label="Язык кода"
                className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-sky-300 outline-none hover:bg-slate-700"
              >
                {CODE_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {CODE_LANGUAGE_LABELS[lang]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                title="Скопировать код"
                aria-label="Скопировать код"
                className="flex size-6 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
              >
                {copied ? (
                  <Check className="size-3.5 text-emerald-400" aria-hidden />
                ) : (
                  <Copy className="size-3.5" aria-hidden />
                )}
              </button>
            </div>
          </div>

          <textarea
            value={element.code}
            onPointerDown={(e) => {
              if (editing) e.stopPropagation();
            }}
            readOnly={!editing}
            onChange={(e) => onChange(element.id, { code: e.target.value })}
            onBlur={onFinishEditing}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onFinishEditing();
              } else if (e.key === 'Tab' && editing) {
                e.preventDefault();
                const target = e.currentTarget;
                const start = target.selectionStart;
                const end = target.selectionEnd;
                const next =
                  element.code.slice(0, start) + '  ' + element.code.slice(end);
                onChange(element.id, { code: next });
                requestAnimationFrame(() => {
                  target.selectionStart = target.selectionEnd = start + 2;
                });
              }
            }}
            spellCheck={false}
            placeholder="// Двойной клик для ввода кода..."
            className={cn(
              'h-full w-full flex-1 resize-none bg-transparent p-3 font-mono text-[12.5px] leading-relaxed text-slate-100 outline-none placeholder:text-slate-500',
              !editing && 'pointer-events-none select-none',
            )}
          />
        </div>
      )}

      {element.type === 'image' && (
        <div className="h-full w-full overflow-hidden rounded-xl border border-separator/40 bg-white/95 shadow-card dark:bg-slate-900/90">
          <img
            src={element.src}
            alt={element.alt ?? 'Изображение на доске'}
            draggable={false}
            className="h-full w-full object-contain pointer-events-none"
          />
        </div>
      )}

      {selected && !editing && interactive && (
        <>
          {HANDLES.map((handle) => (
            <div
              key={handle.id}
              onPointerDown={(e) => {
                e.stopPropagation();
                onResizePointerDown(e, element, handle.id);
              }}
              className={cn(
                'absolute z-20 size-3 rounded-full border-2 border-accent bg-surface shadow-sm',
                handle.className,
              )}
            />
          ))}
        </>
      )}
    </div>
  );
}
