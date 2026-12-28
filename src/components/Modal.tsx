import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { t } from '../i18n/pair';
import { Btn } from './site';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

const WIDTH: Record<ModalSize, number> = { sm: 460, md: 600, lg: 800, xl: 1160 };

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let openCount = 0;

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** Sticky action row below the scrollable body. */
  footer?: ReactNode;
  size?: ModalSize;
  /** While true, Escape, the backdrop and the close button do nothing (e.g. during a request). */
  busy?: boolean;
  /** Only the buttons in it close it: for what is shown a single time. */
  stays?: boolean;
  /** Extra classes for the scrollable body. */
  bodyClassName?: string;
}

/**
 * Shared dialog: rendered in a portal, closes on Escape and backdrop click,
 * locks page scroll, keeps Tab focus inside and returns focus to the opener.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  busy = false,
  stays = false,
  bodyClassName = '',
}: ModalProps) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const held = busy || stays;
  const busyRef = useRef(held);

  useEffect(() => {
    closeRef.current = onClose;
    busyRef.current = held;
  });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    openCount += 1;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const first =
      panel?.querySelector<HTMLElement>('[data-autofocus]') ??
      panel?.querySelector('[data-modal-body]')?.querySelector<HTMLElement>(FOCUSABLE) ??
      panel;
    first?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!busyRef.current) {
          e.stopPropagation();
          closeRef.current();
        }
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      openCount -= 1;
      if (openCount === 0) document.body.style.overflow = prevOverflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    // The design hangs on these two classes, and this stands outside of the page's own.
    <div className="site dash">
      <div
        className="d-veil"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && !held) onClose();
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          tabIndex={-1}
          className="d-dialog"
          style={{ '--w': `${WIDTH[size]}px` } as CSSProperties}
        >
          <header>
            <div>
              <h2 id={titleId}>{title}</h2>
              {description && <p id={descId}>{description}</p>}
            </div>
            {!stays && (
              <button type="button" className="s-icon" aria-label={t('Close', 'Schließen')} onClick={onClose} disabled={busy}>
                <X aria-hidden="true" />
              </button>
            )}
          </header>
          <div data-modal-body className={`d-dialog-in ${bodyClassName}`}>{children}</div>
          {footer && <footer>{footer}</footer>}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** What can't be undone waits until the name of it was typed. */
export function Retype({ name, value, onChange }: { name: string; value: string; onChange: (text: string) => void }) {
  const id = useId();
  return (
    <div className="s-field">
      <label htmlFor={id}>{t('To confirm, type', 'Zum Bestätigen eingeben:')} <span className="select-all">{name}</span></label>
      <input id={id} className="vs-input w-full" value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} />
    </div>
  );
}
export const retyped = (name: string, text: string) => text.trim().toLowerCase() === name.trim().toLowerCase();

/** Small yes/no dialog for destructive or important actions. */
export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  children,
  confirmLabel,
  busyLabel,
  busy = false,
  danger = false,
  retype,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: ReactNode;
  children?: ReactNode;
  confirmLabel: string;
  busyLabel?: string;
  busy?: boolean;
  danger?: boolean;
  /** This has to be typed before it can be confirmed. */
  retype?: string;
}) {
  const [typed, setTyped] = useState('');
  const blocked = busy || (retype !== undefined && !retyped(retype, typed));
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      busy={busy}
      footer={
        <>
          {/* Whoever only presses Enter changes nothing that can't be undone. */}
          <button type="button" data-autofocus={danger || undefined} onClick={onClose} disabled={busy} className="vs-btn-secondary s-btn">{t('Cancel', 'Abbrechen')}</button>
          {danger ? (
            <button type="button" onClick={onConfirm} disabled={blocked} className="vs-btn-secondary s-btn" data-danger>
              {busy ? busyLabel ?? confirmLabel : confirmLabel}
            </button>
          ) : (
            <Btn onClick={onConfirm} disabled={busy}>{busy ? busyLabel ?? confirmLabel : confirmLabel}</Btn>
          )}
        </>
      }
    >
      <div className="s-dim">{children}</div>
      {retype !== undefined && <div className="mt-4"><Retype name={retype} value={typed} onChange={setTyped} /></div>}
    </Modal>
  );
}
