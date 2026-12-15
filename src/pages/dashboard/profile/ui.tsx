import type { ComponentType, ReactNode } from 'react';
import { AlertTriangle, Check } from 'lucide-react';

/** Shared building blocks for the profile & settings pages. */

export const CARD = 'rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)]';

export const INPUT =
  'w-full h-10 rounded-lg bg-[var(--bg-input)] border border-[var(--line-control)] px-3.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-faint)] hover:border-[var(--line-control-hover)] focus:outline-none focus:border-[var(--accent-bright)] focus:ring-1 focus:ring-[var(--accent-bright)] transition-colors';

export type Msg = { type: 'ok' | 'err'; text: string };

/** Page heading for one profile subpage. */
export function PageIntro({ title, description }: { title: string; description: ReactNode }) {
  return (
    <div className="space-y-1">
      <h2 className="text-base font-semibold tracking-tight text-[var(--fg)]">{title}</h2>
      <p className="text-xs text-[var(--fg-muted)] max-w-2xl">{description}</p>
    </div>
  );
}

/** Labelled group of cards inside a subpage. Hidden when its card renders nothing. */
export function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="space-y-3 has-[>div:empty]:hidden">
      <header className="space-y-1">
        <h3 id={`${id}-heading`} className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--fg-faint)]">
          {title}
        </h3>
        {description && <p className="text-xs text-[var(--fg-muted)] max-w-2xl">{description}</p>}
      </header>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function Notice({ msg, className = '' }: { msg: Msg; className?: string }) {
  return (
    <div
      role={msg.type === 'err' ? 'alert' : 'status'}
      className={`rounded-lg px-4 py-2.5 text-xs border flex items-start gap-2 ${
        msg.type === 'ok'
          ? 'bg-emerald-500/10 border-emerald-500/25 text-[var(--ok)]'
          : 'bg-rose-500/10 border-rose-500/25 text-[var(--err)]'
      } ${className}`}
    >
      {msg.type === 'ok' ? (
        <Check className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />
      ) : (
        <AlertTriangle className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />
      )}
      <span>{msg.text}</span>
    </div>
  );
}

export function Field({ label, children, mono = false }: { label: string; children: ReactNode; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-[var(--fg-faint)] mb-1">{label}</dt>
      <dd className={`text-sm text-[var(--fg)] break-words ${mono ? 'font-mono' : ''}`}>{children}</dd>
    </div>
  );
}

export function FormField({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-[var(--fg-faint)]">{hint}</p>}
    </div>
  );
}

type IconType = ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>;

export function GroupTitle({ icon: Icon, children }: { icon: IconType; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-xs font-medium text-[var(--fg)]">
      <Icon className="w-3.5 h-3.5 text-[var(--accent-bright)]" aria-hidden="true" />
      {children}
    </div>
  );
}

/** Icon tile + title + description, the header used by every settings card. */
export function CardHeading({
  icon: Icon,
  title,
  description,
  tone = 'accent',
}: {
  icon: IconType;
  title: ReactNode;
  description?: ReactNode;
  tone?: 'accent' | 'ok' | 'warn' | 'err';
}) {
  const tile = {
    accent: 'bg-[var(--accent-subtle)] text-[var(--accent-bright)]',
    ok: 'bg-emerald-500/10 text-[var(--ok)]',
    warn: 'bg-amber-500/10 text-[var(--warn)]',
    err: 'bg-rose-500/10 text-[var(--err)]',
  }[tone];
  return (
    <div className="flex items-start gap-3 min-w-0">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tile}`}>
        <Icon className="w-4 h-4" aria-hidden="true" />
      </div>
      <div className="space-y-0.5 min-w-0">
        <h4 className={`text-sm font-semibold ${tone === 'err' ? 'text-[var(--err)]' : 'text-[var(--fg)]'}`}>{title}</h4>
        {description && <div className="text-xs text-[var(--fg-muted)]">{description}</div>}
      </div>
    </div>
  );
}
