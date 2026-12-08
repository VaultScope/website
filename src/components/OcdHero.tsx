import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../i18n';

interface BrandIconProps {
  className?: string;
}

const DockerMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <rect x="4" y="10.2" width="2.5" height="2.4" rx="0.25" />
    <rect x="7.2" y="10.2" width="2.5" height="2.4" rx="0.25" />
    <rect x="10.4" y="10.2" width="2.5" height="2.4" rx="0.25" />
    <rect x="13.6" y="10.2" width="2.5" height="2.4" rx="0.25" />
    <rect x="7.2" y="7.1" width="2.5" height="2.4" rx="0.25" />
    <rect x="10.4" y="7.1" width="2.5" height="2.4" rx="0.25" />
    <rect x="13.6" y="7.1" width="2.5" height="2.4" rx="0.25" />
    <rect x="10.4" y="4" width="2.5" height="2.4" rx="0.25" />
    <path d="M22.8 12.1c-.6-.4-1.6-.5-2.4-.3-.1-.9-.7-1.6-1.5-2.1l-.5-.3-.3.5c-.5.7-.5 1.8-.1 2.7-.6.4-1.4.6-2.3.6H2.2c-.3 3.9 3.1 6.8 8.3 6.8 4.8 0 8.5-2.1 10.1-5.8 1.1 0 2.1-.6 2.5-1.6l.1-.3-.4-.2z" />
  </svg>
);

const AuthentikMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 2.5L4 6v5.5c0 5.1 3.4 9.2 8 10.5 4.6-1.3 8-5.4 8-10.5V6l-8-3.5z" />
    <path d="M8.7 15.8L12 7.8l3.3 8" />
    <path d="M9.9 13.4h4.2" />
  </svg>
);

const NextcloudMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="4.4" />
    <circle cx="4.7" cy="12" r="2.7" />
    <circle cx="19.3" cy="12" r="2.7" />
  </svg>
);

const GrafanaMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" />
    <circle cx="12" cy="12" r="6.8" strokeDasharray="3 3" />
  </svg>
);

const TraefikMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <polygon points="12 2.5 20.5 7.3 20.5 16.7 12 21.5 3.5 16.7 3.5 7.3" />
    <path d="M7.5 14.5l4.5-6.5 4.5 6.5" />
    <path d="M9 12h6" />
  </svg>
);

const VaultwardenMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M4.5 4.5h15v8.2c0 4.6-3.2 7.8-7.5 9.3-4.3-1.5-7.5-4.7-7.5-9.3V4.5z" />
    <path d="M12 4.5v17.5" />
    <path d="M8.5 9.5l3.5 4.5 3.5-4.5" />
  </svg>
);

const PostgresMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <ellipse cx="12" cy="6" rx="7" ry="2.8" />
    <path d="M5 6v6c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8V6" />
    <path d="M5 12v6c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8v-6" />
  </svg>
);

const PrometheusMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8.8" />
    <path d="M12 6.8c1.9 2 2.9 3.6 2.9 5.3a2.9 2.9 0 0 1-5.8 0c0-1.7 1-3.3 2.9-5.3z" />
    <path d="M8.2 17.2h7.6" />
  </svg>
);

const WireGuardMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M8.2 14.5c0-3.2 2-5.8 5.2-5.8 1.5 0 2.6.8 2.6 2.1 0 1.4-1.1 2.3-2.5 2.3-1.1 0-1.9-.6-1.9-1.5" />
    <path d="M7.5 9.5L10.5 7l2.2 1.8" />
  </svg>
);

const ForgejoMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="7" cy="6" r="2.2" />
    <circle cx="7" cy="18" r="2.2" />
    <circle cx="17" cy="10" r="2.2" />
    <path d="M7 8.2v7.6" />
    <path d="M7 15.8c0-3.2 10-1.6 10-3.6" />
  </svg>
);

const JellyfinMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 3.2c-2.6 0-8.6 11.4-7.4 13.7 1.2 2.2 13.6 2.2 14.8 0C20.6 14.6 14.6 3.2 12 3.2z" />
    <path d="M12 9.4c-1 0-3.4 4.5-2.9 5.4.5.9 5.3.9 5.8 0 .5-.9-1.9-5.4-2.9-5.4z" />
  </svg>
);

const ImmichMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3.2c1.6 0 2.6 2 1.8 3.8M20.8 12c0 1.6-2 2.6-3.8 1.8M12 20.8c-1.6 0-2.6-2-1.8-3.8M3.2 12c0-1.6 2-2.6 3.8-1.8" />
    <path d="M5.8 5.8c1.1-1.1 3.2-.5 3.6 1.5M18.2 5.8c1.1 1.1.5 3.2-1.5 3.6M18.2 18.2c-1.1 1.1-3.2.5-3.6-1.5M5.8 18.2c-1.1-1.1-.5-3.2 1.5-3.6" />
  </svg>
);

const HomeAssistantMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M3.5 11.5L12 3.5l8.5 8v8.5H3.5v-8.5z" />
    <path d="M12 20v-7.5M12 15.5l-3.2-2.6M12 14.5l3.2-2.6" />
    <circle cx="12" cy="10.2" r="1.1" fill="currentColor" />
    <circle cx="8.2" cy="12.4" r="1" fill="currentColor" />
    <circle cx="15.8" cy="11.4" r="1" fill="currentColor" />
  </svg>
);

const UptimeKumaMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8.8" />
    <path d="M5.5 12h3.2l2-3.8 2.6 7.4 2-3.6h3.2" />
  </svg>
);

const PaperlessMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M6.5 3.5h7.8l4.2 4.2V20.5h-12V3.5z" />
    <path d="M14.3 3.5v4.2h4.2" />
    <path d="M9.5 12h5M9.5 15.5h5" />
  </svg>
);

const NodvardMark: React.FC<BrandIconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="4" y="4.5" width="16" height="4.2" rx="1.2" />
    <rect x="4" y="10.9" width="16" height="4.2" rx="1.2" />
    <rect x="4" y="17.3" width="10" height="3.2" rx="1" />
  </svg>
);

const APP_BRAND_MARKS = [
  DockerMark,
  AuthentikMark,
  NextcloudMark,
  GrafanaMark,
  TraefikMark,
  VaultwardenMark,
  PostgresMark,
  PrometheusMark,
  WireGuardMark,
  ForgejoMark,
  JellyfinMark,
  ImmichMark,
  HomeAssistantMark,
  UptimeKumaMark,
  PaperlessMark,
  NodvardMark,
] as const;

const GOLDEN_ANGLE = 2.399963229728653;

const SPIRAL_NODES = APP_BRAND_MARKS.map((Icon, index) => {
  const angle = index * GOLDEN_ANGLE;
  const progress = index / (APP_BRAND_MARKS.length - 1);
  // Large, sweeping golden-angle spiral expanding cleanly across and beyond the hero edges
  const radiusPct = 18 + Math.pow(progress, 0.88) * 30;
  const x = 50 + Math.cos(angle) * radiusPct;
  const y = 50 + Math.sin(angle) * radiusPct;
  const sizeClass =
    index % 3 === 0 ? 'w-14 h-14' : index % 2 === 0 ? 'w-12 h-12' : 'w-10 h-10';
  const opacity = 0.24 - progress * 0.08;
  return {
    Icon,
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    sizeClass,
    opacity: Number(opacity.toFixed(2)),
  };
});

/**
 * Monumental True-Black editorial hero for VaultScope OCD (/deploy).
 * Renders large monochrome app/container icons (Docker, Authentik, Nextcloud, Grafana, etc.)
 * orbiting slowly in an oversized cropped spiral exclusively behind the hero title section.
 */
export const OcdHero: React.FC = () => {
  const { t, localePath } = useLanguage();
  const hero = t.deploy.hero;

  return (
    <section
      id="ocd-hero"
      className="relative overflow-hidden border-b border-[var(--line)] bg-[var(--bg)]"
    >
      {/* Oversized slowly rotating spiral of container & app icons clipped cleanly within the hero section */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden [mask-image:radial-gradient(circle_at_center,transparent_12%,black_34%,black_84%,transparent_100%)]"
      >
        <div className="relative w-[min(155vw,980px)] sm:w-[1320px] lg:w-[1540px] aspect-square shrink-0 vs-spiral-orbit">
          {SPIRAL_NODES.map(({ Icon, x, y, sizeClass, opacity }, idx) => (
            <div
              key={idx}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <div className="vs-spiral-item text-[var(--fg)]" style={{ opacity }}>
                <Icon className={sizeClass} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 vs-container pt-24 pb-24 lg:pt-36 lg:pb-36">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center justify-center gap-2.5">
            <span className="vs-eyebrow">VaultScope OCD</span>
            <span className="vs-tag-beta">Beta</span>
          </div>

          <h1 className="text-display-xl text-[var(--fg)]">
            {hero.title}
          </h1>

          <p className="text-body-l text-[var(--fg-muted)] max-w-2xl mx-auto">
            {hero.subtitle}
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
            <a href="#app-store" className="vs-btn-primary h-11 px-6">
              <span>{hero.primaryCta}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <Link
              to={localePath('/dashboard/new?category=odp')}
              className="vs-btn-secondary h-11 px-6"
            >
              <span>{hero.secondaryCta}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
