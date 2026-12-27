import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n';
import { Breadcrumbs } from './Shared';
import { BackdropHeroSection } from './ParallaxBackdrop';
import { BACKDROPS } from '../assets/backgrounds';

/**
 * Hero for VaultScope OCD (/deploy): brand band with a server photo behind it that scrolls slower than the page.
 */
export const OcdHero: React.FC = () => {
  const { t, locale, localePath } = useLanguage();
  const isDe = locale === 'de';
  const hero = t.deploy.hero;

  return (
    <BackdropHeroSection id="ocd-hero" backdrop={BACKDROPS.ocd}>
      <Breadcrumbs
        items={[
          { label: t.nav.infrastructure, href: '/infrastructure/' },
          { label: 'VaultScope OCD' },
        ]}
      />

      <div className="max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2.5">
          <span className="text-[13px] font-medium text-[#D9CCFF]">VaultScope OCD</span>
        </div>

        <h1 className="text-display-l text-[#FAFAFA] max-w-[18ch]">
          {hero.title}
        </h1>

        <p className="text-body-l text-[#D9CCFF] max-w-[60ch]">
          {hero.subtitle}
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-4">
          <a href="#app-store" className="vs-btn-primary px-6">
            {hero.primaryCta}
          </a>
          <Link
            to={localePath('/dashboard/new?category=odp')}
            className="py-2 text-[15px] font-medium text-[#FAFAFA] underline decoration-white/45 underline-offset-4 hover:decoration-white transition-colors"
          >
            {hero.secondaryCta}
          </Link>
          <Link
            to="https://docs.vaultscope.de/ocd/overview"
            className="py-2 text-[15px] font-medium text-[#D9CCFF] hover:text-[#FAFAFA] underline decoration-transparent hover:decoration-white underline-offset-4 transition-colors"
          >
            {isDe ? 'OCD-Dokumentation' : 'OCD Documentation'}
          </Link>
        </div>
      </div>
    </BackdropHeroSection>
  );
};
