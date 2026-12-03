import { describe, expect, it } from 'vitest';
import {
  checkAppOnPlan,
  getAppTierCompatibility,
  parseOcdPlanSpecs,
} from './ocdTiers';

describe('ocdTiers compatibility & warning logic', () => {
  const starterPlan = {
    name: 'OCD Container Starter',
    specs: {
      cpu: '1 vCPU (Shared)',
      ram: '1 GB RAM (Shared)',
      disk: '15 GB Enterprise HDD Persistent Volume',
    },
  };
  const standardPlan = {
    name: 'OCD Container Standard',
    specs: {
      cpu: '2 vCPU (Shared)',
      ram: '4 GB RAM (Shared)',
      disk: '40 GB Enterprise HDD Persistent Volume',
    },
  };
  const proPlan = {
    name: 'OCD Container Pro Stack',
    specs: {
      cpu: '4 vCPU (Shared)',
      ram: '8 GB RAM (Shared)',
      disk: '100 GB Enterprise HDD Persistent Volume',
    },
  };

  it('parses all three OCD tier resource specs accurately', () => {
    expect(parseOcdPlanSpecs(starterPlan)).toEqual({
      tierKey: 'starter',
      cpuCores: 1,
      ramMb: 1024,
      diskGb: 15,
    });
    expect(parseOcdPlanSpecs(standardPlan)).toEqual({
      tierKey: 'standard',
      cpuCores: 2,
      ramMb: 4096,
      diskGb: 40,
    });
    expect(parseOcdPlanSpecs(proPlan)).toEqual({
      tierKey: 'pro',
      cpuCores: 4,
      ramMb: 8192,
      diskGb: 100,
    });
  });

  it('marks Starter-verified eggs compatible on Starter and higher tiers', () => {
    const deck = {
      name: 'Nodvard Deck',
      min_cpu_cores: 1,
      min_ram_mb: 1024,
      min_disk_gb: 10,
      compose_template: {
        tier_verification: {
          verified_min_tier: 'starter',
          failed_tiers: [],
        },
      },
    };
    const compat = getAppTierCompatibility(deck);
    expect(compat.verifiedMinTier).toBe('starter');
    expect(compat.failedTiers).toEqual([]);
    expect(checkAppOnPlan(deck, starterPlan).compatible).toBe(true);
    expect(checkAppOnPlan(deck, standardPlan).compatible).toBe(true);
    expect(checkAppOnPlan(deck, proPlan).compatible).toBe(true);
  });

  it('warns on Starter when an egg failed Starter or requires >= Standard (e.g. MariaDB / PostgreSQL)', () => {
    const mariadb = {
      name: 'MariaDB Server',
      min_cpu_cores: 1,
      min_ram_mb: 1024,
      min_disk_gb: 20,
      compose_template: {
        tier_verification: {
          verified_min_tier: 'standard',
          failed_tiers: ['starter'],
          warnings: {
            starter: 'Warning: MariaDB requires 20 GB Disk; Starter only offers 15 GB.',
          },
          warnings_de: {
            starter: 'Warnung: MariaDB benötigt 20 GB Speicher.',
          },
        },
      },
    };

    const starterRes = checkAppOnPlan(mariadb, starterPlan, false);
    expect(starterRes.compatible).toBe(false);
    expect(starterRes.warning).toContain('20 GB');
    expect(starterRes.requiredTier.key).toBe('standard');

    const starterResDe = checkAppOnPlan(mariadb, starterPlan, true);
    expect(starterResDe.compatible).toBe(false);
    expect(starterResDe.warning).toContain('Warnung');

    expect(checkAppOnPlan(mariadb, standardPlan).compatible).toBe(true);
    expect(checkAppOnPlan(mariadb, proPlan).compatible).toBe(true);
  });

  it('escalates high-resource templates up to Max Tier (Pro Stack)', () => {
    const ollama = {
      name: 'Ollama LLM Server',
      min_cpu_cores: 4,
      min_ram_mb: 8192,
      min_disk_gb: 40,
    };
    expect(getAppTierCompatibility(ollama).verifiedMinTier).toBe('pro');
    expect(checkAppOnPlan(ollama, starterPlan).compatible).toBe(false);
    expect(checkAppOnPlan(ollama, standardPlan).compatible).toBe(false);
    expect(checkAppOnPlan(ollama, proPlan).compatible).toBe(true);
  });
});
