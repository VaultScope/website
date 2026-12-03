export type OcdTierKey = 'starter' | 'standard' | 'pro';

export interface OcdTierSpec {
  key: OcdTierKey;
  label: string;
  cpuCores: number;
  ramMb: number;
  diskGb: number;
}

export const OCD_TIER_SPECS: Record<OcdTierKey, OcdTierSpec> = {
  starter: {
    key: 'starter',
    label: 'OCD Container Starter',
    cpuCores: 1,
    ramMb: 1024,
    diskGb: 15,
  },
  standard: {
    key: 'standard',
    label: 'OCD Container Standard',
    cpuCores: 2,
    ramMb: 4096,
    diskGb: 40,
  },
  pro: {
    key: 'pro',
    label: 'OCD Container Pro Stack',
    cpuCores: 4,
    ramMb: 8192,
    diskGb: 100,
  },
};

export interface OcdTierVerificationMeta {
  verified_min_tier?: string;
  failed_tiers?: string[];
  tests_run?: number;
  summary?: string;
  summary_de?: string;
  warnings?: Record<string, string>;
  warnings_de?: Record<string, string>;
}

export interface ParsedPlanResources {
  tierKey: OcdTierKey | null;
  cpuCores: number;
  ramMb: number;
  diskGb: number;
}

export interface AppTierCompatibility {
  minCpuCores: number;
  minRamMb: number;
  minDiskGb: number;
  verifiedMinTier: OcdTierKey;
  failedTiers: OcdTierKey[];
  summary: string | null;
  tierWarnings: Partial<Record<OcdTierKey, string>>;
}

function parseLeadingNumber(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw !== 'string') return null;
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const val = Number(m[1]);
  return Number.isFinite(val) ? val : null;
}

function normalizeTierKey(raw: unknown): OcdTierKey | null {
  if (typeof raw !== 'string') return null;
  const s = raw.trim().toLowerCase();
  if (s === 'starter' || s.includes('starter')) return 'starter';
  if (s === 'standard' || s.includes('standard')) return 'standard';
  if (s === 'pro' || s.includes('pro')) return 'pro';
  return null;
}

/** Parses CPU, RAM (MiB), Disk (GB), and normalized tier key from a storefront product record. */
export function parseOcdPlanSpecs(plan: any): ParsedPlanResources {
  const specs = plan?.specs || {};
  const tierKey = normalizeTierKey(specs.tier_key || plan?.name || '');

  const rawRamMb = parseLeadingNumber(specs.ram_mb);
  let ramMb = rawRamMb ?? 0;
  if (!ramMb) {
    const ramNum = parseLeadingNumber(specs.ram);
    if (ramNum) {
      ramMb = /gb/i.test(String(specs.ram)) || ramNum < 64 ? ramNum * 1024 : ramNum;
    } else if (tierKey) {
      ramMb = OCD_TIER_SPECS[tierKey].ramMb;
    }
  }

  const rawDiskGb = parseLeadingNumber(specs.disk_gb) ?? parseLeadingNumber(specs.storage_gb);
  const diskGb =
    rawDiskGb ??
    parseLeadingNumber(specs.disk) ??
    parseLeadingNumber(specs.storage) ??
    parseLeadingNumber(plan?.quota_gb) ??
    (tierKey ? OCD_TIER_SPECS[tierKey].diskGb : 15);

  const cpuCores =
    parseLeadingNumber(specs.cpu_cores) ??
    parseLeadingNumber(specs.cpu) ??
    (tierKey ? OCD_TIER_SPECS[tierKey].cpuCores : 1);

  return { tierKey, cpuCores, ramMb: ramMb || 1024, diskGb };
}

