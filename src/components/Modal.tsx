import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

const WIDTH: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-6xl',
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let openCount = 0;

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  /** Sticky action row below the scrollable body. */
  footer?: ReactNode;
  size?: ModalSize;
  /** While true, Escape, the backdrop and the close button do nothing (e.g. during a request). */
  busy?: boolean;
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
  icon,
  children,
  footer,
  size = 'md',
  busy = false,
  bodyClassName = '',
}: ModalProps) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const busyRef = useRef(busy);

  useEffect(() => {
    closeRef.current = onClose;
    busyRef.current = busy;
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
    <div
      className="vs-dialog-backdrop fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-[var(--bg-overlay)] backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={`vs-dialog-panel w-full ${WIDTH[size]} max-h-[92dvh] sm:max-h-[86dvh] flex flex-col bg-[var(--bg-menu)] border border-[var(--line-control)] rounded-t-[var(--radius-lg)] sm:rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)] outline-none`}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[var(--line)] shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            {icon && (
              <div className="mt-0.5 w-8 h-8 shrink-0 rounded-md border border-[var(--line)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--fg-muted)]">
                {icon}
              </div>
            )}
            <div className="min-w-0 space-y-0.5">
              <h2 id={titleId} className="text-[15px] font-semibold tracking-tight text-[var(--fg)]">
                {title}
              </h2>
              {description && (
                <p id={descId} className="text-xs text-[var(--fg-muted)] leading-relaxed">
                  {description}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            disabled={busy}
            className="shrink-0 -mr-1.5 p-1.5 rounded-md text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div data-modal-body className={`flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 ${bodyClassName}`}>
          {children}
        </div>

        {footer && (
          <div className="shrink-0 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 px-5 sm:px-6 py-3.5 border-t border-[var(--line)] bg-[var(--bg-surface)] rounded-b-[var(--radius-lg)]">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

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
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      busy={busy}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="h-9 px-3.5 rounded-md border border-[var(--line)] text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--line-strong)] transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            data-autofocus
            onClick={onConfirm}
            disabled={busy}
            className={
              danger
                ? 'h-9 px-3.5 rounded-md border border-[var(--err-border)] bg-[var(--err-bg)] text-[var(--err)] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50'
                : 'vs-btn-primary h-9 px-3.5 text-xs rounded-md disabled:opacity-50'
            }
          >
            {busy ? busyLabel ?? confirmLabel : confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-[13px] text-[var(--fg-secondary)] leading-relaxed">{children}</div>
    </Modal>
  );
}
