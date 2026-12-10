import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Database,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  Network,
  RefreshCw,
  Server,
} from 'lucide-react';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import { GlassFilaments } from './GlassFilaments';
import { OcdGlassButton, OcdGlassSceneProvider } from './OcdLiquidGlass';

interface OcdHeroShowcaseProps {
  isDe?: boolean;
}

type ShowcaseTab = 'apps' | 'groups' | 'migrate';

const LIVE_APPS = [
  {
    name: 'Nodvard Deck',
    slug: 'nodvard-deck',
    image: 'ghcr.io/nodvard/deck-pelican:0.15.2',
    domain: 'deck-7f3a.vaultscope.dev',
    node: 'fsn1-managed-01',
    ram: '412 MB',
    cpu: '0.18 vCPU',
    storage: '4.2 GB Enterprise HDD',
  },
  {
    name: 'Forgejo Git',
    slug: 'forgejo',
    image: 'codeberg.org/forgejo/forgejo:10-rootless',
    domain: 'git-live.vaultscope.dev',
    node: 'fsn1-managed-01',
    ram: '108 MB',
    cpu: '0.05 vCPU',
    storage: '15.0 GB Enterprise HDD',
  },
  {
    name: 'Vaultwarden',
    slug: 'vaultwarden',
    image: 'vaultwarden/server:1.32',
    domain: 'vault.example.eu',
    node: 'byo-vps-fra1',
    ram: '64 MB',
    cpu: '0.04 vCPU',
    storage: '1.1 GB Enterprise HDD',
  },
  {
    name: 'Immich Photos',
    slug: 'immich',
    image: 'ghcr.io/immich-app/immich-server:v1.119',
    domain: 'photos.example.eu',
    node: 'byo-vps-fra1',
    ram: '1.42 GB',
    cpu: '0.65 vCPU',
    storage: '218 GB Enterprise HDD',
  },
  {
    name: 'PostgreSQL 16',
    slug: 'postgres',
    image: 'postgres:16-alpine',
    domain: 'vs_ocd_prod · internal',
    node: 'fsn1-managed-01',
    ram: '256 MB',
    cpu: '0.11 vCPU',
    storage: '18.4 GB Enterprise HDD',
  },
];

/**
 * Section 1 — Monumental Centered OCD Software Keynote Showcase.
 * Pure, restrained editorial typography above a wide, perspective-angled 3D presentation
 * of the actual VaultScope OCD control plane floating in an atmospheric dark-aubergine
 * studio environment. Zero badge bloat, zero floating clutter, zero Fluid Core in the Hero.
 */
