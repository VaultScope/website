import { DepthField } from './depth-field';
import { FluidTyping } from './fluid-typing';
import { useLanguage } from '../i18n';

const DEPTH_FIELD_ARTWORKS = [
  '/assets/ocd/artwork-containers.jpg',
  '/assets/ocd/artwork-network.jpg',
  '/assets/ocd/artwork-volumes.jpg',
  '/assets/ocd/artwork-migration.jpg',
] as const;

/**
 * Dark-Purple Spatial Transition powered by the official ReactDrops <DepthField>.
 * Uses ONLY VaultScope's real bespoke studio CGI artworks on a dark obsidian-aubergine
 * canvas (#06040B) so it merges seamlessly into the surrounding architecture.
 */
export function OcdDepthTransitionSection() {
  const { t } = useLanguage();
  const copy = t.deploy.depthTransition;

  return (
    <div className="relative overflow-hidden border-b border-white/[0.06] bg-[#06040B]">
      {/* Seamless top & bottom atmospheric transition gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-20 bg-gradient-to-b from-[#06040B] to-transparent z-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-[#06040B] to-transparent z-20"
      />

      <DepthField
        images={DEPTH_FIELD_ARTWORKS}
        title={copy.title}
        subtitle={copy.subtitle}
        buttonText={copy.primaryButton}
        buttonHref="#app-store"
        secondaryButtonText={copy.secondaryButton}
        secondaryButtonHref="#plans"
        background="#06040B"
        color="#F7F5FF"
        fontFamily="var(--font-heading)"
        fontSize="clamp(2.1rem, 4.8cqw, 4.25rem)"
        count={24}
        imageSize={3.6}
        imageRadius={14}
        spread={13}
        depth={96}
        speed={4.2}
        rotationSpeed={8.5}
        height={580}
      />
    </div>
  );
}

/**
 * Selective Editorial Interactive Typographic Moment powered by the official ReactDrops <FluidTyping>.
 * Restrained dark obsidian-violet & selective cyan liquid ripple surface with full accessibility
 * and reduced-motion support.
 */
export function OcdFluidStatementSection() {
  const { t } = useLanguage();

  return (
    <section className="py-16 lg:py-24 border-b border-white/[0.06] bg-[#06040B]">
      <div className="vs-container">
        <div className="rounded-3xl overflow-hidden border border-white/[0.09] shadow-[0_28px_80px_-28px_rgba(2,1,8,0.92)]">
          <FluidTyping
            text={t.deploy.fluidTyping.lines}
            aria-label={t.deploy.fluidTyping.ariaLabel}
            theme="dark"
            palette="silk"
            backgroundColor="#06040B"
            blueColor="#7C3AED"
            lavenderColor="#C084FC"
            highlightColor="#38BDF8"
            borderRadius={24}
            height={280}
            typeSpeed={95}
            deleteSpeed={42}
            holdDuration={2200}
            loop
            cursor
            introWave
            naturalRhythm
            interactive
            interactionStrength={1.2}
          />
        </div>
      </div>
    </section>
  );
}

export default OcdDepthTransitionSection;
