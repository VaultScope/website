import React from 'react';
import { LocaleLink } from '../i18n/LocaleLink';

export interface ShowcaseLayerNode {
  label: string;
  detail?: string;
  mono?: boolean;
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
  priceText?: string;
  priceSubtext?: string;
  specItems?: string[];
  nodes?: ShowcaseLayerNode[];
  toggleInspectLabel?: string;
  className?: string;
}

/**
 * Flat, hairline-structured VaultScope product cell.
 * No box-inside-box, no grey fill, no "Specs" toggle — all information is visible directly.
 */
export const InteractiveShowcase: React.FC<InteractiveShowcaseProps> = ({
  title,
  beta = false,
  statusLabel,
  statusOk = true,
  description,
  href,
  cta,
  priceText,
  priceSubtext,
  specItems = [],
  nodes = [],
  className = '',
}) => {
  const specs: ShowcaseLayerNode[] =
    nodes.length > 0
      ? nodes.slice(0, 3)
      : specItems.slice(0, 3).map((item) => ({
          label: item,
        }));

  return (
    <article className={`flex flex-col justify-between gap-6 p-6 lg:p-8 bg-[var(--bg)] ${className}`}>
      <div className="space-y-4">
        {(statusLabel || beta) && (
          <div className="flex items-center gap-2.5 flex-wrap min-h-[24px]">
            {statusLabel && (
              <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--fg-secondary)]">
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    statusOk ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'
                  }`}
                />
                <span>{statusLabel}</span>
              </span>
            )}
            {beta && <span className="vs-tag-beta">Beta</span>}
          </div>
        )}

        <div className="space-y-2">
          <h3 className="text-h3 text-[var(--fg)]">
            {href ? (
              <LocaleLink to={href} className="hover:text-[var(--link)] transition-colors">
                {title}
              </LocaleLink>
            ) : (
              title
            )}
          </h3>
          <p className="text-body-m text-[var(--fg-secondary)]">{description}</p>
        </div>

        {specs.length > 0 && (
          <ul className="space-y-1.5 pt-2 border-t border-[var(--line)] text-sm text-[var(--fg-secondary)]">
            {specs.map((spec) => (
              <li key={spec.label} className={spec.mono ? 'font-mono text-[13px] text-[var(--fg)]' : ''}>
                {spec.label}
                {spec.detail ? ` — ${spec.detail}` : ''}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="pt-4 border-t border-[var(--line)] flex items-baseline justify-between gap-4">
        <div className="min-w-0">
          {priceText ? (
            <div className="space-y-0.5">
              <p className="text-base font-semibold text-[var(--fg)] tabular-nums whitespace-nowrap">
                {priceText}
              </p>
              {priceSubtext && (
                <p className="text-xs text-[var(--fg-secondary)]">{priceSubtext}</p>
              )}
            </div>
          ) : statusLabel ? (
            <p className="text-[13px] text-[var(--fg-secondary)]">{statusLabel}</p>
          ) : null}
        </div>

        {href && cta && (
          <LocaleLink
            to={href}
            className="vs-link text-sm font-medium shrink-0 py-1"
          >
            {cta}
          </LocaleLink>
        )}
      </div>
    </article>
  );
};
