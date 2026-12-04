import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll } from 'framer-motion';
import { useLanguage } from '../i18n';
import type { FluidRegionId } from './OcdFluidCore';
import {
  OcdGlassPanel,
  OcdGlassPhaseNav,
  OcdGlassSceneProvider,
} from './OcdLiquidGlass';
import { ViewportMount } from './ViewportMount';

const LazyOcdFluidCore = lazy(() => import('./OcdFluidCore'));

interface OcdHowItWorksSectionProps {
  isDe?: boolean;
}

/**
 * Monumental Centered Fluid Core Storytelling Stage.
 * Full-bleed obsidian-aubergine gallery composition: the sculptural viscoelastic Fluid Core
 * holds the center of the frame while restrained editorial typography and transparent
 * @glass-sdk/liquid-glass controls stay quiet and badge-free.
 */
export function OcdHowItWorksSection(_props: OcdHowItWorksSectionProps) {
  const { t, locale } = useLanguage();
  const fc = t.deploy.fluidCore;

  const sectionRef = useRef<HTMLElement>(null);
  const scrollProgressRef = useRef<number>(0.16);
  const [activeStage, setActiveStage] = useState<number>(0);
  const [progressValue, setProgressValue] = useState<number>(0.16);
  const [hoveredRegion, setHoveredRegion] = useState<FluidRegionId | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  useEffect(() => {
    if (typeof scrollYProgress?.on !== 'function') return;
    return scrollYProgress.on('change', (val) => {
      const el = sectionRef.current;
      if (el && typeof window !== 'undefined' && el.offsetHeight - window.innerHeight <= 120) {
        return;
      }
      const clamped = Math.max(0, Math.min(1, val));
      scrollProgressRef.current = clamped;

      const stage = clamped < 0.34 ? 0 : clamped < 0.66 ? 1 : 2;
      setActiveStage((prev) => (prev === stage ? prev : stage));
      setProgressValue((prev) => (Math.abs(prev - clamped) >= 0.015 ? clamped : prev));
    });
  }, [scrollYProgress]);

  const jumpToStage = useCallback((stageIdx: number) => {
    const el = sectionRef.current;
    const targetP = stageIdx === 0 ? 0.16 : stageIdx === 1 ? 0.5 : 0.81;
    scrollProgressRef.current = targetP;
    setActiveStage(stageIdx);
    setProgressValue(targetP);

    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const scrollableDistance = el.offsetHeight - window.innerHeight;
    if (scrollableDistance > 120) {
      const absoluteTop = window.scrollY + rect.top;
      window.scrollTo({
        top: absoluteTop + scrollableDistance * targetP,
        behavior: 'smooth',
      });
    }
  }, []);

  const phaseKey = activeStage === 0 ? 'deploy' : activeStage === 1 ? 'manage' : 'migrate';
  const handlePhaseChange = useCallback(
    (val: string) => {
      if (val === 'deploy') jumpToStage(0);
      else if (val === 'manage') jumpToStage(1);
      else if (val === 'migrate') jumpToStage(2);
    },
    [jumpToStage],
  );

  const stageCopy =
    activeStage === 0
      ? fc.stages.deploy
      : activeStage === 1
        ? fc.stages.manage
        : fc.stages.migrate;

  const hoveredCaption = hoveredRegion ? fc.regions[hoveredRegion] : null;

  const fluidCoreBackdrop = (
    <ViewportMount
      unmountWhenFar
      rootMargin="60px 0px"
      minHeight="100%"
      className="w-full h-full bg-[#06040B] pointer-events-auto"
    >
      <Suspense
        fallback={
          <div className="w-full h-full flex items-center justify-center text-xs text-[#A1A1AA]">
            {fc.initializing}
          </div>
        }
      >
        <LazyOcdFluidCore
          scrollProgressRef={scrollProgressRef}
          activeStage={activeStage}
          isDe={locale === 'de'}
          onHoverRegion={setHoveredRegion}
        />
      </Suspense>
    </ViewportMount>
  );

  return (
    <section
      id="how-ocd-works"
      ref={sectionRef}
      className="relative scroll-mt-16 border-b border-white/[0.06] bg-[#06040B] text-[#F7F5FF] lg:min-h-[340vh]"
    >
      <OcdGlassSceneProvider
        isolated
        material="clear"
        appearance="dark"
        backdropContent={fluidCoreBackdrop}
        className="lg:sticky lg:top-14 lg:h-[calc(100svh-3.5rem)] min-h-[760px] overflow-hidden"
      >
        <div className="w-full h-full min-h-[760px] flex flex-col justify-between relative pointer-events-none">
          {/* Subtle Top & Bottom Framing Vignette — keeps the center sculpture pure and unobstructed */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1]"
            style={{
              background:
                'linear-gradient(180deg, rgba(6,4,11,0.72) 0%, rgba(6,4,11,0.0) 18%, rgba(6,4,11,0.0) 64%, rgba(6,4,11,0.88) 100%)',
            }}
          />

          {/* Top-Center Quiet Liquid Glass Phase Switcher */}
          <div className="relative z-20 vs-container pt-8 sm:pt-10 flex justify-center">
            <div className="pointer-events-auto">
              <OcdGlassPhaseNav
                ariaLabel={fc.ariaLabel}
                value={phaseKey}
                onValueChange={handlePhaseChange}
                material="clear"
                items={[
                  { value: 'deploy', label: fc.phases.deploy },
                  { value: 'manage', label: fc.phases.manage },
                  { value: 'migrate', label: fc.phases.migrate },
                ]}
              />
            </div>
          </div>

          {/* Bottom Editorial Caption + Quiet Contextual Hover Whisper */}
          <div className="relative z-20 vs-container pb-10 sm:pb-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
              <div className="max-w-[460px] pointer-events-auto">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={phaseKey}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-3"
                  >
                    <h2 className="font-heading text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold tracking-[-0.036em] leading-[1.04] text-[#F7F5FF]">
                      {stageCopy.line1}
                      <br />
                      <span className="text-white/48">{stageCopy.line2}</span>
                    </h2>
                    <p className="text-sm sm:text-[15px] text-[#A8A1BE] leading-relaxed max-w-[42ch]">
                      {stageCopy.body}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Whisper-Quiet Contextual Hover Overlay — appears ONLY when hovering a Fluid Core region */}
              <div className="hidden md:flex items-end justify-end min-h-[86px] w-[320px]">
                <AnimatePresence mode="wait">
                  {hoveredCaption && (
                    <motion.div
                      key={hoveredRegion}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.18 }}
                      className="w-full pointer-events-auto"
                    >
                      <OcdGlassPanel
                        material="clear"
                        radius={18}
                        refraction={44}
                        filaments={false}
                        className="px-5 py-4"
                      >
                        <div className="text-xs font-medium text-white">
                          {hoveredCaption.title}
                        </div>
                        <p className="text-[12px] text-white/65 leading-relaxed mt-1">
                          {hoveredCaption.summary}
                        </p>
                      </OcdGlassPanel>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Minimalist Hairline Progress Track */}
            <div
              aria-hidden="true"
              className="hidden lg:block mt-7 w-full h-px bg-white/[0.08] overflow-hidden"
            >
              <div
                className="h-full bg-gradient-to-r from-[#7C3AED] via-[#C4B5FD] to-[#38BDF8] transition-all duration-150"
                style={{ width: `${Math.max(4, Math.round(progressValue * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </OcdGlassSceneProvider>
    </section>
  );
}

export default OcdHowItWorksSection;
