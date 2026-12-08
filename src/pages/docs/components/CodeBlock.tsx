import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { useDocsLocale } from '../useDocsLocale';

export interface CodeVariant {
  label: string;
  language: string;
  code: string;
}

interface CodeBlockProps {
  code?: string;
  language?: string;
  title?: string;
  variants?: CodeVariant[];
}

const KEYWORDS = new Set([
  'async', 'await', 'fn', 'pub', 'let', 'mut', 'const', 'var', 'function',
  'import', 'from', 'export', 'default', 'interface', 'type', 'struct',
  'impl', 'enum', 'match', 'return', 'if', 'else', 'for', 'while', 'in',
  'use', 'mod', 'crate', 'self', 'Self', 'where', 'as', 'try', 'catch',
  'throw', 'new', 'class', 'extends', 'implements', 'static', 'readonly',
  'CREATE', 'TABLE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'WHERE',
  'SELECT', 'FROM', 'DELETE', 'ALTER', 'ADD', 'COLUMN', 'IF', 'NOT', 'EXISTS',
  'ON', 'CONFLICT', 'DO', 'NOTHING', 'RETURNING', 'AND', 'OR', 'ORDER', 'BY',
  'POST', 'GET', 'PUT', 'PATCH',
]);

const TYPES_AND_BUILTINS = new Set([
  'String', 'str', 'Uuid', 'Json', 'Result', 'Option', 'Vec', 'BTreeMap',
  'Value', 'ApiError', 'AppState', 'AuthCustomer', 'AuthAdmin', 'Service',
  'Product', 'OcdEngine', 'OcdDomain', 'OcdDomainAddon', 'OcdAppTemplate',
  'PelicanServerAttributes', 'PelicanUserAttributes', 'Decimal', 'PgPool',
  'Promise', 'Record', 'Response', 'Request', 'Headers', 'URLSearchParams',
  'number', 'string', 'boolean', 'any', 'void', 'unknown', 'UUID', 'TEXT',
  'INT', 'BOOLEAN', 'JSONB', 'TIMESTAMPTZ', 'NUMERIC', 'sudo', 'curl',
  'docker', 'cargo', 'npm', 'npx', 'git', 'sqlx', 'systemctl',
]);

const LITERALS = new Set([
  'true', 'false', 'null', 'undefined', 'None', 'Some', 'Ok', 'Err',
]);

function highlightLine(line: string, lineIdx: number): React.ReactNode {
  const trimmed = line.trimStart();
  if (
    trimmed.startsWith('//') ||
    trimmed.startsWith('# ') ||
    trimmed === '#' ||
    trimmed.startsWith('--')
  ) {
    return (
      <span key={lineIdx} className="text-[var(--fg-faint)]">
        {line}
      </span>
    );
  }

  const tokenRegex =
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?\b|[{}()[\].,:;=&|<>+-/*?!@#$~^]+|\s+)/g;
  const parts = line.match(tokenRegex) || [line];

  return (
    <React.Fragment key={lineIdx}>
      {parts.map((token, idx) => {
        if (
          (token.startsWith('"') && token.endsWith('"')) ||
          (token.startsWith("'") && token.endsWith("'")) ||
          (token.startsWith('`') && token.endsWith('`'))
        ) {
          return (
            <span key={idx} className="text-[var(--fg-secondary)]">
              {token}
            </span>
          );
        }

        if (/^\d+(\.\d+)?$/.test(token) || LITERALS.has(token)) {
          return (
            <span key={idx} className="text-[var(--fg)] font-medium">
              {token}
            </span>
          );
        }

        if (KEYWORDS.has(token)) {
          return (
            <span key={idx} className="text-[var(--accent-bright)] font-medium">
              {token}
            </span>
          );
        }

        if (TYPES_AND_BUILTINS.has(token)) {
          return (
            <span key={idx} className="text-[var(--fg)]">
              {token}
            </span>
          );
        }

        return <span key={idx}>{token}</span>;
      })}
    </React.Fragment>
  );
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the selection-based fallback.
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export const CodeBlock = ({
  code = '',
  language = 'bash',
  title,
  variants,
}: CodeBlockProps) => {
  const { t } = useDocsLocale();
  const [activeIdx, setActiveIdx] = useState(0);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const hasVariants = Array.isArray(variants) && variants.length > 0;
  const activeCode = hasVariants ? variants[activeIdx]?.code || '' : code;
  const activeLang = hasVariants ? variants[activeIdx]?.language || language : language;

  const handleCopy = async () => {
    const ok = await copyToClipboard(activeCode);
    setCopyState(ok ? 'copied' : 'failed');
    window.setTimeout(() => setCopyState('idle'), 2000);
  };

  const lines = activeCode.split('\n');
  const copyLabel =
    copyState === 'copied' ? t('Copied', 'Kopiert') : copyState === 'failed' ? t('Copy failed', 'Fehlgeschlagen') : t('Copy', 'Kopieren');

  return (
    <div className="not-prose vs-code-block my-6 rounded-[var(--radius-md)] border border-[var(--line)] overflow-hidden">
      <div className="flex items-center justify-between gap-3 pl-4 pr-1.5 min-h-[44px] border-b border-[var(--line)]">
        <div className="flex items-center gap-3 min-w-0">
          {title && <span className="text-[13px] text-[var(--fg-secondary)] truncate">{title}</span>}
          {hasVariants && (
            <div className="flex items-center gap-1 overflow-x-auto" role="tablist" aria-label={t('Code variant', 'Code-Variante')}>
              {variants.map((v, i) => {
                const isSelected = i === activeIdx;
                return (
                  <button
                    key={v.label}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveIdx(i)}
                    className={`shrink-0 min-h-[28px] px-2.5 rounded-[var(--radius-xs,6px)] text-[13px] transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--fg)] text-[var(--bg)] font-medium'
                        : 'text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          )}
          {!title && !hasVariants && <span className="text-[13px] text-[var(--fg-muted)]">{activeLang}</span>}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={hasVariants ? t('Copy code', 'Code kopieren') : t(`Copy ${activeLang} code`, `${activeLang}-Code kopieren`)}
          className="shrink-0 inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-[var(--radius-xs,6px)] text-[13px] text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)] transition-colors duration-150 cursor-pointer"
        >
          {copyState === 'copied' ? <Check aria-hidden="true" className="w-3.5 h-3.5" /> : <Copy aria-hidden="true" className="w-3.5 h-3.5" />}
          <span>{copyLabel}</span>
        </button>
        <span className="sr-only" role="status" aria-live="polite">
          {copyState === 'copied' ? t('Code copied to clipboard', 'Code in die Zwischenablage kopiert') : ''}
        </span>
      </div>

      <div className="vs-code-scroll px-4 py-3.5 overflow-x-auto" tabIndex={0} role="region" aria-label={title || t(`${activeLang} code`, `${activeLang}-Code`)}>
        <pre className="text-[13px] font-mono leading-[1.65] text-[var(--fg)] whitespace-pre">
          <code>
            {lines.map((line, i) => (
              <React.Fragment key={i}>
                {highlightLine(line, i)}
                {i < lines.length - 1 ? '\n' : ''}
              </React.Fragment>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
};
