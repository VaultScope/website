import React, { useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { LocaleLink } from '../i18n/LocaleLink';

export interface ShowcaseLayerNode {
  label: string;
  detail: string;
}

export interface InteractiveShowcaseProps {
  variant?: 'peel' | 'layer';
  title: string;
  beta?: boolean;
  statusLabel?: string;
  statusOk?: boolean;
  description: string;
  href?: string;
  cta?: string;
  cornerCode?: string;
  cornerDetail?: string;
  specItems?: string[];
  nodes?: ShowcaseLayerNode[];
  toggleInspectLabel?: string;
  className?: string;
}

/**
 * Unified VaultScope ecosystem showcase card.
 * Uses one consistent elevated surface, concentric inset spec panel,
 * tabular/monospace alignment strictly for technical values, and optional progressive disclosure via Specs.
 */
export const InteractiveShowcase: React.FC<InteractiveShowcaseProps> = ({
  title,
  beta = false,
  statusLabel,
  statusOk = true,
  description,
  href,
  cta,
  cornerCode,
  cornerDetail,
  specItems = [],
  nodes = [],
  toggleInspectLabel = 'Specs',
  className = '',
}) => {
  const [revealed, setRevealed] = useState(false);

  const normalizedSpecs: ShowcaseLayerNode[] =
    nodes.length > 0
      ? nodes
      : specItems.map((item) => ({
          label: item,
          detail: '',
        }));

  const hasSpecs = normalizedSpecs.length > 0 || Boolean(cornerCode || cornerDetail);

  return (
    <article
      data-revealed={revealed ? 'true' : 'false'}
      className={`vs-showcase group p-6 lg:p-7 flex flex-col justify-between gap-6 ${className}`}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 min-h-[24px]">
          <div className="flex items-center gap-2.5 flex-wrap">
            {statusLabel ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-secondary)]">
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    statusOk ? 'bg-[var(--ok)]' : 'bg-[var(--fg-faint)]'
                  }`}
                />
                <span>{statusLabel}</span>
              </span>
            ) : cornerCode ? (
              <span className="font-mono text-xs text-[var(--fg-secondary)]">{cornerCode}</span>
            ) : null}
            {beta && <span className="vs-tag-beta">Beta</span>}
          </div>

          {hasSpecs && (
            <button
              type="button"
              aria-expanded={revealed}
              onClick={() => setRevealed((v) => !v)}
              className={`h-7 px-2.5 rounded-[var(--radius-xs)] vs-squircle border text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer touch-manipulation ${
                revealed
                  ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--fg)]'
                  : 'border-[var(--line)] bg-[var(--bg-inset)] text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:border-[var(--line-strong)]'
              }`}
            >
              <span>{toggleInspectLabel}</span>
              <ChevronDown
                className={`w-3 h-3 transition-transform duration-150 ${revealed ? 'rotate-180' : ''}`}
              />
            </button>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-h3 text-[var(--fg)]">
            {href ? (
              <LocaleLink
                to={href}
                className="hover:text-[var(--fg-secondary)] transition-colors focus-visible:outline-none"
              >
                {title}
              </LocaleLink>
            ) : (
              title
            )}
          </h3>
          <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">{description}</p>
        </div>
      </div>

      <div className="space-y-4">
        {normalizedSpecs.length > 0 && (
          <div className="vs-showcase-inset p-3.5 space-y-2">
            {normalizedSpecs.map((spec) => (
              <div
                key={spec.label}
                className="flex items-baseline justify-between gap-3 text-xs leading-snug"
              >
                <span className="text-[var(--fg)] font-mono">{spec.label}</span>
                {spec.detail && (
                  <span className="text-[var(--fg-secondary)] text-right">{spec.detail}</span>
                )}
              </div>
            ))}
            {revealed && (cornerCode || cornerDetail) && (
              <div className="pt-2 mt-2 border-t border-[var(--line)] flex items-baseline justify-between gap-3 text-xs font-mono text-[var(--fg-secondary)]">
                {cornerCode && <span>{cornerCode}</span>}
                {cornerDetail && <span className="text-right">{cornerDetail}</span>}
              </div>
            )}
          </div>
        )}

        {href && cta && (
          <div className="pt-1 flex items-center justify-between gap-3">
            <LocaleLink
              to={href}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors"
            >
              <span>{cta}</span>
              <ArrowRight className="w-4 h-4 text-[var(--fg-faint)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 transition-all" />
            </LocaleLink>
            {statusLabel && cornerCode && (
              <span className="font-mono text-xs text-[var(--fg-secondary)]">{cornerCode}</span>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
