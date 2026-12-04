import { useState } from 'react';
import { Activity, Cpu, Layers, MoreHorizontal, ShieldCheck, Sparkles } from 'lucide-react';
import {
  GlassMenu,
  GlassMenuContent,
  GlassMenuItem,
  GlassMenuTrigger,
  GlassProgressiveBlur,
  GlassSlider,
  GlassSwitch,
  GlassToolbarButton,
  OcdGlassButton,
  OcdGlassGroup,
  OcdGlassPanel,
  OcdGlassPhaseNav,
  OcdGlassSceneProvider,
  useLiquidGlassSupport,
  type GlassDiagnostic,
} from '../components/OcdLiquidGlass';
import { AtmosphericBackdrop } from '../components/AtmosphericBackdrop';
import { useLanguage } from '../i18n';

/**
 * Isolated optical evaluation workbench for @glass-sdk/liquid-glass@~0.0.2 over VaultScope's
 * dark-purple aubergine atmosphere. Evaluates GlassSurface, GlassButton, GlassToolbar,
 * GlassTabs, GlassMenu, GlassSlider, GlassSwitch, GlassProgressiveBlur, and embedded filaments.
 */
export function LiquidGlassLab() {
  const { t } = useLanguage();
  const lab = t.deploy.glassLab;

  const [selectedTab, setSelectedTab] = useState('clear');
  const [refractionPx, setRefractionPx] = useState(60);
  const [filamentsEnabled, setFilamentsEnabled] = useState(true);
  const [lastDiagnostic, setLastDiagnostic] = useState<string | null>(null);
  const webGpuSupported = useLiquidGlassSupport();

  const handleDiagnostic = (diag: GlassDiagnostic) => {
    setLastDiagnostic(
      String((diag as { type?: string; message?: string })?.type || lab.activeStatus),
    );
  };

  return (
    <div className="relative min-h-screen text-[var(--fg)] pt-24 pb-20 overflow-hidden">
      <AtmosphericBackdrop variant="storefront" />

      <div className="relative z-10 vs-container space-y-10">
        <header className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-bright)]">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{lab.eyebrow}</span>
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--fg)]">
            {lab.title}
          </h1>
          <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
            {lab.subtitlePrefix}
            <code className="font-mono text-[var(--accent-bright)]">&lt;GlassContent&gt;</code>
            {lab.subtitleSuffix}
          </p>
        </header>

        {/* Bounded GlassScene with explicit high-contrast dark-purple/cyan GlassContent */}
        <div className="rounded-3xl border border-[var(--line)] overflow-hidden shadow-[0_32px_90px_-30px_rgba(0,0,0,0.9)]">
          <OcdGlassSceneProvider
            isolated
            material="clear"
            appearance="dark"
            onDiagnostic={handleDiagnostic}
            className="relative p-8 sm:p-12 min-h-[540px]"
            backdropContent={
              <div
                aria-hidden="true"
                className="w-full h-full bg-[#090613]"
                style={{
                  backgroundImage: `
                    radial-gradient(circle at 18% 26%, rgba(124, 58, 237, 0.55) 0%, transparent 42%),
                    radial-gradient(circle at 82% 70%, rgba(56, 189, 248, 0.34) 0%, transparent 40%),
                    radial-gradient(circle at 52% 48%, rgba(176, 123, 255, 0.24) 0%, transparent 46%),
                    linear-gradient(to right, rgba(220, 208, 255, 0.14) 1px, transparent 1px),
                    linear-gradient(to bottom, rgba(220, 208, 255, 0.14) 1px, transparent 1px)
                  `,
                  backgroundSize: '100% 100%, 100% 100%, 100% 100%, 36px 36px, 36px 36px',
                }}
              />
            }
          >
            {webGpuSupported && <GlassProgressiveBlur edge="bottom" size={72} blur={16} />}

            <div className="relative z-10 space-y-8 pointer-events-auto">
              {/* Row 1: GlassTabs + GlassToolbar + GlassMenu */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <OcdGlassPhaseNav
                  ariaLabel={lab.presetsAriaLabel}
                  value={selectedTab}
                  onValueChange={setSelectedTab}
                  material="clear"
                  items={[
                    { value: 'clear', num: '01', label: lab.tabClear },
                    { value: 'regular', num: '02', label: lab.tabRegular },
                    { value: 'filaments', num: '03', label: lab.tabFilaments },
                  ]}
                />

                <div className="flex flex-wrap items-center gap-3">
                  <OcdGlassGroup material="clear" ariaLabel={lab.actionsAriaLabel}>
                    {webGpuSupported ? (
                      <>
                        <GlassToolbarButton
                          size="default"
                          onClick={() => setSelectedTab('clear')}
                        >
                          <Cpu className="w-3.5 h-3.5 text-[#C4B5FD]" />
                          <span>{lab.refractClear}</span>
                        </GlassToolbarButton>
                        <GlassToolbarButton
                          size="default"
                          onClick={() => setSelectedTab('filaments')}
                        >
                          <Layers className="w-3.5 h-3.5 text-[#38BDF8]" />
                          <span>{lab.filamentsButton}</span>
                        </GlassToolbarButton>
                      </>
                    ) : (
                      <>
                        <OcdGlassButton onClick={() => setSelectedTab('clear')}>
                          <Cpu className="w-3.5 h-3.5 text-[#C4B5FD]" />
                          <span>{lab.refractClear}</span>
                        </OcdGlassButton>
                        <OcdGlassButton onClick={() => setSelectedTab('filaments')}>
                          <Layers className="w-3.5 h-3.5 text-[#38BDF8]" />
                          <span>{lab.filamentsButton}</span>
                        </OcdGlassButton>
                      </>
                    )}
                  </OcdGlassGroup>

                  {webGpuSupported && (
                    <GlassMenu>
                      <GlassMenuTrigger
                        render={<OcdGlassButton size="icon" aria-label={lab.optionsAriaLabel} />}
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </GlassMenuTrigger>
                      <GlassMenuContent material="regular" side="bottom" align="end">
                        <GlassMenuItem onClick={() => setRefractionPx(60)}>
                          {lab.refraction60}
                        </GlassMenuItem>
                        <GlassMenuItem onClick={() => setRefractionPx(32)}>
                          {lab.refraction32}
                        </GlassMenuItem>
                        <GlassMenuItem onClick={() => setFilamentsEnabled((v) => !v)}>
                          {filamentsEnabled ? lab.hideFilaments : lab.showFilaments}
                        </GlassMenuItem>
                      </GlassMenuContent>
                    </GlassMenu>
                  )}
                </div>
              </div>

              {/* Row 2: Three GlassSurface Optical Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <OcdGlassPanel
                  material="clear"
                  radius={24}
                  refraction={refractionPx}
                  interactive
                  filaments={filamentsEnabled ? 'hero' : false}
                  className="p-6"
                  contentClassName="space-y-3"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#DCD0FF]">
                    <span>
                      {lab.slabBadgePrefix}
                      {refractionPx}
                      {lab.slabBadgeSuffix}
                    </span>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  </div>
                  <h2 className="text-lg font-semibold text-white">{lab.slabTitle}</h2>
                  <p className="text-xs text-white/80 leading-relaxed">{lab.slabDesc}</p>
                </OcdGlassPanel>

                <OcdGlassPanel
                  material="regular"
                  radius={24}
                  refraction={refractionPx}
                  interactive
                  filaments={filamentsEnabled ? 'panel' : false}
                  className="p-6"
                  contentClassName="space-y-3"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#C4B5FD]">
                    <span>{lab.inspectorBadge}</span>
                    <Activity className="w-4 h-4 text-[#38BDF8]" />
                  </div>
                  <h2 className="text-lg font-semibold text-white">{lab.inspectorTitle}</h2>
                  <p className="text-xs text-white/80 leading-relaxed">{lab.inspectorDesc}</p>
                </OcdGlassPanel>

                <OcdGlassPanel
                  material="clear"
                  radius={24}
                  refraction={refractionPx}
                  tint="#7c3aed"
                  interactive
                  filaments={filamentsEnabled ? 'migration' : false}
                  className="p-6"
                  contentClassName="space-y-3"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#7DD3FC]">
                    <span>{lab.controlsBadge}</span>
                    <span>{webGpuSupported ? lab.engineWebGpu : lab.engineCss}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-white">{lab.controlsTitle}</h2>
                  <div className="font-mono text-[11px] text-white/75 space-y-2">
                    <div>
                      {lab.modeLabel}: {selectedTab} · {lab.engineLabel}:{' '}
                      {lastDiagnostic || lab.readyStatus}
                    </div>
                    {webGpuSupported ? (
                      <div className="space-y-3 pt-1">
                        <label className="flex items-center justify-between gap-3 text-[11px]">
                          <span>{lab.internalFilaments}</span>
                          <GlassSwitch
                            checked={filamentsEnabled}
                            onCheckedChange={setFilamentsEnabled}
                            tint="#7c3aed"
                          />
                        </label>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-white/60">
                            <span>{lab.refractionDisplacement}</span>
                            <span>{refractionPx}px</span>
                          </div>
                          <GlassSlider
                            aria-label={lab.refractionDisplacement}
                            value={refractionPx}
                            min={12}
                            max={90}
                            step={2}
                            tint="#7c3aed"
                            onValueChange={(v) => setRefractionPx(Math.round(v))}
                          />
                        </div>
                      </div>
                    ) : (
                      <div>{lab.fallbackNotice}</div>
                    )}
                  </div>
                </OcdGlassPanel>
              </div>
            </div>
          </OcdGlassSceneProvider>
        </div>
      </div>
    </div>
  );
}

export default LiquidGlassLab;
