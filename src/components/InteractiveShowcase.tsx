import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { LocaleLink } from '../i18n/LocaleLink';

export interface ShowcaseLayerNode {
  label: string;
  detail: string;
}

export interface InteractiveShowcaseProps {
  variant?: 'peel' | 'layer';
  title: string;
  beta?: boolean;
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
 * Restrained, Vercel-inspired interactive product showcase.
 * - `peel`: Folded-corner surface peel revealing an underlying blueprint grid and real technical telemetry.
 * - `layer`: Perspective layer shift aligning real architectural pipeline stages.
 * Supports pointer hover, keyboard `:focus-within`, touch tap-to-inspect toggle, and `prefers-reduced-motion`.
 */
export const InteractiveShowcase: React.FC<InteractiveShowcaseProps> = ({
  variant = 'peel',
  title,
  beta = false,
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

  if (variant === 'layer') {
    return (
      <article
        data-revealed={revealed ? 'true' : 'false'}
        className={`vs-showcase vs-showcase-layer group flex flex-col justify-between ${className}`}
      >
        <div className="p-8 lg:p-10 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h3 className="text-h3 text-[var(--fg)]">
                {href ? (
                  <LocaleLink
                    to={href}
                    className="hover:text-[var(--fg-secondary)] transition-colors focus:outline-none"
                  >
                    {title}
                  </LocaleLink>
                ) : (
                  title
                )}
              </h3>
              {beta && <span className="vs-tag-beta">Beta</span>}
            </div>

            {nodes.length > 0 && (
              <button
                type="button"
                aria-expanded={revealed}
                onClick={() => setRevealed((v) => !v)}
                className="sm:hidden text-[11px] font-mono text-[var(--fg-faint)] hover:text-[var(--fg)] px-2 py-0.5 rounded border border-[var(--line)] cursor-pointer"
              >
                {toggleInspectLabel}
              </button>
            )}
          </div>

          <p className="text-[15px] text-[var(--fg-secondary)] leading-relaxed max-w-[54ch]">
            {description}
          </p>
        </div>

        <div className="vs-showcase-layer-stage px-8 lg:px-10 py-6 space-y-5">
          {nodes.length > 0 && (
            <div className="vs-showcase-reveal-drawer grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {nodes.map((node, i) => (
                <div
                  key={node.label}
                  style={{ transitionDelay: `${i * 35}ms` }}
                  className="vs-showcase-layer-node px-3 py-2.5 rounded bg-[var(--bg)] border border-[var(--line)]"
                >
                  <div className="font-mono text-[11px] text-[var(--fg)] truncate">{node.label}</div>
                  <div className="text-[11px] text-[var(--fg-faint)] truncate mt-0.5">
                    {node.detail}
                  </div>
                </div>
              ))}
            </div>
          )}

          {href && cta && (
            <div className="flex items-center justify-between pt-1">
              <LocaleLink
                to={href}
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors"
              >
                <span>{cta}</span>
                <ArrowRight className="w-4 h-4 text-[var(--fg-faint)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 transition-all" />
              </LocaleLink>
              {cornerCode && (
                <span className="font-mono text-[11px] text-[var(--fg-faint)]">{cornerCode}</span>
              )}
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      data-revealed={revealed ? 'true' : 'false'}
      className={`vs-showcase vs-showcase-peel group ${className}`}
    >
      {/* Blueprint grid & technical telemetry underneath peeled corner */}
      <div className="vs-showcase-underlay" aria-hidden="true" />
      {(cornerCode || cornerDetail) && (
        <div className="vs-showcase-corner-spec font-mono" aria-hidden="true">
          {cornerCode && (
            <div className="text-[11px] font-medium text-[var(--fg)]">{cornerCode}</div>
          )}
          {cornerDetail && (
            <div className="text-[10px] text-[var(--fg-faint)] mt-0.5 max-w-[110px] leading-tight">
              {cornerDetail}
            </div>
          )}
        </div>
      )}
      <div className="vs-showcase-flap" aria-hidden="true" />

      {/* Foreground minimal surface */}
      <div className="vs-showcase-surface p-8 lg:p-10 flex flex-col justify-between gap-10">
        <div className="space-y-4 pr-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-h3 text-[var(--fg)]">
                {href ? (
                  <LocaleLink
                    to={href}
                    className="hover:text-[var(--fg-secondary)] transition-colors focus:outline-none"
                  >
                    {title}
                  </LocaleLink>
                ) : (
                  title
                )}
              </h3>
              {beta && <span className="vs-tag-beta">Beta</span>}
            </div>

            {(cornerCode || specItems.length > 0) && (
              <button
                type="button"
                aria-expanded={revealed}
                onClick={() => setRevealed((v) => !v)}
                className="sm:hidden text-[11px] font-mono text-[var(--fg-faint)] hover:text-[var(--fg)] px-2 py-0.5 rounded border border-[var(--line)] cursor-pointer shrink-0"
              >
                {toggleInspectLabel}
              </button>
            )}
          </div>

          <p className="text-[15px] text-[var(--fg-secondary)] leading-relaxed max-w-[52ch]">
            {description}
          </p>
        </div>

        <div className="space-y-5">
          {specItems.length > 0 && (
            <div className="vs-showcase-reveal-drawer flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-xs text-[var(--fg-faint)]">
              {specItems.map((spec) => (
                <span key={spec}>{spec}</span>
              ))}
            </div>
          )}

          {href && cta && (
            <div>
              <LocaleLink
                to={href}
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors"
              >
                <span>{cta}</span>
                <ArrowRight className="w-4 h-4 text-[var(--fg-faint)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 transition-all" />
              </LocaleLink>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
