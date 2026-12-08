import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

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

export const CodeBlock = ({
  code = '',
  language = 'bash',
  title,
  variants,
}: CodeBlockProps) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const hasVariants = Array.isArray(variants) && variants.length > 0;
  const activeCode = hasVariants ? variants[activeIdx]?.code || '' : code;
  const activeLang = hasVariants ? variants[activeIdx]?.language || language : language;

  const handleCopy = () => {
    navigator.clipboard.writeText(activeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lines = activeCode.split('\n');
  const showHeader = Boolean(title) || hasVariants;

  return (
    <div className="group relative my-5 rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--bg-input)] overflow-hidden not-prose">
      {showHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-[var(--line)] bg-[var(--bg)] text-xs text-[var(--fg-faint)]">
          <div className="flex items-center gap-3 min-w-0">
            {title && (
              <span className="font-mono text-xs text-[var(--fg-secondary)] truncate">
                {title}
              </span>
            )}
            {hasVariants && (
              <div className="flex items-center gap-1" role="tablist">
                {variants.map((v, i) => {
                  const isSelected = i === activeIdx;
                  return (
                    <button
                      key={v.label}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveIdx(i)}
                      className={`px-2 py-0.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--fg)] text-[var(--bg)]'
                          : 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                      }`}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors cursor-pointer shrink-0"
            title="Copy to clipboard"
            aria-label="Copy code"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--fg)]" />
                <span className="text-[var(--fg)]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${activeLang} code`}
          title="Copy to clipboard"
          className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--line-control)] bg-[var(--bg)] text-xs text-[var(--fg-secondary)] hover:text-[var(--fg)] opacity-90 group-hover:opacity-100 transition-all cursor-pointer"
        >
          {copied ? <Check className="w-3 h-3 text-[var(--fg)]" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      )}

      <div className="p-4 overflow-x-auto">
        <pre className="text-[12.5px] font-mono leading-[1.65] text-[var(--fg)] whitespace-pre">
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
