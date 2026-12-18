import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

import type { PracticeCodeLang } from '@/types/daily-practice';

interface CodeBlockProps {
  code: string;
  lang?: PracticeCodeLang;
}

type TokenKind = 'plain' | 'comment' | 'string' | 'keyword' | 'number' | 'tag';

interface Token {
  kind: TokenKind;
  value: string;
}

const KEYWORDS = new Set([
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'default',
  'delete',
  'else',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'from',
  'function',
  'if',
  'import',
  'in',
  'interface',
  'keyof',
  'let',
  'never',
  'new',
  'null',
  'of',
  'readonly',
  'return',
  'satisfies',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'type',
  'typeof',
  'undefined',
  'unknown',
  'var',
  'void',
  'while',
  'as',
]);

const TOKEN_REGEX =
  /(\/\/.*$|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|<\/?[A-Za-z][A-Za-z0-9.-]*|\b\d+(?:\.\d+)?(?:px|rem|em|vw|vh|%)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/gm;

function tokenizeLine(line: string): Token[] {
  const tokens: Token[] = [];
  let lastIndex = 0;
  TOKEN_REGEX.lastIndex = 0;

  for (const match of line.matchAll(TOKEN_REGEX)) {
    const start = match.index ?? 0;
    const text = match[0];
    if (start > lastIndex) {
      tokens.push({ kind: 'plain', value: line.slice(lastIndex, start) });
    }
    if (text.startsWith('//') || text.startsWith('/*')) {
      tokens.push({ kind: 'comment', value: text });
    } else if (text.startsWith("'") || text.startsWith('"') || text.startsWith('`')) {
      tokens.push({ kind: 'string', value: text });
    } else if (text.startsWith('<')) {
      tokens.push({ kind: 'tag', value: text });
    } else if (/^\d/.test(text)) {
      tokens.push({ kind: 'number', value: text });
    } else if (KEYWORDS.has(text)) {
      tokens.push({ kind: 'keyword', value: text });
    } else {
      tokens.push({ kind: 'plain', value: text });
    }
    lastIndex = start + text.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ kind: 'plain', value: line.slice(lastIndex) });
  }
  return tokens;
}

const TOKEN_CLASSES: Record<TokenKind, string> = {
  plain: 'text-slate-100',
  comment: 'text-slate-400 italic',
  string: 'text-emerald-300',
  keyword: 'text-sky-300 font-medium',
  number: 'text-amber-300',
  tag: 'text-rose-300',
};

const LANG_BADGE: Record<PracticeCodeLang, string> = {
  js: 'JavaScript',
  ts: 'TypeScript',
  tsx: 'TSX / React',
  css: 'CSS',
  html: 'HTML',
  http: 'HTTP',
};

export function CodeBlock({ code, lang }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const lines = code.replace(/\r\n/g, '\n').split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Игнорируем, если clipboard недоступен в текущей среде.
    }
  };

  return (
    <div className="overflow-hidden rounded-[14px] bg-[#0f172a] text-slate-100 ring-1 ring-black/10 dark:bg-[#0b101d] dark:ring-white/10">
      <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2 text-[11px] font-medium tracking-wide text-slate-400 uppercase">
        <span>{lang ? LANG_BADGE[lang] : 'Код'}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-300 normal-case transition hover:bg-white/10 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-emerald-400" strokeWidth={2} aria-hidden />
              Скопировано
            </>
          ) : (
            <>
              <Copy className="size-3.5" strokeWidth={1.75} aria-hidden />
              Копировать
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto px-3.5 py-3 font-mono text-[13px] leading-[1.6]">
        <code>
          {lines.map((line, lineIdx) => (
            <div key={lineIdx} className="flex gap-3">
              <span
                className="w-5 shrink-0 select-none text-right text-[12px] text-slate-500"
                aria-hidden
              >
                {lineIdx + 1}
              </span>
              <span className="min-w-0 flex-1 whitespace-pre">
                {line.length === 0 ? (
                  '\u00A0'
                ) : (
                  tokenizeLine(line).map((token, tokenIdx) => (
                    <span key={tokenIdx} className={TOKEN_CLASSES[token.kind]}>
                      {token.value}
                    </span>
                  ))
                )}
              </span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
