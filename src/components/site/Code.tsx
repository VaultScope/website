import type { ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { useCopy } from './index';

/** Comments stand back and strings stand out; everything else stays plain. */
function paint(code: string): ReactNode[] {
  return code.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`[^`]*`|(?:^|(?<=\s))(?:#|\/\/)[^\n]*)/gm).map((part, i) =>
    i % 2 ? (
      <span key={i} className={/^(#|\/\/)/.test(part) ? 's-code-note' : 's-code-text'}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** Code with a button to copy it. */
export function Code({ children }: { children: string }) {
  const { copy: label, copied } = useLanguage().t.home.developers;
  const { done, copy } = useCopy(children);
  return (
    <div className="s-code">
      <button type="button" className="vs-btn-secondary s-btn small" onClick={copy}>
        {done ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
        <span aria-live="polite">{done ? copied : label}</span>
      </button>
      <pre tabIndex={0} data-lenis-prevent-horizontal>
        <code>{paint(children)}</code>
      </pre>
    </div>
  );
}
