import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';
import {
  cleanCardDescription,
  cleanCardTitle,
  formatRouteEyebrow,
  renderSeoCard,
  routeToSeoImagePath,
  sanitizeCardText,
} from './render-seo-card.mjs';
import { createSeoServer, imageUrlPathToRoute } from './seo-server.mjs';

describe('SEO card renderer & dynamic server', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-seo-test-'));

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('formats route eyebrows without domain and bounds ultra-long slugs', () => {
    expect(formatRouteEyebrow('/')).toBe('/');
    expect(formatRouteEyebrow('https://vaultscope.de/deploy')).toBe('/deploy');
    expect(formatRouteEyebrow('deploy/')).toBe('/deploy');
    expect(formatRouteEyebrow('/de/infrastructure/dedicated/')).toBe('/de/infrastructure/dedicated');

    const longRoute =
      '/de/resources/blog/vaultscope-expands-european-infrastructure-dashboard-capabilities-security';
    const compacted = formatRouteEyebrow(longRoute);
    expect(compacted.startsWith('/de/resources/blog/')).toBe(true);
    expect(compacted.length).toBeLessThanOrEqual(46);
    expect(compacted.endsWith('…')).toBe(true);
  });

  it('strips inline URLs, Markdown formatting, and redundant site prefixes while keeping wildcards', () => {
    expect(cleanCardTitle('Dedicated Bare-Metal Servers — VaultScope')).toBe(
      'Dedicated Bare-Metal Servers',
    );
    expect(cleanCardTitle('VaultScope — Infrastructure and Software, Engineered Together')).toBe(
      'Infrastructure and Software, Engineered Together',
    );
    expect(cleanCardTitle('VaultScope MCP Server Guide — https://mcp.vaultscope.dev/mcp')).toBe(
      'VaultScope MCP Server Guide',
    );
    expect(cleanCardTitle('VaultScope Website Update — VaultScope Blog')).toBe(
      'VaultScope Website Update',
    );

    expect(
      cleanCardDescription(
        'Deploy *open-source* apps with *.vaultscope.dev TLS via [OCD](https://vaultscope.de/deploy) (https://mcp.vaultscope.dev/mcp).',
      ),
    ).toBe('Deploy open-source apps with *.vaultscope.dev TLS via OCD.');

    expect(sanitizeCardText('Connect `stdio` or **HTTP** under *.vaultscope.dev')).toBe(
      'Connect stdio or HTTP under *.vaultscope.dev',
    );
  });

  it('maps routes cleanly to /seo/*.png and reverses URL paths accurately', () => {
    expect(routeToSeoImagePath('/')).toBe('/seo/home.png');
    expect(routeToSeoImagePath('/de')).toBe('/seo/de.png');
    expect(routeToSeoImagePath('/deploy')).toBe('/seo/deploy.png');
    expect(routeToSeoImagePath('/de/deploy')).toBe('/seo/de/deploy.png');
    expect(routeToSeoImagePath('/../../etc/passwd')).toBe('/seo/etc/passwd.png');

    expect(imageUrlPathToRoute('/seo/home.png')).toBe('/');
    expect(imageUrlPathToRoute('/og-image.png')).toBe('/');
    expect(imageUrlPathToRoute('/seo/de.png')).toBe('/de');
    expect(imageUrlPathToRoute('/seo/ps/fthr.png')).toBe('/ps/fthr');
    expect(imageUrlPathToRoute('/seo/de/resources/blog/redesign-2026.png')).toBe(
      '/de/resources/blog/redesign-2026',
    );
  });

  it('renders a 1200x675 PNG buffer & file composited on public/assets/seo/seo-template.png', async () => {
    const outPath = path.join(tmpDir, 'deploy-card.png');
    const result = await renderSeoCard({
      eyebrow: '/deploy',
      title: 'VaultScope OCD — One-Click Container Deploy',
      description: 'Deploy open-source apps on Falkenstein containers with *.vaultscope.dev TLS.',
      outPath,
      outBuffer: true,
      width: 1200,
    });

    expect(result.width).toBe(1200);
    expect(result.height).toBe(675);
    expect(result.buffer).toBeInstanceOf(Buffer);
    expect(fs.existsSync(outPath)).toBe(true);

    const meta = await sharp(outPath).metadata();
    expect(meta.format).toBe('png');
    expect(meta.width).toBe(1200);
    expect(meta.height).toBe(675);
  });

  it('dynamically serves valid 1200x675 PNGs from the SEO HTTP server', async () => {
    const server = createSeoServer();
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));

    try {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;

      const healthRes = await fetch(`http://127.0.0.1:${port}/health`);
      expect(healthRes.status).toBe(200);

      const dynamicRes = await fetch(`http://127.0.0.1:${port}/seo/custom/dynamic-test-route.png`);
      expect(dynamicRes.status).toBe(200);
      expect(dynamicRes.headers.get('content-type')).toBe('image/png');

      const arr = new Uint8Array(await dynamicRes.arrayBuffer());
      const meta = await sharp(Buffer.from(arr)).metadata();
      expect(meta.format).toBe('png');
      expect(meta.width).toBe(1200);
      expect(meta.height).toBe(675);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
