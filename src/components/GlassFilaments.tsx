import React, { useId } from 'react';

export type GlassFilamentVariant = 'hero' | 'panel' | 'nav' | 'migration' | 'subtle';

interface GlassFilamentsProps {
  /** Selectively tuned curve geometry & density depending on the glass surface role */
  variant?: GlassFilamentVariant;
  className?: string;
}

/**
 * Multi-depth optical fibers embedded *inside* transparent Liquid Glass surfaces.
 * Uses three distinct apparent Z-depth strata (deep soft violet, razor-fine refracted
 * purple/violet core, and selective cyan specular caustics) clipped strictly inside
 * the glass thickness so filaments look physically suspended within optical glass.
 */
export const GlassFilaments: React.FC<GlassFilamentsProps> = ({
  variant = 'panel',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');

  const gradPurple = `vs-fil-p-${uid}`;
  const gradViolet = `vs-fil-v-${uid}`;
  const gradCyan = `vs-fil-c-${uid}`;
  const gradSpecular = `vs-fil-s-${uid}`;
  const blurDeep = `vs-fil-blur-${uid}`;

  if (variant === 'nav') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 64"
        preserveAspectRatio="none"
        className={`pointer-events-none select-none absolute inset-0 w-full h-full overflow-hidden ${className}`}
      >
        <defs>
          <linearGradient id={gradPurple} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0" />
            <stop offset="22%" stopColor="#9333EA" stopOpacity="0.34" />
            <stop offset="52%" stopColor="#DDD6FE" stopOpacity="0.52" />
            <stop offset="78%" stopColor="#38BDF8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
          </linearGradient>
          <filter id={blurDeep} x="-5%" y="-40%" width="110%" height="180%">
            <feGaussianBlur stdDeviation="1.4" />
          </filter>
        </defs>
        {/* Deep recessed fiber */}
        <path
          d="M -20 44 C 240 18, 480 54, 760 24 C 940 6, 1080 38, 1220 26"
          fill="none"
          stroke={`url(#${gradPurple})`}
          strokeWidth="1.6"
          opacity="0.38"
          filter={`url(#${blurDeep})`}
        />
        {/* Crisp suspended mid-plane optical filament */}
        <path
          d="M -10 38 C 290 12, 540 50, 840 20 C 990 8, 1110 32, 1210 22"
          fill="none"
          stroke={`url(#${gradPurple})`}
          strokeWidth="0.75"
          opacity="0.68"
        />
      </svg>
    );
  }

  if (variant === 'migration') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 800 220"
        preserveAspectRatio="none"
        className={`pointer-events-none select-none absolute inset-0 w-full h-full overflow-hidden ${className}`}
      >
        <defs>
          <linearGradient id={gradPurple} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.06" />
            <stop offset="24%" stopColor="#A855F7" stopOpacity="0.58" />
            <stop offset="54%" stopColor="#DDD6FE" stopOpacity="0.78" />
            <stop offset="82%" stopColor="#38BDF8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id={gradCyan} x1="0%" y1="20%" x2="100%" y2="80%">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0" />
            <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.46" />
            <stop offset="70%" stopColor="#C4B5FD" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
          <filter id={blurDeep} x="-10%" y="-20%" width="120%" height="140%">
            <feGaussianBlur stdDeviation="2.1" />
          </filter>
        </defs>
        {/* Deep depth-layer filament */}
        <path
          d="M -20 148 C 160 128, 280 56, 430 104 C 560 146, 660 68, 820 86"
          fill="none"
          stroke={`url(#${gradPurple})`}
          strokeWidth="2.4"
          opacity="0.28"
          filter={`url(#${blurDeep})`}
        />
        {/* Primary suspended violet migration thread */}
        <path
          d="M -20 134 C 150 116, 290 66, 438 108 C 570 146, 670 76, 820 92"
          fill="none"
          stroke={`url(#${gradPurple})`}
          strokeWidth="0.95"
          opacity="0.78"
        />
        {/* Secondary crossing optical cyan filament at shallower depth */}
        <path
          d="M -10 82 C 190 126, 330 156, 488 94 C 605 48, 700 114, 815 118"
          fill="none"
          stroke={`url(#${gradCyan})`}
          strokeWidth="0.72"
          opacity="0.62"
        />
        {/* Micro-specular core glint */}
        <path
          d="M 240 82 C 335 76, 415 118, 518 112"
          fill="none"
          stroke="#F5F3FF"
          strokeWidth="0.45"
          opacity="0.55"
        />
      </svg>
    );
  }

  const isHero = variant === 'hero';
  const isSubtle = variant === 'subtle';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 640 360"
      preserveAspectRatio="none"
      className={`pointer-events-none select-none absolute inset-0 w-full h-full overflow-hidden ${className}`}
    >
      <defs>
        <linearGradient id={gradPurple} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6D28D9" stopOpacity="0" />
          <stop offset="26%" stopColor="#9333EA" stopOpacity={isHero ? '0.62' : '0.46'} />
          <stop offset="56%" stopColor="#D8B4FE" stopOpacity={isHero ? '0.82' : '0.62'} />
          <stop offset="84%" stopColor="#7C3AED" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#4C1D95" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={gradViolet} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0" />
          <stop offset="32%" stopColor="#A855F7" stopOpacity="0.44" />
          <stop offset="68%" stopColor="#6D28D9" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#3B0764" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={gradCyan} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
          <stop offset="42%" stopColor="#38BDF8" stopOpacity={isHero ? '0.44' : '0.32'} />
          <stop offset="72%" stopColor="#C4B5FD" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={gradSpecular} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="48%" stopColor="#F3E8FF" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <filter id={blurDeep} x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>

      {/* Depth Strata 0 (Deep inside glass thickness — softly defocused) */}
      <path
        d="M -30 278 C 120 218, 224 94, 384 134 C 506 164, 572 72, 672 44"
        fill="none"
        stroke={`url(#${gradViolet})`}
        strokeWidth={isHero ? '2.8' : '2.2'}
        opacity={isSubtle ? '0.22' : '0.34'}
        filter={`url(#${blurDeep})`}
      />

      {/* Depth Strata 1 (Mid-glass suspended razor-thin electric purple filament) */}
      <path
        d="M -20 254 C 138 202, 232 104, 392 146 C 510 176, 568 88, 660 60"
        fill="none"
        stroke={`url(#${gradPurple})`}
        strokeWidth={isHero ? '0.95' : '0.8'}
        opacity={isSubtle ? '0.45' : '0.72'}
      />

      {/* Depth Strata 1B (Counter-weaving muted violet optical strand) */}
      {!isSubtle && (
        <path
          d="M 42 374 C 166 254, 306 238, 434 128 C 504 68, 574 28, 652 14"
          fill="none"
          stroke={`url(#${gradViolet})`}
          strokeWidth="0.68"
          opacity="0.52"
        />
      )}

      {/* Depth Strata 2 (Occasional fine optical cyan filament with specular glint) */}
      <path
        d="M -18 118 C 132 152, 246 258, 408 214 C 520 184, 580 236, 658 216"
        fill="none"
        stroke={`url(#${gradCyan})`}
        strokeWidth={isHero ? '0.75' : '0.62'}
        opacity={isSubtle ? '0.32' : '0.58'}
      />

      {/* Refractive Caustic Specular Catchlight along bend crest */}
      <path
        d="M 218 134 C 288 122, 344 134, 402 148"
        fill="none"
        stroke={`url(#${gradSpecular})`}
        strokeWidth="0.55"
        opacity={isSubtle ? '0.30' : '0.52'}
      />
    </svg>
  );
};

export default GlassFilaments;