export function OcdHeroShowcase(_props: OcdHeroShowcaseProps) {
  const { t } = useLanguage();
  const hero = t.deploy.hero;

  const sectionRef = useRef<HTMLElement>(null);
  const deviceRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<ShowcaseTab>('apps');
  const [selectedAppIdx, setSelectedAppIdx] = useState(0);

  // Smooth continuous sideways perspective rotation + subtle pointer & scroll parallax
  useEffect(() => {
    const section = sectionRef.current;
    const device = deviceRef.current;
    if (!section || !device) return;
    if (typeof window === 'undefined' || /jsdom/i.test(window.navigator?.userAgent || '')) {
      return;
    }

    const reducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let pointerX = 0;
    let pointerY = 0;
    let isHovered = false;
    let curRotY = -9.5;
    let curRotX = 7.2;
    let curFloatY = 0;
    let curSheenX = 46;
    let curSheenY = 16;

    const onPointerMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = (e.clientX - rect.left) / rect.width - 0.5;
      pointerY = (e.clientY - rect.top) / rect.height - 0.5;
    };
    const onPointerEnter = () => {
      isHovered = true;
    };
    const onPointerLeave = () => {
      isHovered = false;
      pointerX = 0;
      pointerY = 0;
    };

    section.addEventListener('pointermove', onPointerMove);
    section.addEventListener('pointerenter', onPointerEnter);
    section.addEventListener('pointerleave', onPointerLeave);

    if (reducedMotion) {
      device.style.transform = 'rotateY(-8deg) rotateX(6deg) translate3d(0px, 0px, 0px)';
      return () => {
        section.removeEventListener('pointermove', onPointerMove);
        section.removeEventListener('pointerenter', onPointerEnter);
        section.removeEventListener('pointerleave', onPointerLeave);
      };
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      const rect = section.getBoundingClientRect();
      const scrollRatio = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));

      // Calm horizontal studio turntable sway that gently levels as you scroll down
      const idleRotY = -9.5 + Math.sin(elapsed * 0.3) * 3.8 + scrollRatio * 8.5;
      const idleRotX = 7.2 + Math.cos(elapsed * 0.24) * 1.1 - scrollRatio * 5.2;
      const idleFloat = Math.sin(elapsed * 0.55) * 4.0 - scrollRatio * 14;

      const targetRotY = idleRotY + pointerX * (isHovered ? 12 : 4);
      const targetRotX = idleRotX - pointerY * (isHovered ? 7 : 2.5);
      const targetFloatY = idleFloat + (isHovered ? -3 : 0);

      curRotY += (targetRotY - curRotY) * 0.05;
      curRotX += (targetRotX - curRotX) * 0.05;
      curFloatY += (targetFloatY - curFloatY) * 0.05;

      const rotZ = -0.45 + (curRotY + 9.5) * 0.028;
      device.style.transform = `rotateY(${curRotY.toFixed(2)}deg) rotateX(${curRotX.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) translate3d(0px, ${curFloatY.toFixed(2)}px, 0px)`;

      if (sheenRef.current) {
        const targetSX = 46 + pointerX * 54 + Math.sin(elapsed * 0.32) * 10;
        const targetSY = 14 + pointerY * 36;
        curSheenX += (targetSX - curSheenX) * 0.06;
        curSheenY += (targetSY - curSheenY) * 0.06;
        sheenRef.current.style.background = `radial-gradient(780px circle at ${curSheenX.toFixed(1)}% ${curSheenY.toFixed(1)}%, rgba(244, 240, 255, ${isHovered ? '0.09' : '0.05'}), rgba(124, 58, 237, 0.02) 44%, transparent 72%)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerenter', onPointerEnter);
      section.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const selectedApp = LIVE_APPS[selectedAppIdx] || LIVE_APPS[0];

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden border-b border-white/[0.06] bg-[#06040B] text-[#F7F5FF] pt-28 pb-24 lg:pt-32 lg:pb-32"
    >
      {/* Architectural Overhead Studio Light Beam — restrained dark-aubergine depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-12%] left-1/2 -translate-x-1/2 w-[1120px] h-[540px] opacity-85"
        style={{
          background:
            'radial-gradient(52% 68% at 50% 18%, rgba(124, 58, 237, 0.20) 0%, rgba(44, 20, 86, 0.16) 46%, transparent 78%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-8%] left-1/2 -translate-x-1/2 w-[960px] h-[300px] opacity-65"
        style={{
          background:
            'radial-gradient(56% 65% at 50% 70%, rgba(139, 92, 246, 0.14) 0%, rgba(56, 189, 248, 0.04) 48%, transparent 78%)',
        }}
      />

      <div className="vs-container relative z-10">
        {/* Centered Editorial Opening — Pure Headline, One Calm Sentence, Two Liquid Glass Actions */}
        <OcdGlassSceneProvider
          isolated
          material="clear"
          appearance="dark"
          className="max-w-3xl mx-auto text-center"
          backdropContent={
            <div
              aria-hidden="true"
              className="w-full h-full"
              style={{
                background:
                  'radial-gradient(60% 70% at 50% 35%, rgba(124, 58, 237, 0.16) 0%, transparent 72%)',
              }}
            />
          }
        >
          <div className="space-y-6 pointer-events-auto">
            <h1 className="font-heading text-4xl sm:text-6xl lg:text-[4.35rem] font-semibold tracking-[-0.042em] leading-[1.01] text-[#F7F5FF]">
              {hero.headlineLine1}
              <br />
              <span className="bg-gradient-to-b from-[#EDE6FF] via-[#C4B5FD] to-[#8C79B8] bg-clip-text text-transparent">
                {hero.headlineLine2}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#9D96B2] leading-relaxed max-w-[540px] mx-auto">
              {hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <a
                href="#how-ocd-works"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium transition-all border border-[#DCD0FF]/25 shadow-[0_1px_0_rgba(255,255,255,0.22)_inset,0_16px_38px_-14px_rgba(124,58,237,0.85)]"
              >
                <span>{hero.exploreCta}</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <LocaleLink to="/dashboard/odp">
                <OcdGlassButton
                  material="clear"
                  radius="capsule"
                  refraction={44}
                  className="h-11 px-6 text-sm text-white/95"
                >
                  <span>{hero.getStartedCta}</span>
                </OcdGlassButton>
              </LocaleLink>
            </div>
          </div>
        </OcdGlassSceneProvider>

        {/* Monumental Perspective Presentation of the Actual OCD Application Interface */}
        <div
          className="mt-14 sm:mt-16 lg:mt-20 mx-auto max-w-[1040px]"
          style={{ perspective: '2200px' }}
        >
          <OcdGlassSceneProvider
            isolated
            material="clear"
            appearance="dark"
            className="relative"
            backdropContent={
              <div
                aria-hidden="true"
                className="w-full h-full bg-[#06040B]"
                style={{
                  background:
                    'radial-gradient(60% 55% at 50% 42%, rgba(124, 58, 237, 0.16) 0%, rgba(12, 8, 22, 0.85) 55%, #06040B 100%)',
                }}
              />
            }
          >
            <div
              ref={deviceRef}
              className="relative w-full select-none will-change-transform pointer-events-auto"
              style={{
                transformStyle: 'preserve-3d',
                transform: 'rotateY(-9.5deg) rotateX(7.2deg) rotateZ(-0.45deg)',
              }}
            >
              {/* Deep Grounded Studio Cast Shadow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 -bottom-14 h-28 rounded-full blur-3xl opacity-95"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(1,0,5,0.98) 0%, rgba(64,24,132,0.34) 52%, transparent 80%)',
                  transform: 'translateZ(-64px) rotateX(82deg)',
                }}
              />

              {/* Machined Dark-Aubergine Chassis Depth Plate */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[22px] border border-[#C4B5FD]/14 bg-gradient-to-br from-[#23163D] via-[#100A1D] to-[#06040B]"
                style={{
                  transform: 'translateZ(-20px) translateX(10px) translateY(12px)',
                  boxShadow:
                    '0 50px 120px rgba(1,0,6,0.96), inset 0 1px 0 rgba(220,208,255,0.16)',
                }}
              />

              {/* Primary Optical Glass Frame Containing the Actual OCD Control Plane */}
              <div className="relative rounded-[22px] border border-[#DCD0FF]/20 bg-[#0A0713]/92 backdrop-blur-2xl overflow-hidden shadow-[0_36px_100px_rgba(2,1,8,0.94),inset_0_1px_0_rgba(255,255,255,0.20),inset_0_-1px_0_rgba(124,58,237,0.20)]">
                {/* Whisper-Subtle Embedded Optical Filaments Inside the Outer Glass Frame */}
                <GlassFilaments variant="hero" className="z-[1] opacity-55" />

                {/* Dynamic Studio Specular Sweep */}
                <div
                  ref={sheenRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30"
                />

                {/* Top Application Chrome Bar */}
                <div className="relative z-10 flex items-center justify-between px-5 py-3.5 border-b border-white/[0.07] bg-[#100A1F]/80">
                  <div className="flex items-center gap-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-white/[0.15]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-white/[0.15]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-white/[0.15]" />
                    </div>
                    <span className="hidden sm:inline font-mono text-[11px] text-white/45">
                      vaultscope.de/dashboard/odp
                    </span>
                  </div>

                  {/* Interactive Control Plane Mode Switcher */}
                  <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px]">
                    {(
                      [
                        { id: 'apps', label: hero.tabs.apps },
                        { id: 'groups', label: hero.tabs.groups },
                        { id: 'migrate', label: hero.tabs.migrate },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3.5 py-1 rounded-full font-medium transition-colors cursor-pointer ${
                          activeTab === tab.id
                            ? 'bg-[#7C3AED] text-white'
                            : 'text-white/55 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Inner Application Body — Recognizable OCD Dashboard Architecture */}
                <div className="relative z-10 grid grid-cols-12 min-h-[420px] sm:min-h-[450px]">
                  {/* Left Sidebar: Providers & Groups */}
                  <div className="hidden sm:flex sm:col-span-4 lg:col-span-3 flex-col justify-between border-r border-white/[0.06] bg-[#080510]/85 p-4">
                    <div className="space-y-6">
                      <div>
                        <div className="text-[11px] font-medium text-white/40 mb-2.5 px-2">
                          {hero.sidebar.infrastructure}
                        </div>
                        <div className="space-y-1.5">
                          <div className="px-2.5 py-2 rounded-xl bg-white/[0.04] border border-[#B07BFF]/25">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Server className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
                                <div className="min-w-0">
                                  <div className="text-xs font-medium text-white truncate">
                                    FSN1 Managed
                                  </div>
                                  <div className="text-[10px] font-mono text-white/40 truncate">
                                    fsn1.vaultscope.dev
                                  </div>
                                </div>
                              </div>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                            </div>
                          </div>

                          <div className="px-2.5 py-2 rounded-xl bg-white/[0.015] border border-white/[0.06]">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Cpu className="w-3.5 h-3.5 text-cyan-400/80 shrink-0" />
                                <div className="min-w-0">
                                  <div className="text-xs font-medium text-white/85 truncate">
                                    BYO-VPS · FRA1
                                  </div>
                                  <div className="text-[10px] font-mono text-white/40 truncate">
                                    Docker Engine v27
                                  </div>
                                </div>
                              </div>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80 shrink-0" />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-medium text-white/40 mb-2.5 px-2">
                          {hero.sidebar.applicationGroups}
                        </div>
                        <div className="space-y-1 text-xs">
                          <button
                            type="button"
                            onClick={() => setActiveTab('groups')}
                            className="w-full px-2.5 py-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] text-white/85 flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span className="flex items-center gap-2 font-mono text-[11px]">
                              <Layers className="w-3.5 h-3.5 text-[#B07BFF]" />
                              prod-cloud-stack
                            </span>
                            <span className="text-[10px] text-white/40">3</span>
                          </button>
                          <div className="px-2.5 py-1.5 text-white/50 flex items-center justify-between font-mono text-[11px]">
                            <span className="flex items-center gap-2">
                              <Network className="w-3.5 h-3.5 text-cyan-400/75" />
                              vs_ocd_prod
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-white/[0.06] text-[11px] text-white/40 flex items-center justify-between">
                      <span>{hero.sidebar.providersOnline}</span>
                      <span className="text-emerald-400">{hero.sidebar.runningCount}</span>
                    </div>
                  </div>

                  {/* Main Control Plane Workspace */}
                  <div className="col-span-12 sm:col-span-8 lg:col-span-9 p-5 sm:p-6 flex flex-col justify-between bg-[#0B0815]/80">
                    {activeTab === 'apps' && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {hero.appsView.title}
                            </div>
                            <div className="text-xs text-white/45 mt-0.5">
                              {hero.appsView.subtitle}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('migrate')}
                            className="px-3 py-1.5 rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-[#C4B5FD]/40 text-xs text-white/80 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3 text-[#C4B5FD]" />
                            {hero.appsView.migrateStack}
                          </button>
                        </div>

                        <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                          {LIVE_APPS.map((app, i) => {
                            const selected = i === selectedAppIdx;
                            return (
                              <button
                                key={app.slug}
                                type="button"
                                onClick={() => setSelectedAppIdx(i)}
                                className={`w-full text-left px-3 py-3 transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                                  selected ? 'bg-[#7C3AED]/14' : 'hover:bg-white/[0.025]'
                                }`}
                              >
                                <div className="min-w-0 flex items-center gap-3">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                                  <div className="min-w-0">
                                    <div className="text-xs sm:text-[13px] font-medium text-white truncate">
                                      {app.name}
                                    </div>
                                    <div className="text-[11px] font-mono text-white/45 truncate">
                                      {app.domain}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right shrink-0 font-mono">
                                  <div className="text-[11px] text-white/80">
                                    {app.cpu} · {app.ram}
                                  </div>
                                  <div className="text-[10px] text-white/40">{app.node}</div>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between gap-3 text-[11px] font-mono text-white/45 pt-1">
                          <span className="truncate">{selectedApp.image}</span>
                          <span className="text-white/70 shrink-0">{selectedApp.storage}</span>
                        </div>
                      </div>
                    )}

                    {activeTab === 'groups' && (
                      <div className="space-y-5">
                        <div>
                          <div className="text-sm font-semibold text-white">
                            {hero.groupsView.title}
                          </div>
                          <div className="text-xs text-white/45 mt-0.5">
                            {hero.groupsView.subtitle}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3.5 rounded-xl border border-white/[0.07] bg-white/[0.02] flex items-center gap-3">
                            <Database className="w-4 h-4 text-cyan-400 shrink-0" />
                            <div>
                              <div className="text-xs font-medium text-white">PostgreSQL 16</div>
                              <div className="text-[11px] text-white/45">
                                {hero.groupsView.nvmeVolume}
                              </div>
                            </div>
                          </div>
                          <div className="p-3.5 rounded-xl border border-white/[0.07] bg-white/[0.02] flex items-center gap-3">
                            <KeyRound className="w-4 h-4 text-emerald-400 shrink-0" />
                            <div>
                              <div className="text-xs font-medium text-white">
                                {hero.groupsView.sharedSecrets}
                              </div>
                              <div className="text-[11px] text-white/45">
                                {hero.groupsView.sharedSecretsDesc}
                              </div>
                            </div>
                          </div>
                          <div className="p-3.5 rounded-xl border border-white/[0.07] bg-white/[0.02] flex items-center gap-3">
                            <Globe className="w-4 h-4 text-[#C4B5FD] shrink-0" />
                            <div>
                              <div className="text-xs font-medium text-white">
                                {hero.groupsView.automatedTls}
                              </div>
                              <div className="text-[11px] text-white/45">
                                {hero.groupsView.automatedTlsDesc}
                              </div>
                            </div>
                          </div>
                          <div className="p-3.5 rounded-xl border border-white/[0.07] bg-white/[0.02] flex items-center gap-3">
                            <HardDrive className="w-4 h-4 text-[#B07BFF] shrink-0" />
                            <div>
                              <div className="text-xs font-medium text-white">
                                {hero.groupsView.persistentVolumes}
                              </div>
                              <div className="text-[11px] text-white/45">
                                {hero.groupsView.persistentVolumesDesc}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl border border-white/[0.07] bg-[#06040B] p-4 font-mono text-[11px] text-white/65 space-y-1">
                          <div className="text-white/35">{hero.groupsView.composeComment}</div>
                          <div>services:</div>
                          <div className="pl-3 text-[#C4B5FD]">
                            nodvard-deck:{' '}
                            <span className="text-white/45">networks: [vs_ocd_prod]</span>
                          </div>
                          <div className="pl-3 text-cyan-300">
                            postgres:{' '}
                            <span className="text-white/45">
                              volumes: [pg_data:/var/lib/postgresql]
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'migrate' && (
                      <div className="space-y-5">
                        <div>
                          <div className="text-sm font-semibold text-white">
                            {hero.migrateView.title}
                          </div>
                          <div className="text-xs text-white/45 mt-0.5">
                            {hero.migrateView.subtitle}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-white/[0.08] bg-white/[0.02]">
                          <div>
                            <div className="text-[11px] text-white/40">
                              {hero.migrateView.source}
                            </div>
                            <div className="text-sm font-medium text-white mt-0.5">
                              {hero.migrateView.sourceName}
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#C4B5FD] shrink-0" />
                          <div className="text-right">
                            <div className="text-[11px] text-white/40">
                              {hero.migrateView.destination}
                            </div>
                            <div className="text-sm font-medium text-emerald-300 mt-0.5">
                              {hero.migrateView.destinationName}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-white/60 leading-relaxed max-w-xl">
                          {hero.migrateView.description}
                        </p>
                      </div>
                    )}

                    <div className="mt-5 pt-3.5 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-white/40">
                      <span>{hero.footerLabel}</span>
                      <span className="font-mono text-white/60">1.40 / 8 vCPU · 3.04 / 16 GB</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </OcdGlassSceneProvider>
        </div>
      </div>
    </section>
  );
}

export default OcdHeroShowcase;
