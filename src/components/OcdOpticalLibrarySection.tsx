import { useState } from 'react';
import { FractalGlass } from './fractal-glass';
import { useLanguage } from '../i18n';

const ARTWORK_SOURCES: Record<string, string> = {
  containers: '/assets/ocd/artwork-containers.jpg',
  network: '/assets/ocd/artwork-network.jpg',
  volumes: '/assets/ocd/artwork-volumes.jpg',
  migration: '/assets/ocd/artwork-migration.jpg',
};

/**
 * Optical Architecture Library Showcase powered by the official ReactDrops <FractalGlass>.
 *
 * CRITICAL OPTICAL DETAIL — Artwork-Derived Physical Reflections:
 * Every floor reflection and ambient rim bounce is directly generated from the ACTUAL
 * displayed artwork image itself (vertically mirrored with dual-roughness Fresnel falloff
 * and perspective floor projection — NEVER fake static purple/cyan gradient blobs).
 * Switching artworks updates both the live WebGL <FractalGlass> pane and the reflected
 * studio floor pixels in exact correspondence with the artwork's real colors and luminance.
 */
export function OcdOpticalLibrarySection() {
  const { t } = useLanguage();
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items = t.deploy.library.items.map((item) => ({
    ...item,
    src: ARTWORK_SOURCES[item.id] || ARTWORK_SOURCES.containers,
  }));

  const active = items[selectedIndex] || items[0];

  return (
    <section className="relative overflow-hidden border-b border-white/[0.06] bg-[#06040B] text-[#F7F5FF] py-24 lg:py-32">
      <div className="vs-container relative z-10">
        {/* Quiet Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-xl space-y-3">
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-[-0.034em] leading-[1.06] text-[#F7F5FF]">
              {t.deploy.library.title}
            </h2>
            <p className="text-sm sm:text-base text-[#9D96B2] leading-relaxed">
              {t.deploy.library.subtitle}
            </p>
          </div>
          <div className="text-xs font-mono text-white/40 shrink-0">
            {t.deploy.library.hoverHint}
          </div>
        </div>

        {/* Monumental Featured FractalGlass Artwork Stage + Real Artwork-Derived Reflections */}
        <div className="relative mx-auto max-w-[1120px]">
          {/* Artwork-derived ambient edge reflection behind the dark glass frame (NO fake gradients) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 z-0 overflow-hidden rounded-[24px] opacity-[0.26]"
          >
            <img
              key={`ambient-${active.id}`}
              src={active.src}
              alt=""
              decoding="async"
              className="w-full h-full object-cover scale-105 blur-[36px] saturate-[1.22] transition-opacity duration-500"
            />
          </div>

          {/* Primary Artwork Frame with Official ReactDrops <FractalGlass> */}
          <div className="relative z-10 overflow-hidden border border-white/[0.12] bg-[#040208] shadow-[0_34px_90px_-24px_rgba(0,0,0,0.95)]">
            <div className="aspect-[16/9] w-full relative">
              <FractalGlass
                src={active.src}
                alt={active.alt}
                animateEntrance
                stripes={26}
                distortion={24}
                refractionBias={-0.1}
                blur={20}
                grain={0.005}
                smoothness={7.3}
                textureScale={103}
                blackPoint={0}
                whitePoint={232}
                gamma={0.78}
                edgeWidth={0}
                coverage={0.55}
                coverageMode="stripes"
                side="left"
                direction="vertical"
                hoverEffect
                hoverPreset="reveal-on-hover"
                recoveryDirection="same"
                hoverAnimation="procedural"
                hoverDuration={880}
                hoverRadius={120}
                hoverFeather={16}
                transitionBlend={0.5}
                duration={570}
                ease="power4.out"
                borderRadius={0}
                className="w-full h-full"
                style={{ width: '100%', height: '100%' }}
              />
            </div>
          </div>

          {/*
            PHYSICALLY CONVINCING ARTWORK-DERIVED STUDIO FLOOR REFLECTION
            Sits directly FLUSH against the bottom edge of the FractalGlass artwork frame.
            Vertically mirrors the ACTUAL displayed artwork pixels (bright cyan caustics,
            violet fiber-optic arcs, anodized obsidian slabs, migration bridge) onto the dark
            polished studio glass floor beneath, with dual-roughness Fresnel distance attenuation.
          */}
          <div
            aria-hidden="true"
            data-testid="artwork-optical-reflection"
            className="pointer-events-none relative z-0 mx-auto w-full h-28 sm:h-36 overflow-hidden select-none border-x border-white/[0.04]"
            style={{
              perspective: '1100px',
              maskImage:
                'linear-gradient(to bottom, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.42) 34%, rgba(0,0,0,0.12) 70%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.42) 34%, rgba(0,0,0,0.12) 70%, rgba(0,0,0,0) 100%)',
            }}
          >
            {/* Layer 1: Crisp near-contact glossy mirror of the exact artwork bottom */}
            <img
              key={`reflect-near-${active.id}`}
              src={active.src}
              alt=""
              decoding="async"
              className="absolute inset-x-0 top-0 w-full h-[210%] object-cover object-bottom opacity-68 blur-[1.2px] brightness-[0.88] contrast-[1.08] saturate-[1.22]"
              style={{
                transform: 'scaleY(-1) rotateX(12deg)',
                transformOrigin: 'top center',
              }}
            />
            {/* Layer 2: Softened studio floor roughness bounce of the exact artwork */}
            <img
              key={`reflect-far-${active.id}`}
              src={active.src}
              alt=""
              decoding="async"
              className="absolute inset-x-0 top-0 w-full h-[235%] object-cover object-bottom opacity-48 blur-[10px] brightness-[0.80] saturate-[1.28]"
              style={{
                transform: 'scaleY(-1) rotateX(20deg)',
                transformOrigin: 'top center',
              }}
            />
          </div>

          {/* Quiet Editorial Artwork Metadata directly beneath the optical reflection */}
          <div className="relative z-10 -mt-6 px-1 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.07]">
            <div className="space-y-1">
              <div className="text-base sm:text-lg font-semibold text-white tracking-[-0.018em]">
                {active.title}
              </div>
              <p className="text-xs sm:text-[13px] text-[#9D96B2] max-w-2xl leading-relaxed">
                {active.caption}
              </p>
            </div>
            <div className="font-mono text-[11px] text-[#C4B5FD] shrink-0">
              0{selectedIndex + 1} / 0{items.length} · {active.subtitle}
            </div>
          </div>
        </div>

        {/* 4-Artwork Gallery Selector Strip (each thumbnail also reflects its own actual artwork) */}
        <div className="mt-4 mx-auto max-w-[1120px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((item, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                aria-pressed={isSelected}
                className={`group text-left transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C4B5FD] ${
                  isSelected ? 'opacity-100' : 'opacity-65 hover:opacity-95'
                }`}
              >
                <div
                  className={`relative overflow-hidden border transition-colors duration-200 bg-[#05030A] ${
                    isSelected
                      ? 'border-[#C4B5FD]/45 shadow-[0_14px_36px_-14px_rgba(124,58,237,0.45)]'
                      : 'border-white/[0.08] group-hover:border-white/[0.20]'
                  }`}
                >
                  <div className="aspect-[16/9] w-full overflow-hidden">
                    <img
                      src={item.src}
                      alt={item.alt}
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                </div>

                {/* Subtle real mirrored floor glint derived from this thumbnail's own artwork */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none h-5 w-full overflow-hidden opacity-40"
                  style={{
                    maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, transparent 100%)',
                    WebkitMaskImage:
                      'linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, transparent 100%)',
                  }}
                >
                  <img
                    src={item.src}
                    alt=""
                    decoding="async"
                    className="w-full h-16 object-cover object-bottom scale-y-[-1] blur-[3px] brightness-75"
                  />
                </div>

                <div className="pt-1.5 space-y-0.5">
                  <div
                    className={`text-xs font-semibold transition-colors ${
                      isSelected ? 'text-white' : 'text-white/80 group-hover:text-white'
                    }`}
                  >
                    {item.title}
                  </div>
                  <div className="text-[11px] text-white/45">{item.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default OcdOpticalLibrarySection;
