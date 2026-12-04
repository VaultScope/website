import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';
import {
  cleanCardTitle,
  formatRouteEyebrow,
  renderSeoCard,
  routeToSeoImagePath,
} from './render-seo-card.mjs';

describe('SEO card renderer helpers', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-seo-test-'));

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('formats route eyebrows without domain or trailing slash', () => {
    expect(formatRouteEyebrow('/')).toBe('/');
    expect(formatRouteEyebrow('https://vaultscope.de/deploy')).toBe('/deploy');
    expect(formatRouteEyebrow('deploy/')).toBe('/deploy');
    expect(formatRouteEyebrow('/de/infrastructure/dedicated/')).toBe('/de/infrastructure/dedicated');
  });

  it('maps routes cleanly to /seo/*.png paths', () => {
    expect(routeToSeoImagePath('/')).toBe('/seo/home.png');
    expect(routeToSeoImagePath('/de')).toBe('/seo/de.png');
    expect(routeToSeoImagePath('/deploy')).toBe('/seo/deploy.png');
    expect(routeToSeoImagePath('/de/deploy')).toBe('/seo/de/deploy.png');
    expect(routeToSeoImagePath('/infrastructure/cloud')).toBe('/seo/infrastructure/cloud.png');
    expect(routeToSeoImagePath('/../../etc/passwd')).toBe('/seo/etc/passwd.png');
  });

  it('strips trailing VaultScope suffix from card titles', () => {
    expect(cleanCardTitle('Dedicated Bare-Metal Servers — VaultScope')).toBe(
      'Dedicated Bare-Metal Servers',
    );
    expect(cleanCardTitle('VaultScope OCD — One-Click Container Deploy')).toBe(
      'VaultScope OCD — One-Click Container Deploy',
    );
  });

  it('renders a 1200x675 PNG composited on public/assets/seo/seo-template.png', async () => {
    const outPath = path.join(tmpDir, 'deploy-card.png');
    const result = await renderSeoCard({
      eyebrow: '/deploy',
      title: 'VaultScope OCD — One-Click Container Deploy',
      description: 'Deploy open-source apps on Falkenstein containers with *.vaultscope.dev TLS.',
      outPath,
      width: 1200,
    });

    expect(result.width).toBe(1200);
    expect(result.height).toBe(675);
    expect(fs.existsSync(outPath)).toBe(true);

    const meta = await sharp(outPath).metadata();
    expect(meta.format).toBe('png');
    expect(meta.width).toBe(1200);
    expect(meta.height).toBe(675);
  });
});
