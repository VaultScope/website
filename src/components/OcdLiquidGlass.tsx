import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { sanitizeSafeUrl } from '../lib/auth';

export interface GlassDiagnostic {
  type?: string;
  message?: string;
  [key: string]: unknown;
}

export function useWebGPUSupport(): boolean {
  const [supported] = useState<boolean>(() => {
    if (typeof navigator === 'undefined') return false;
    return 'gpu' in navigator;
  });
  return supported;
}

export function useLiquidGlassSupport(): boolean {
  return useWebGPUSupport();
}

export interface GlassFilamentsProps {
  variant?: 'subtle' | 'hero' | 'migration' | 'panel' | string;
  className?: string;
}

export const GlassFilaments: React.FC<GlassFilamentsProps> = () => null;

export interface OcdGlassSceneProviderProps {
  children: React.ReactNode;
  isolated?: boolean;
  material?: string;
  appearance?: 'dark' | 'light' | string;
  onDiagnostic?: (diag: GlassDiagnostic) => void;
  className?: string;
  backdropContent?: React.ReactNode;
}

export const OcdGlassSceneProvider: React.FC<OcdGlassSceneProviderProps> = ({
  children,
  className = '',
  backdropContent,
}) => (
  <div className={`relative overflow-hidden bg-[var(--bg-surface)] ${className}`}>
    {backdropContent && (
      <div className="pointer-events-none absolute inset-0 z-0">{backdropContent}</div>
    )}
    <div className="relative z-10">{children}</div>
  </div>
);

export interface OcdGlassPanelProps {
  children: React.ReactNode;
  variant?: 'regular' | 'clear' | 'tinted';
  material?: 'regular' | 'clear' | 'tinted' | string;
  filaments?: 'none' | 'subtle' | 'hero' | 'migration' | 'panel' | boolean;
  interactive?: boolean;
  refraction?: number;
  depth?: number;
  blur?: number;
  radius?: number | string;
  tint?: string;
  tintColor?: string;
  tintOpacity?: number;
  frostiness?: number;
  contentClassName?: string;
  className?: string;
  id?: string;
  role?: string;
  'aria-label'?: string;
}

/**
 * Clean, solid neutral surface container replacing former Liquid Glass refraction panels.
 */
export const OcdGlassPanel: React.FC<OcdGlassPanelProps> = ({
  children,
  variant = 'regular',
  tint,
  contentClassName = '',
  className = '',
  id,
  role,
  'aria-label': ariaLabel,
}) => {
  const isTinted = variant === 'tinted' || Boolean(tint);
  const variantClasses = isTinted
    ? 'bg-[var(--bg-surface)] border border-[var(--accent-border)]'
    : 'bg-[var(--bg-surface)] border border-[var(--line)]';

  return (
    <div
      id={id}
      role={role}
      aria-label={ariaLabel}
      className={`relative rounded-xl overflow-hidden ${variantClasses} ${className}`}
    >
      <div className={`relative z-10 w-full h-full ${contentClassName}`}>{children}</div>
    </div>
  );
};

export interface OcdGlassButtonProps {
  children?: React.ReactNode;
  to?: string;
  href?: string;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'clear';
  material?: string;
  radius?: string | number;
  refraction?: number;
  size?: 'sm' | 'md' | 'lg' | 'icon' | 'default';
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  title?: string;
  'aria-label'?: string;
}

export const OcdGlassButton: React.FC<OcdGlassButtonProps> = ({
  children,
  to,
  href,
  onClick,
  variant = 'secondary',
  size = 'md',
  disabled = false,
  type = 'button',
  className = '',
  title,
  'aria-label': ariaLabel,
}) => {
  const sizeStyles =
    size === 'icon'
      ? 'h-8 w-8 p-0 text-xs'
      : size === 'sm'
        ? 'h-8 px-3 text-xs'
        : size === 'lg'
          ? 'h-11 px-5 text-sm'
          : 'h-9 px-4 text-xs';

  const variantStyles =
    variant === 'primary'
      ? 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] active:bg-[var(--accent-pressed)] text-white border border-transparent'
      : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--fg)] border border-[var(--line)] hover:border-[var(--line-strong)]';

  const baseClass = `inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors ${sizeStyles} ${variantStyles} ${
    disabled ? 'opacity-50 pointer-events-none cursor-not-allowed' : 'cursor-pointer'
  } ${className}`;

  if (to && !disabled) {
    return (
      <Link to={to} onClick={onClick} title={title} aria-label={ariaLabel} className={baseClass}>
        {children}
      </Link>
    );
  }

  if (href && !disabled) {
    const safeHref = /^#[A-Za-z0-9._-]+$/.test(href) ? href : sanitizeSafeUrl(href, true);
    if (!safeHref) return null;
    return (
      <a href={safeHref} onClick={onClick} title={title} aria-label={ariaLabel} className={baseClass}>
        {children}
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      title={title}
      aria-label={ariaLabel}
      className={baseClass}
    >
      {children}
    </button>
  );
};

