import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Layers,
  Lock,
  HardDrive,
  ShieldCheck,
  Terminal,
  FileCode2,
} from 'lucide-react';
import { useLanguage } from '../i18n';

type WorkflowPhase = 'deploy' | 'manage' | 'migrate';
type TargetHost = 'managed' | 'byo' | 'hybrid';
type ManageSubTab = 'containers' | 'groups';

const COMPUTE_PROFILES = [
  { vcpu: 2, ram: 4, nvme: 40 },
  { vcpu: 4, ram: 8, nvme: 80 },
  { vcpu: 8, ram: 16, nvme: 160 },
] as const;

export const OcdWorkflowSection: React.FC = () => {
  const { t, localePath } = useLanguage();
  const wf = t.deploy.workflow;

  const [phase, setPhase] = useState<WorkflowPhase>('deploy');
  const [target, setTarget] = useState<TargetHost>('managed');
  const [rootless, setRootless] = useState(true);
  const [autoTls, setAutoTls] = useState(true);
  const [computeIdx, setComputeIdx] = useState(1);
  const [manageSubTab, setManageSubTab] = useState<ManageSubTab>('containers');

  const selectedCompute = COMPUTE_PROFILES[computeIdx];
  const targetSlug =
    target === 'managed'
      ? 'vaultscope-fsn1'
      : target === 'byo'
        ? 'byo-vps-ssh'
        : 'hybrid-multi-host';

  return (
    <section id="workflow" className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
      <div className="vs-container">
        {/* Section Header + Segmented Stage Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <span className="vs-eyebrow block mb-2">{wf.eyebrow}</span>
            <h2 className="text-display-m text-[var(--fg)] mb-2.5">{wf.title}</h2>
            <p className="text-body-m text-[var(--fg-muted)]">{wf.subtitle}</p>
          </div>

          <div
            role="tablist"
            aria-label={wf.tabListLabel}
            className="inline-flex flex-wrap sm:flex-nowrap max-w-full overflow-x-auto items-center gap-1 p-1 rounded-2xl sm:rounded-full bg-[var(--bg-surface)] border border-[var(--line)] self-start lg:self-auto"
          >
            {(
              [
                { id: 'deploy', num: '01', label: wf.tabs.deploy },
                { id: 'manage', num: '02', label: wf.tabs.manage },
                { id: 'migrate', num: '03', label: wf.tabs.migrate },
              ] as const
            ).map((tab) => {
              const active = phase === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPhase(tab.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--fg)] text-[var(--bg)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  <span
                    className={`font-mono text-[10px] ${
                      active ? 'opacity-70' : 'text-[var(--fg-faint)]'
                    }`}
                  >
                    {tab.num}
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage 01: Deploy */}
        {phase === 'deploy' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 border-t border-b border-[var(--line)] lg:divide-x divide-[var(--line)]">
            <div className="lg:col-span-5 py-8 lg:py-10 lg:pr-10 space-y-6">
              <div>
                <h3 className="text-xl font-semibold text-[var(--fg)] tracking-tight mb-2.5">
                  {wf.deploy.title}
                </h3>
                <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                  {wf.deploy.description}
                </p>
              </div>

              <ul className="space-y-3 pt-4 border-t border-[var(--line)]">
                {wf.deploy.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[var(--fg-secondary)]">
                    <Check className="w-4 h-4 text-[var(--fg-secondary)] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to={localePath('/dashboard/new?category=odp')}
                  className="vs-btn-primary text-xs h-9.5 px-4"
                >
                  <span>{wf.deploy.launchCta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a href="#app-store" className="vs-btn-secondary text-xs h-9.5 px-4">
                  <span>{wf.deploy.browseCatalogCta}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 py-8 lg:py-10 lg:pl-10 border-t lg:border-t-0 border-[var(--line)] space-y-5">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3.5">
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--fg)] font-medium">
                  <Terminal className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
                  <span>{wf.deploy.configTitle}</span>
                </div>
                <span className="font-mono text-[11px] text-[var(--fg-faint)]">
                  docker-compose.yml
                </span>
              </div>

              {/* Target Infrastructure Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[var(--fg-secondary)]">
                  {wf.deploy.providerLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'managed', label: wf.deploy.providers.managed },
                      { id: 'byo', label: wf.deploy.providers.byo },
                      { id: 'hybrid', label: wf.deploy.providers.hybrid },
                    ] as const
                  ).map((opt) => {
                    const active = target === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTarget(opt.id)}
                        className={`px-3.5 py-2.5 rounded-md border text-left text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--bg-elevated)] border-[var(--fg)] text-[var(--fg)]'
                            : 'bg-[var(--bg-surface)] border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--line-strong)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Compute Allocation */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[var(--fg-secondary)]">
                  {wf.deploy.computeLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {COMPUTE_PROFILES.map((prof, idx) => {
                    const active = computeIdx === idx;
                    return (
                      <button
                        key={prof.vcpu}
                        type="button"
                        onClick={() => setComputeIdx(idx)}
                        className={`px-3.5 py-2.5 rounded-md border text-left font-mono text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--bg-elevated)] border-[var(--fg)] text-[var(--fg)]'
                            : 'bg-[var(--bg-surface)] border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--line-strong)]'
                        }`}
                      >
                        <div className="font-semibold">
                          {prof.vcpu} {wf.deploy.vcpuUnit}
                        </div>
                        <div className="text-[11px] text-[var(--fg-muted)]">
                          {prof.ram} {wf.deploy.ramUnit} · {prof.nvme} {wf.deploy.nvmeUnit}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Runtime Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRootless((v) => !v)}
                  aria-pressed={rootless}
                  className="p-3.5 rounded-md bg-[var(--bg-surface)] border border-[var(--line)] hover:border-[var(--line-strong)] flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-medium text-[var(--fg)]">
                      {wf.deploy.isolationLabel}
                    </div>
                    <div className="text-[11px] text-[var(--fg-muted)]">
                      {wf.deploy.isolationDesc}
                    </div>
                  </div>
                  <span className="vs-tag">{rootless ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAutoTls((v) => !v)}
                  aria-pressed={autoTls}
                  className="p-3.5 rounded-md bg-[var(--bg-surface)] border border-[var(--line)] hover:border-[var(--line-strong)] flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-medium text-[var(--fg)]">
                      {wf.deploy.autoTlsLabel}
                    </div>
                    <div className="text-[11px] text-[var(--fg-muted)]">
                      {wf.deploy.autoTlsDesc}
                    </div>
                  </div>
                  <span className="vs-tag">{autoTls ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              {/* Live Manifest Summary */}
              <div className="rounded-md bg-[var(--bg-surface)] border border-[var(--line)] p-4 font-mono text-xs space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[var(--fg-faint)]">
                  <span>{wf.deploy.manifestLabel}</span>
                  <span>{targetSlug}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--fg)] pt-2 border-t border-[var(--line)]">
                  <span>
                    {selectedCompute.vcpu} {wf.deploy.vcpuUnit} · {selectedCompute.ram}{' '}
                    {wf.deploy.ramUnit} · {selectedCompute.nvme} {wf.deploy.nvmeUnit}
                  </span>
                  <span className="text-[var(--fg-secondary)]">
                    {rootless ? wf.deploy.isolationActive : wf.deploy.isolationStandard} ·{' '}
                    {autoTls ? wf.deploy.tlsAutomatic : wf.deploy.tlsInternal}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stage 02: Manage */}
        {phase === 'manage' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 border-t border-b border-[var(--line)] lg:divide-x divide-[var(--line)]">
            <div className="lg:col-span-5 py-8 lg:py-10 lg:pr-10 space-y-5">
              <h3 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
                {wf.manage.title}
              </h3>
              <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                {wf.manage.description}
              </p>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setManageSubTab('containers')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    manageSubTab === 'containers'
                      ? 'bg-[var(--fg)] border-[var(--fg)] text-[var(--bg)]'
                      : 'bg-[var(--bg-surface)] border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {wf.manage.subTabs.containers}
                </button>
                <button
                  type="button"
                  onClick={() => setManageSubTab('groups')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    manageSubTab === 'groups'
                      ? 'bg-[var(--fg)] border-[var(--fg)] text-[var(--bg)]'
                      : 'bg-[var(--bg-surface)] border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {wf.manage.subTabs.groups}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 py-8 lg:py-10 lg:pl-10 border-t lg:border-t-0 border-[var(--line)]">
              <div className="pb-3.5 mb-5 border-b border-[var(--line)] flex items-center justify-between text-xs font-mono text-[var(--fg-muted)]">
                <span>{wf.manage.chromePath}</span>
                <span>{wf.manage.footerLabel}</span>
              </div>

              {manageSubTab === 'containers' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-semibold text-[var(--fg)]">
                        {wf.manage.runningTitle}
                      </h4>
                      <p className="text-xs text-[var(--fg-muted)]">{wf.manage.runningSubtitle}</p>
                    </div>
                    <span className="vs-tag">{wf.manage.providersOnline}</span>
                  </div>

                  <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)] font-mono text-xs">
                    {[
                      { name: 'nodvard-deck', net: 'vs_ocd_prod', host: 'FSN1-Managed' },
                      { name: 'postgres-16', net: 'vs_ocd_prod', host: 'FSN1-Managed' },
                      { name: 'uptime-kuma', net: 'vs_ocd_prod', host: 'FSN1-Managed' },
                      { name: 'vaultwarden', net: 'vs_ocd_sec', host: 'BYO-VPS-SSH' },
                    ].map((c) => (
                      <div
                        key={c.name}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--ok)] shrink-0" />
                          <span className="text-[var(--fg)] font-medium truncate">{c.name}</span>
                        </div>
                        <div className="flex items-center gap-4 text-[11px] text-[var(--fg-muted)] shrink-0">
                          <span className="hidden sm:inline">{c.net}</span>
                          <span>{c.host}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-semibold text-[var(--fg)]">
                        {wf.manage.groupsTitle}
                      </h4>
                      <p className="text-xs text-[var(--fg-muted)]">{wf.manage.groupsSubtitle}</p>
                    </div>
                    <span className="vs-tag">{wf.manage.nvmeVolume}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-b border-[var(--line)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--line)]">
                    <div className="py-4 sm:pr-4 space-y-1.5">
                      <Lock className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
                      <div className="text-xs font-semibold text-[var(--fg)]">
                        {wf.manage.sharedSecrets}
                      </div>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        {wf.manage.sharedSecretsDesc}
                      </p>
                    </div>
                    <div className="py-4 sm:px-4 space-y-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
                      <div className="text-xs font-semibold text-[var(--fg)]">
                        {wf.manage.automatedTls}
                      </div>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        {wf.manage.automatedTlsDesc}
                      </p>
                    </div>
                    <div className="py-4 sm:pl-4 space-y-1.5">
                      <HardDrive className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
                      <div className="text-xs font-semibold text-[var(--fg)]">
                        {wf.manage.persistentVolumes}
                      </div>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        {wf.manage.persistentVolumesDesc}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Stage 03: Migrate */}
        {phase === 'migrate' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 border-t border-b border-[var(--line)] lg:divide-x divide-[var(--line)]">
            <div className="lg:col-span-5 py-8 lg:py-10 lg:pr-10 space-y-6">
              <div>
                <h3 className="text-xl font-semibold text-[var(--fg)] tracking-tight mb-2.5">
                  {wf.migrate.title}
                </h3>
                <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                  {wf.migrate.description}
                </p>
              </div>

              <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                {wf.migrate.steps.map((step, i) => (
                  <div key={step.label} className="py-3.5 flex items-start gap-3.5">
                    <span className="font-mono text-xs text-[var(--fg-faint)] pt-0.5">
                      0{i + 1}
                    </span>
                    <div>
                      <div className="text-xs text-[var(--fg-faint)]">
                        {step.label}
                      </div>
                      <div className="text-sm font-semibold text-[var(--fg)]">{step.title}</div>
                      <p className="text-xs text-[var(--fg-muted)] mt-0.5">{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              <Link
                to={localePath('/dashboard/odp')}
                className="vs-btn-primary text-xs h-9.5 px-4 inline-flex"
              >
                <span>{wf.migrate.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="lg:col-span-7 py-8 lg:py-10 lg:pl-10 border-t lg:border-t-0 border-[var(--line)] space-y-5">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3.5">
                <div className="flex items-center gap-2 text-xs font-mono font-medium text-[var(--fg)]">
                  <FileCode2 className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
                  <span>{wf.migrate.commandLabel}</span>
                </div>
                <span className="vs-tag">Standard OCI + Compose</span>
              </div>

              {/* Portable Bundle Manifest Structure */}
              <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-[var(--line)] font-mono text-xs">
                {[
                  { file: 'docker-compose.yml', desc: 'Services, networks & volume mounts' },
                  { file: '.env', desc: 'Scoped runtime secrets & ports' },
                  { file: 'volumes/*.tar.zst', desc: 'Consistent Zstandard volume archives' },
                  { file: 'restore.sh', desc: 'Single-command Linux host bootstrap' },
                ].map((artifact) => (
                  <div
                    key={artifact.file}
                    className="p-4 border-r border-b border-[var(--line)] bg-[var(--bg-surface)]"
                  >
                    <div className="text-[var(--fg)] font-semibold flex items-center gap-2">
                      <Layers className="w-3 h-3 text-[var(--fg-secondary)] shrink-0" />
                      <span>{artifact.file}</span>
                    </div>
                    <div className="text-[11px] text-[var(--fg-muted)] font-sans mt-1">
                      {artifact.desc}
                    </div>
                  </div>
                ))}
              </div>

              <pre className="p-4 rounded-md bg-[var(--bg-surface)] border border-[var(--line)] font-mono text-xs text-[var(--fg-secondary)] overflow-x-auto leading-relaxed">
{`# Run on any Debian / Ubuntu Linux VPS with Docker installed
$ chmod +x restore.sh && ./restore.sh --bundle prod-cloud-stack.tar.zst
[1/3] Restoring persistent volumes (postgres_data, nextcloud_data)...
[2/3] Creating isolated bridge network vs_ocd_prod...
[3/3] Starting stack via standard docker compose up -d`}
              </pre>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