/** Derives verified minimum tier, failed lower tiers, and localized warnings for an OCD app template. */
export function getAppTierCompatibility(app: any, isDe = false): AppTierCompatibility {
  const meta: OcdTierVerificationMeta =
    app?.compose_template?.tier_verification || app?.tier_verification || {};

  const minCpuCores = Number(app?.min_cpu_cores ?? app?.minCpuCores ?? 1) || 1;
  const minRamMb = Number(app?.min_ram_mb ?? app?.minRamMb ?? 512) || 512;
  const minDiskGb = Number(app?.min_disk_gb ?? app?.minDiskGb ?? 5) || 5;

  const failedSet = new Set<OcdTierKey>();
  if (Array.isArray(meta.failed_tiers)) {
    for (const entry of meta.failed_tiers) {
      const k = normalizeTierKey(entry);
      if (k) failedSet.add(k);
    }
  }

  const tierOrder: OcdTierKey[] = ['starter', 'standard', 'pro'];
  for (const key of tierOrder) {
    const spec = OCD_TIER_SPECS[key];
    if (minRamMb > spec.ramMb || minDiskGb > spec.diskGb || minCpuCores > spec.cpuCores) {
      failedSet.add(key);
    }
  }

  const explicitMin = normalizeTierKey(meta.verified_min_tier);
  let verifiedMinTier: OcdTierKey = explicitMin || 'starter';
  while (failedSet.has(verifiedMinTier)) {
    if (verifiedMinTier === 'starter') verifiedMinTier = 'standard';
    else if (verifiedMinTier === 'standard') verifiedMinTier = 'pro';
    else break;
  }

  const localizedMetaWarnings = isDe
    ? meta.warnings_de || meta.warnings || {}
    : meta.warnings || {};

  const tierWarnings: Partial<Record<OcdTierKey, string>> = {};
  for (const key of tierOrder) {
    if (!failedSet.has(key)) continue;
    const customMsg = localizedMetaWarnings[key];
    if (customMsg) {
      tierWarnings[key] = customMsg;
      continue;
    }
    const spec = OCD_TIER_SPECS[key];
    const reqSpec = OCD_TIER_SPECS[verifiedMinTier];
    const reasons: string[] = [];
    if (minRamMb > spec.ramMb) reasons.push(`${minRamMb} MB RAM`);
    if (minDiskGb > spec.diskGb) reasons.push(`${minDiskGb} GB Disk`);
    if (minCpuCores > spec.cpuCores) reasons.push(`${minCpuCores} vCPU`);
    const reasonSuffix =
      reasons.length > 0
        ? isDe
          ? ` (benötigt ${reasons.join(', ')})`
          : ` (requires ${reasons.join(', ')})`
        : '';

    tierWarnings[key] = isDe
      ? `Nicht für ${spec.label} freigegeben/getestet${reasonSuffix}. Empfohlen: mindestens ${reqSpec.label} (${reqSpec.cpuCores} vCPU · ${Math.round(reqSpec.ramMb / 1024)} GB RAM · ${reqSpec.diskGb} GB Disk).`
      : `Did not pass verification on ${spec.label}${reasonSuffix}. Use ${reqSpec.label} (${reqSpec.cpuCores} vCPU · ${Math.round(reqSpec.ramMb / 1024)} GB RAM · ${reqSpec.diskGb} GB Disk) or higher.`;
  }

  const failedTiers = tierOrder.filter((k) => failedSet.has(k));
  const summary = (isDe ? meta.summary_de : meta.summary) || meta.summary || null;

  return {
    minCpuCores,
    minRamMb,
    minDiskGb,
    verifiedMinTier,
    failedTiers,
    summary,
    tierWarnings,
  };
}

/** Evaluates whether a given OCD template is verified on a selected infrastructure tier/plan. */
export function checkAppOnPlan(
  app: any,
  plan: any,
  isDe = false,
): { compatible: boolean; warning: string | null; requiredTier: OcdTierSpec } {
  const compat = getAppTierCompatibility(app, isDe);
  const planSpecs = parseOcdPlanSpecs(plan);
  const requiredTier = OCD_TIER_SPECS[compat.verifiedMinTier];

  if (planSpecs.tierKey && compat.failedTiers.includes(planSpecs.tierKey)) {
    return {
      compatible: false,
      warning: compat.tierWarnings[planSpecs.tierKey] || null,
      requiredTier,
    };
  }

  if (
    planSpecs.ramMb < compat.minRamMb ||
    planSpecs.diskGb < compat.minDiskGb ||
    planSpecs.cpuCores < compat.minCpuCores
  ) {
    const gap = [
      planSpecs.ramMb < compat.minRamMb ? `${compat.minRamMb} MB RAM` : '',
      planSpecs.diskGb < compat.minDiskGb ? `${compat.minDiskGb} GB Disk` : '',
      planSpecs.cpuCores < compat.minCpuCores ? `${compat.minCpuCores} vCPU` : '',
    ]
      .filter(Boolean)
      .join(', ');

    return {
      compatible: false,
      warning: isDe
        ? `Warnung: Ausgewählter Tarif erfüllt die getesteten Mindestanforderungen (${gap}) nicht. Empfohlen: ${requiredTier.label} oder höher.`
        : `Warning: Selected tier is below verified requirements (${gap}). Use ${requiredTier.label} or higher.`,
      requiredTier,
    };
  }

  return { compatible: true, warning: null, requiredTier };
}
