import type { ComponentType } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { StorefrontInstall } from './storefront/StorefrontInstall';
import { StorefrontConfig } from './storefront/StorefrontConfig';
import { StorefrontLifecycle } from './storefront/StorefrontLifecycle';
import { VamosInstall } from './vamos/VamosInstall';
import { VamosConfig } from './vamos/VamosConfig';
import { VamosLifecycle } from './vamos/VamosLifecycle';
import { CamosInstall } from './camos/CamosInstall';
import { CamosConfig } from './camos/CamosConfig';
import { CamosLifecycle } from './camos/CamosLifecycle';
import { DocsArchitecture } from './Architecture';
import { DocsAuthentikGuide } from './AuthentikGuide';
import { DocsApiReference } from './ApiReference';
import { DocsRunbooks } from './Runbooks';
import { DocsMcpSystems } from './McpSystems';

type Case = [name: string, Page: ComponentType, heading: string, anchors: string[]];

const CASES: Case[] = [
  ['StorefrontInstall', StorefrontInstall, 'Install the Storefront', ['quickstart', 'docker', 'local-dev', 'systemd', 'verification']],
  ['StorefrontConfig', StorefrontConfig, 'Configure the Storefront', ['env-matrix', 'env-sample', 'build-mechanics', 'i18n-routing', 'security-headers']],
  ['StorefrontLifecycle', StorefrontLifecycle, 'Upgrade and maintain the Storefront', ['upgrades', 'zero-downtime', 'backups', 'rollback', 'uninstallation']],
  ['VamosInstall', VamosInstall, 'Install VAMOS', ['quickstart', 'docker-compose', 'cargo-build', 'systemd', 'verification']],
  ['VamosConfig', VamosConfig, 'Configure VAMOS', ['env-matrix', 'pelican-cloudflare', 'sample-env', 'secrets-security', 'job-queues']],
  ['VamosLifecycle', VamosLifecycle, 'Upgrade and maintain VAMOS', ['upgrades', 'migrations', 'backups', 'restore', 'uninstallation']],
  ['CamosInstall', CamosInstall, 'Install CAMOS', ['quickstart', 'docker', 'local-dev', 'nginx', 'verification']],
  ['CamosConfig', CamosConfig, 'Configure CAMOS', ['env-matrix', 'product-creation', 'pelican-cloudflare', 'rbac-roles', 'session-timeout']],
  ['CamosLifecycle', CamosLifecycle, 'Upgrade and maintain CAMOS', ['upgrades', 'cache', 'backups', 'rollback', 'uninstallation']],
  ['DocsArchitecture', DocsArchitecture, 'Architecture', ['overview', 'components', 'data-flow', 'security-boundaries', 'network-topology']],
  ['DocsAuthentikGuide', DocsAuthentikGuide, 'Authentication', ['overview', 'create-provider', 'create-apps', 'redirect-uris', 'rbac-groups', 'backend-config', 'troubleshooting']],
  ['DocsRunbooks', DocsRunbooks, 'Operations runbooks', ['cron-backups', 'job-triage', 'log-inspection', 'ssl-certificates', 'incident-checklist']],
  ['DocsMcpSystems', DocsMcpSystems, 'MCP architecture', ['overview', 'network-topology']],
];

describe('Systems pages', () => {
  it.each(CASES)('%s renders its heading, title, and original anchors', (_name, Page, heading, anchors) => {
    const { container } = render(
      <MemoryRouter initialEntries={['/docs/systems']}>
        <Page />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeDefined();
    expect(document.title).toBe(`${heading} — VaultScope Systems`);
    expect(container.querySelector('article')?.getAttribute('lang')).toBe('en');
    for (const id of anchors) {
      expect(container.querySelector(`#${id}`), `#${id}`).not.toBeNull();
    }
  });

  it('DocsApiReference renders its heading and title', () => {
    render(
      <MemoryRouter>
        <DocsApiReference />
      </MemoryRouter>
    );
    expect(screen.getAllByRole('heading', { level: 1 }).length).toBe(1);
    expect(document.title).toContain('API');
  });

  it('documents the real binary and health response, not the old names', () => {
    const { container } = render(
      <MemoryRouter>
        <VamosInstall />
      </MemoryRouter>
    );
    const text = container.textContent ?? '';
    expect(text).toContain('vaultscope-api');
    expect(text).toContain('{"status":"ok"}');
    expect(text).not.toContain('vamos-api');
    expect(text).not.toContain('sqlx migrate run');
  });

  it('lists only Storefront build variables the code reads', () => {
    const { container } = render(
      <MemoryRouter>
        <StorefrontConfig />
      </MemoryRouter>
    );
    const text = container.textContent ?? '';
    expect(text).toContain('VITE_API_URL');
    expect(text).not.toContain('VITE_AUTHENTIK_URL');
    expect(text).not.toContain('VITE_OIDC_CLIENT_ID');
  });
});
