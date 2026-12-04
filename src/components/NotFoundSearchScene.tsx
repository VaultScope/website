import { useState, type PointerEvent } from 'react';
import { motion } from 'framer-motion';

interface NotFoundSearchSceneProps {
  requestedPath: string;
  isDe: boolean;
}

/**
 * Interactive architectural 404 illustration showing a VaultScope scout
 * sweeping an illuminated loupe & sonar beam across lost route nodes.
 */
export function NotFoundSearchScene({ requestedPath, isDe }: NotFoundSearchSceneProps) {
  const [pointerSpot, setPointerSpot] = useState<{ x: number; y: number } | null>(null);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(10, Math.min(90, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(10, Math.min(90, ((event.clientY - rect.top) / rect.height) * 100));
    setPointerSpot({ x, y });
  };

  const spotX = pointerSpot ? `${pointerSpot.x.toFixed(1)}%` : '58%';
  const spotY = pointerSpot ? `${pointerSpot.y.toFixed(1)}%` : '44%';

  return (
    <figure
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setPointerSpot(null)}
      className="relative w-full rounded-2xl border border-[var(--line)] bg-[var(--bg-surface)] overflow-hidden select-none"
      aria-label={isDe ? 'Animierte Routen-Suche für Fehler 404' : 'Animated route search scene for 404'}
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
      {/* Interactive Flashlight Aura */}
      <div
        className="pointer-events-none absolute inset-0 transition-[background] duration-300"
        style={{
          background: `radial-gradient(240px circle at ${spotX} ${spotY}, var(--accent-glow), transparent 72%)`,
        }}
      />

      {/* Top Window Chrome Strip */}
      <div className="relative z-10 flex items-center justify-between px-4 py-2.5 border-b border-[var(--line)] bg-[var(--bg)]/80 backdrop-blur-xs">
        <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--fg-faint)] truncate">
          <span className="inline-block w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse shrink-0" />
          <span className="truncate">
            {isDe ? 'Index-Suche:' : 'Route scan:'}{' '}
            <span className="text-[var(--fg)]">{requestedPath}</span>
          </span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-bright)] rounded shrink-0">
          HTTP 404
        </span>
      </div>

      {/* Main Animated SVG Canvas */}
      <div className="relative p-3 sm:p-5">
        <svg
          viewBox="0 0 460 300"
          className="w-full h-auto block"
          role="img"
          aria-hidden="true"
        >
          <defs>
            <pattern id="vs-404-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path
                d="M 28 0 L 0 0 0 28"
                fill="none"
                stroke="var(--line)"
                strokeWidth="0.7"
                opacity="0.75"
              />
            </pattern>
            <radialGradient id="vs-loupe-beam" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
              <stop offset="65%" stopColor="var(--accent)" stopOpacity="0.08" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="vs-cone-grad" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.24" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Architectural Grid */}
          <rect width="460" height="300" fill="url(#vs-404-grid)" />

          {/* Dotted Lost Route Topology Lines */}
          <path
            d="M 118 228 C 165 228, 175 110, 232 108 C 285 106, 310 185, 365 182"
            fill="none"
            stroke="var(--line-strong)"
            strokeWidth="1.25"
            strokeDasharray="4 6"
          />
          <path
            d="M 232 108 L 348 74"
            fill="none"
            stroke="var(--line)"
            strokeWidth="1"
            strokeDasharray="3 5"
          />

          {/* Floating Orphaned Route Cards */}
          <g className="vs-node-float">
            <rect
              x="298"
              y="52"
              width="112"
              height="40"
              rx="8"
              fill="var(--bg)"
              stroke="var(--line-strong)"
              strokeWidth="1"
            />
            <text x="312" y="70" fill="var(--fg-faint)" fontSize="9" fontFamily="var(--font-mono)">
              ROUTE
            </text>
            <text x="312" y="84" fill="var(--fg)" fontSize="11" fontFamily="var(--font-mono)">
              /deploy · OK
            </text>
          </g>

          <g className="vs-node-float" style={{ animationDelay: '1.2s' }}>
            <rect
              x="324"
              y="162"
              width="104"
              height="44"
              rx="8"
              fill="var(--bg)"
              stroke="var(--accent-border)"
              strokeWidth="1"
              strokeDasharray="4 3"
            />
            <circle cx="341" cy="184" r="7" fill="var(--accent-subtle)" stroke="var(--accent)" />
            <text
              x="341"
              y="187.5"
              textAnchor="middle"
              fill="var(--accent-bright)"
              fontSize="10"
              fontFamily="var(--font-mono)"
            >
              ?
            </text>
            <text x="356" y="180" fill="var(--fg-faint)" fontSize="9" fontFamily="var(--font-mono)">
              MISSING
            </text>
            <text x="356" y="194" fill="var(--fg)" fontSize="10" fontFamily="var(--font-mono)">
              404_NODE
            </text>
          </g>

          <g className="vs-node-float" style={{ animationDelay: '2.1s' }}>
            <rect
              x="184"
              y="222"
              width="112"
              height="38"
              rx="8"
              fill="var(--bg)"
              stroke="var(--line)"
              strokeWidth="1"
            />
            <text x="198" y="245" fill="var(--fg-muted)" fontSize="10" fontFamily="var(--font-mono)">
              /infrastructure
            </text>
          </g>

          {/* Expanding Sonar Pulse Rings Center Right */}
          <g transform="translate(275, 138)">
            <circle
              r="34"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.2"
              className="vs-sonar-ring"
            />
            <circle
              r="34"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1"
              className="vs-sonar-ring vs-sonar-ring-delay"
            />
          </g>

          {/* Minimalist Scout Character (Ground Shadow + Torso + Nodding Visor Head + Searching Arm) */}
          <ellipse cx="110" cy="252" rx="44" ry="8" fill="var(--fg)" opacity="0.08" />

          {/* Legs */}
          <path
            d="M 98 202 L 94 244 M 120 202 L 128 244"
            stroke="var(--fg)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M 88 245 L 98 245 M 125 245 L 136 245"
            stroke="var(--fg)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Torso Pack / Suit */}
          <rect
            x="84"
            y="148"
            width="50"
            height="58"
            rx="16"
            fill="var(--bg)"
            stroke="var(--fg)"
            strokeWidth="2.2"
          />
          <line x1="96" y1="168" x2="122" y2="168" stroke="var(--line-strong)" strokeWidth="1.8" />
          <circle cx="109" cy="184" r="4" fill="var(--accent)" />

          {/* Backpack Telemetry Antenna */}
          <line x1="88" y1="154" x2="78" y2="124" stroke="var(--fg-faint)" strokeWidth="2" />
          <circle cx="78" cy="121" r="3" fill="var(--accent-bright)" />

          {/* Tilting Helmet & Glowing Visor */}
          <g className="vs-scout-head">
            <rect
              x="86"
              y="96"
              width="52"
              height="44"
              rx="18"
              fill="var(--bg)"
              stroke="var(--fg)"
              strokeWidth="2.2"
            />
            <rect
              x="98"
              y="108"
              width="34"
              height="18"
              rx="9"
              fill="var(--accent-subtle)"
              stroke="var(--accent)"
              strokeWidth="1.5"
            />
            {/* Curious Eyes Looking Right */}
            <circle cx="111" cy="117" r="2.2" fill="var(--fg)" />
            <circle cx="123" cy="117" r="2.2" fill="var(--fg)" />
          </g>

          {/* Animated Arm + Glowing Magnifying Loupe + Search Cone */}
          <g className="vs-scout-loupe">
            {/* Soft Search Light Beam Behind Loupe */}
            <circle cx="242" cy="148" r="68" fill="url(#vs-loupe-beam)" />
            <polygon points="164,166 346,96 346,204" fill="url(#vs-cone-grad)" />

            {/* Extended Arm & Handle */}
            <path
              d="M 134 166 Q 178 164 214 156"
              fill="none"
              stroke="var(--fg)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <line
              x1="212"
              y1="158"
              x2="225"
              y2="152"
              stroke="var(--accent)"
              strokeWidth="4"
              strokeLinecap="round"
            />

            {/* Magnifying Glass Lens */}
            <circle
              cx="250"
              cy="142"
              r="30"
              fill="var(--bg)"
              fillOpacity="0.45"
              stroke="var(--accent)"
              strokeWidth="2.5"
            />
            <circle
              cx="250"
              cy="142"
              r="23"
              fill="none"
              stroke="var(--accent-bright)"
              strokeWidth="0.9"
              strokeDasharray="3 4"
            />
            {/* Specular Sheen on Glass */}
            <path
              d="M 236 130 A 18 18 0 0 1 258 124"
              fill="none"
              stroke="var(--fg)"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.7"
            />
            <text
              x="250"
              y="147"
              textAnchor="middle"
              fill="var(--fg)"
              fontSize="13"
              fontWeight="600"
              fontFamily="var(--font-mono)"
            >
              404
            </text>
          </g>
        </svg>
      </div>

      {/* Bottom Interactive Hint Strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-[var(--line)] bg-[var(--bg)]/80 text-[11px] font-mono text-[var(--fg-faint)]">
        <span>
          {isDe
            ? 'Tipp: Maus über das Raster bewegen, um den Strahl zu lenken'
            : 'Tip: Move your pointer across the grid to aim the beam'}
        </span>
        <span className="text-[var(--fg-secondary)]">0 / 4 targets matched</span>
      </div>
      </motion.div>
    </figure>
  );
}
