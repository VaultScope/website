import { useEffect, useState } from 'react';
import { LiquidGlassLogo } from './liquid-glass-logo';
import { RefractedText } from './refracted-text';
import { useLanguage } from '../i18n';

function useDocumentTheme(): 'dark' | 'light' {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof document === 'undefined') return 'dark';
    return document.documentElement.classList.contains('light') ? 'light' : 'dark';
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const read = () => {
      setTheme(document.documentElement.classList.contains('light') ? 'light' : 'dark');
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  return theme;
}

/**
 * Architectural Brand Optical Moment.
 * Combines the official ReactDrops <LiquidGlassLogo> (using VaultScope's real /logos/vaultscope-mark.png
 * on a pure black canvas with ending="logo" so it resolves cleanly on the mark alone)
 * and the selective <RefractedText> WebGL 2.0 refracted brand headline.
 */
export function OcdBrandShowcaseSection() {
  const { t } = useLanguage();
  const theme = useDocumentTheme();
  const isLight = theme === 'light';

  return (
    <section className="relative overflow-hidden border-b border-white/[0.06] bg-black text-[#F7F5FF] py-20 sm:py-24 lg:py-28">
      {/* Subtle top and bottom edge transition into VaultScope's dark-aubergine canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-[#06040B] to-transparent z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-[#06040B] to-transparent z-10"
      />

      <div className="vs-container relative z-20 flex flex-col items-center text-center">
        {/* Official ReactDrops LiquidGlassLogo — real /logos/vaultscope-mark.png, black background, ending="logo" */}
        <div className="w-full max-w-[420px] mx-auto">
          <LiquidGlassLogo
            logo="/logos/vaultscope-mark.png"
            logoColor="original"
            ending="logo"
            theme={isLight ? 'light' : 'dark'}
            background={isLight ? '#FAFAFC' : '#000000'}
            depth={isLight ? 2.9 : 1.2}
            logoSize={196}
            logoScale={0.72}
            finalLogoScale={1}
            speed={1.35}
            maxDpr={1.5}
            height={280}
            loop={false}
            aria-label={t.deploy.brandLogo.ariaLabel}
            className="rounded-2xl"
          />
        </div>

        {/* Official ReactDrops RefractedText — selective optical brand centerpiece */}
        <div className="mt-4 w-full max-w-[1040px] mx-auto flex flex-col items-center">
          <RefractedText
            text={t.deploy.refractedHeadline.word}
            theme="dark"
            reveal
            stagger={0.55}
            liftDuration={1.75}
            ease="power4.out"
            animateBeam
            openingDuration={6.9}
            duration={13.2}
            intensity={1.2}
            dispersion={1}
            colorIntensity={1}
            fontSize="clamp(40px, 8.8vw, 136px)"
            extraBold={2.25}
            fontHeight={80}
            cornerRounding={1}
            className="max-w-full"
          />

          <p className="mt-6 text-sm sm:text-base text-[#9D96B2] max-w-lg leading-relaxed">
            {t.deploy.refractedHeadline.caption}
          </p>
          <p className="mt-2 font-mono text-[11px] text-white/40 tracking-[0.06em]">
            {t.deploy.brandLogo.caption}
          </p>
        </div>
      </div>
    </section>
  );
}

export default OcdBrandShowcaseSection;