export interface OcdGlassGroupProps {
  children: React.ReactNode;
  material?: string;
  ariaLabel?: string;
  className?: string;
}

export const OcdGlassGroup: React.FC<OcdGlassGroupProps> = ({
  children,
  ariaLabel,
  className = '',
}) => (
  <div
    role="group"
    aria-label={ariaLabel}
    className={`inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--line)] ${className}`}
  >
    {children}
  </div>
);

export interface GlassToolbarButtonProps {
  children: React.ReactNode;
  size?: 'default' | 'sm' | 'lg' | 'icon';
  onClick?: () => void;
  className?: string;
}

export const GlassToolbarButton: React.FC<GlassToolbarButtonProps> = ({
  children,
  onClick,
  className = '',
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer ${className}`}
  >
    {children}
  </button>
);

export const GlassProgressiveBlur: React.FC<{
  edge?: 'top' | 'bottom';
  size?: number;
  blur?: number;
  className?: string;
}> = () => null;

export const GlassMenu: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="relative inline-block">{children}</div>
);

export const GlassMenuTrigger: React.FC<{
  children: React.ReactNode;
  render?: React.ReactElement;
}> = ({ children, render }) => {
  if (render && React.isValidElement(render)) {
    return React.cloneElement(render as React.ReactElement<any>, {}, children);
  }
  return <>{children}</>;
};

export const GlassMenuContent: React.FC<{
  children: React.ReactNode;
  material?: string;
  side?: string;
  align?: string;
}> = ({ children }) => <div className="hidden">{children}</div>;

export const GlassMenuItem: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
}> = ({ children, onClick }) => (
  <button type="button" onClick={onClick} className="block w-full text-left px-3 py-1.5 text-xs">
    {children}
  </button>
);

export const GlassSwitch: React.FC<{
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  tint?: string;
}> = ({ checked, onCheckedChange }) => (
  <input
    type="checkbox"
    checked={checked}
    onChange={(e) => onCheckedChange(e.target.checked)}
    className="accent-[var(--accent)] cursor-pointer"
  />
);

export const GlassSlider: React.FC<{
  value: number;
  min?: number;
  max?: number;
  step?: number;
  tint?: string;
  'aria-label'?: string;
  onValueChange: (val: number) => void;
}> = ({ value, min = 0, max = 100, step = 1, 'aria-label': ariaLabel, onValueChange }) => (
  <input
    type="range"
    aria-label={ariaLabel}
    value={value}
    min={min}
    max={max}
    step={step}
    onChange={(e) => onValueChange(Number(e.target.value))}
    className="w-full accent-[var(--accent)] cursor-pointer"
  />
);

export type OcdPhaseNavItem<T extends string = string> = {
  id?: T;
  value?: T;
  index?: string;
  num?: string;
  label: string;
  badge?: string | number;
};

export interface OcdGlassPhaseNavProps<T extends string = string> {
  items: ReadonlyArray<OcdPhaseNavItem<T>>;
  activeId?: T;
  value?: T;
  onChange?: (id: T) => void;
  onValueChange?: (val: T) => void;
  material?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Clean, theme-aware segmented control supporting both (activeId / onChange)
 * and (value / onValueChange) call signatures across Dashboard and Lab views.
 */
export function OcdGlassPhaseNav<T extends string = string>({
  items,
  activeId,
  value,
  onChange,
  onValueChange,
  ariaLabel = 'Section navigation',
  className = '',
}: OcdGlassPhaseNavProps<T>) {
  const current = (value ?? activeId) as T | undefined;
  const handleSelect = (next: T) => {
    onChange?.(next);
    onValueChange?.(next);
  };

  return (
    <nav
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--line)] ${className}`}
    >
      {items.map((item) => {
        const itemKey = (item.value ?? item.id) as T;
        const itemNum = item.num ?? item.index;
        const active = itemKey === current;
        return (
          <button
            key={itemKey}
            type="button"
            aria-pressed={active}
            onClick={() => handleSelect(itemKey)}
            className={`relative px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-2 ${
              active
                ? 'bg-[var(--bg-surface)] text-[var(--fg)] border border-[var(--line)] shadow-2xs'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)] border border-transparent'
            }`}
          >
            {itemNum && (
              <span
                className={`font-mono text-[10px] ${
                  active ? 'text-[var(--accent-bright)]' : 'text-[var(--fg-faint)]'
                }`}
              >
                {itemNum}
              </span>
            )}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                  active
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-bright)] border-[var(--accent-border)]'
                    : 'bg-[var(--bg)] text-[var(--fg-faint)] border-[var(--line)]'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
