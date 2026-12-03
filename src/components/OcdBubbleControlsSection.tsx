import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, Cpu, Lock, Network, Server, ShieldCheck } from 'lucide-react';
import {
  SoapBubbleButton,
  SoapBubbleMaterial,
  SoapBubbleMenu,
  SoapBubbleSlider,
  SoapBubbleSurface,
  SoapBubbleToggle,
} from './soap-bubble';
import { useLanguage } from '../i18n';

type ProviderId = 'managed' | 'byo' | 'hybrid';

function useIsLightTheme(): boolean {
  const [light, setLight] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('light');
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => setLight(document.documentElement.classList.contains('light'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  return light;
}

/**
 * Tactile Interactive Runtime Configurator powered by the official ReactDrops Soap Bubble UI.
 * Shares one SoapBubbleMaterial context over a dark-purple refractive backdrop so every control
 * (SoapBubbleSurface, SoapBubbleMenu, SoapBubbleToggle, SoapBubbleSlider, SoapBubbleButton)
 * stays physically coherent, fast, and aligned to VaultScope's dark/light themes.
 */
export function OcdBubbleControlsSection() {
  const { t, localePath } = useLanguage();
  const navigate = useNavigate();
  const isLight = useIsLightTheme();
  const backdropRef = useRef<HTMLDivElement>(null);

  const [provider, setProvider] = useState<ProviderId>('managed');
  const [rootless, setRootless] = useState(true);
  const [autoTls, setAutoTls] = useState(true);
  const [vcpu, setVcpu] = useState(4);

  const copy = t.deploy.bubbleControls;
  const providerLabels: Record<ProviderId, string> = {
    managed: copy.providers.managed,
    byo: copy.providers.byo,
    hybrid: copy.providers.hybrid,
  };

  const ramGb = vcpu * 2;
  const nvmeGb = vcpu * 20;

  return (
    <section className="relative overflow-hidden border-b border-white/[0.06] bg-[#06040B] text-[#F7F5FF] py-24 lg:py-32">
      {/* Real optical backdrop sampled & refracted by the Soap Bubble UI rims */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: `
            radial-gradient(48% 58% at 22% 35%, rgba(124, 58, 237, 0.24) 0%, transparent 65%),
            radial-gradient(42% 52% at 80% 62%, rgba(56, 189, 248, 0.14) 0%, transparent 62%),
            radial-gradient(60% 48% at 50% 0%, rgba(176, 123, 255, 0.12) 0%, transparent 72%),
            linear-gradient(180deg, #06040B 0%, #0C0718 52%, #06040B 100%)
          `,
        }}
      />

      <div className="vs-container relative z-10">
        <div className="max-w-2xl space-y-3 mb-12 lg:mb-16">
          <h2 className="font-heading text-3xl sm:text-4xl font-semibold tracking-[-0.032em] leading-[1.08] text-[#F7F5FF]">
            {copy.title}
          </h2>
          <p className="text-sm sm:text-base text-[#9D96B2] leading-relaxed">{copy.subtitle}</p>
        </div>

        {/* Single shared SoapBubbleMaterial context: Rainbow glass on dark, Light glass on light */}
        <SoapBubbleMaterial
          backdrop={backdropRef}
          glass={0.95}
          iridescence={isLight ? 1.35 : 2}
          filmScale={4.85}
          oilCoverage={1}
          oilEdge={18}
          thickness={480}
          drainage={0.35}
          swirl={0.5}
          refraction={0.15}
          dispersion={1}
          reflectivity={isLight ? 1.1 : 1.3}
          mirage={isLight ? 0.5 : 0.7}
          seeThrough={0.3}
          seeThroughBend={0.3}
          reach={2}
          bevel={14}
          environment="auto"
          wobble={0.4}
        >
          <SoapBubbleSurface
            radius={28}
            interactive={0.25}
            className="w-full p-6 sm:p-9 lg:p-10 text-[#F7F5FF]"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Interactive Bubble Controls */}
              <div className="lg:col-span-7 space-y-7">
                {/* Target Infrastructure Selector Menu */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-white/55">{copy.providerLabel}</div>
                    <div className="text-sm font-semibold text-white">
                      {providerLabels[provider]}
                    </div>
                  </div>

                  <SoapBubbleMenu
                    align="end"
                    label={
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-white px-1">
                        <Server className="w-3.5 h-3.5 text-[#C4B5FD]" />
                        <span>{providerLabels[provider]}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-white/60" />
                      </span>
                    }
                    items={[
                      {
                        label: copy.providers.managed,
                        icon: <Server className="w-3.5 h-3.5 text-[#C4B5FD]" />,
                        onSelect: () => setProvider('managed'),
                      },
                      {
                        label: copy.providers.byo,
                        icon: <Cpu className="w-3.5 h-3.5 text-cyan-300" />,
                        onSelect: () => setProvider('byo'),
                      },
                      {
                        label: copy.providers.hybrid,
                        icon: <Network className="w-3.5 h-3.5 text-[#B07BFF]" />,
                        onSelect: () => setProvider('hybrid'),
                      },
                    ]}
                  />
                </div>

                {/* Rootless Isolation & Edge TLS Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-white/[0.08]">
                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-white flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-[#C4B5FD]" />
                        <span>{copy.isolationLabel}</span>
                      </div>
                      <div className="text-[11px] text-white/50">
                        {rootless ? copy.isolationEnabled : copy.isolationStandard}
                      </div>
                    </div>
                    <SoapBubbleToggle
                      aria-label={copy.isolationLabel}
                      checked={rootless}
                      onCheckedChange={setRootless}
                      color="#8B5CF6"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-white flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
                        <span>{copy.autoTlsLabel}</span>
                      </div>
                      <div className="text-[11px] text-white/50">
                        {autoTls ? copy.tlsEnabled : copy.tlsInternal}
                      </div>
                    </div>
                    <SoapBubbleToggle
                      aria-label={copy.autoTlsLabel}
                      checked={autoTls}
                      onCheckedChange={setAutoTls}
                      color="#38BDF8"
                    />
                  </div>
                </div>

                {/* Compute Allocation Bubble Slider */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-white/75">{copy.scaleLabel}</span>
                    <span className="font-mono text-[#DCD0FF] tabular-nums">
                      {vcpu} {copy.vcpuUnit} · {ramGb} {copy.ramUnit} · {nvmeGb} {copy.nvmeUnit}
                    </span>
                  </div>
                  <SoapBubbleSlider
                    label={copy.scaleLabel}
                    min={1}
                    max={16}
                    step={1}
                    value={vcpu}
                    onValueChange={setVcpu}
                    from="#7C3AED"
                    to="#38BDF8"
                  />
                </div>
              </div>

              {/* Right Live Topology Readout + Action Buttons */}
              <div className="lg:col-span-5 lg:border-l lg:border-white/[0.08] lg:pl-9 space-y-6">
                <div className="space-y-3 font-mono text-xs">
                  <div className="text-[11px] text-white/45">{copy.activeTopology}</div>
                  <div className="text-base font-sans font-semibold text-white">
                    {providerLabels[provider]}
                  </div>
                  <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/[0.07]">
                    <div>
                      <div className="text-lg font-semibold text-white tabular-nums">{vcpu}</div>
                      <div className="text-[10px] text-white/45">{copy.vcpuUnit}</div>
                    </div>
                    <div>
                      <div className="text-lg font-semibold text-white tabular-nums">{ramGb}</div>
                      <div className="text-[10px] text-white/45">{copy.ramUnit}</div>
                    </div>
                    <div>
                      <div className="text-lg font-semibold text-white tabular-nums">{nvmeGb}</div>
                      <div className="text-[10px] text-white/45">{copy.nvmeUnit}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <SoapBubbleButton
                    onClick={() => navigate(localePath('/dashboard/new?category=odp'))}
                    className="px-5 py-2.5 text-xs font-medium text-white"
                  >
                    <span className="inline-flex items-center gap-2">
                      <span>{copy.deployAction}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </SoapBubbleButton>

                  <a
                    href="#app-store"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium text-white/75 hover:text-white transition-colors"
                  >
                    <span>{copy.inspectAction}</span>
                  </a>
                </div>
              </div>
            </div>
          </SoapBubbleSurface>
        </SoapBubbleMaterial>
      </div>
    </section>
  );
}

export default OcdBubbleControlsSection;
