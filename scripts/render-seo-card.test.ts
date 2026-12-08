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
    expect(sanitizeCardText('Clean\x00Title\x1FText')).toBe('CleanTitleText');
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
    expect(() => imageUrlPathToRoute('/seo/%E0%A4%A.png')).toThrow('Invalid URL encoding');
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

  it('dynamically serves valid 1200x675 PNGs from the SEO HTTP server and rejects unknown or malformed routes', async () => {
    const seenHeaders: Record<string, string | undefined>[] = [];
    const server = createSeoServer({
      staticRoutes: {
        '/deploy': {
          title: 'VaultScope OCD — One-Click Container Deploy',
          description: 'Deploy containers with managed TLS.',
        },
      },
      fetchApi: async (endpointPath, extraHeaders = {}) => {
        seenHeaders.push({ endpointPath, meta: extraHeaders['X-VaultScope-Meta'] });
        if (endpointPath === '/storefront/partners/fthr') {
          return {
            partner: {
              name: 'FTHR',
              headline: 'FTHR Partner Campaign',
              trial_days: 31,
              trial_quota_gb: 40,
            },
            product: { trial_days: 31, trial_quota_gb: 40 },
          };
        }
        return null;
      },
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));

    try {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;

      const healthRes = await fetch(`http://127.0.0.1:${port}/health`);
      expect(healthRes.status).toBe(200);

      const staticRes = await fetch(`http://127.0.0.1:${port}/seo/deploy.png`);
      expect(staticRes.status).toBe(200);
      expect(staticRes.headers.get('content-type')).toBe('image/png');
      const staticArr = new Uint8Array(await staticRes.arrayBuffer());
      const staticMeta = await sharp(Buffer.from(staticArr)).metadata();
      expect(staticMeta.format).toBe('png');
      expect(staticMeta.width).toBe(1200);
      expect(staticMeta.height).toBe(675);

      const partnerRes = await fetch(`http://127.0.0.1:${port}/seo/ps/fthr.png`);
      expect(partnerRes.status).toBe(200);
      expect(seenHeaders).toContainEqual({
        endpointPath: '/storefront/partners/fthr',
        meta: '1',
      });

      const unknownRes = await fetch(`http://127.0.0.1:${port}/seo/custom/dynamic-test-route.png`);
      expect(unknownRes.status).toBe(404);

      const badEncodingRes = await fetch(`http://127.0.0.1:${port}/seo/%E0%A4%A.png`);
      expect(badEncodingRes.status).toBe(400);

      // Unknown dynamic lookup should be rate-limited & negatively cached to avoid upstream fanout
      const prevCalls = seenHeaders.length;
      const miss1 = await fetch(`http://127.0.0.1:${port}/seo/ps/nonexistent-partner-xyz.png`, {
        headers: { 'X-Forwarded-For': '198.51.100.99, 127.0.0.1' },
      });
      expect(miss1.status).toBe(404);
      const afterMiss1 = seenHeaders.length;
      expect(afterMiss1).toBe(prevCalls + 1);

      const miss2 = await fetch(`http://127.0.0.1:${port}/seo/ps/nonexistent-partner-xyz.png`, {
        headers: { 'X-Forwarded-For': '198.51.100.99, 127.0.0.1' },
      });
      expect(miss2.status).toBe(404);
      expect(seenHeaders.length).toBe(afterMiss1);

      // Uppercase miss must NOT negative-cache lowercase manifest route
      const upperMiss = await fetch(`http://127.0.0.1:${port}/seo/DEPLOY.png`);
      expect(upperMiss.status).toBe(404);
      const validLowerRes = await fetch(`http://127.0.0.1:${port}/seo/deploy.png`);
      expect(validLowerRes.status).toBe(200);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('does not negative-cache transient API failures like 429 or timeouts', async () => {
    let partnerCalls = 0;
    const transientServer = createSeoServer({
      staticRoutes: {},
      fetchApi: async (endpointPath) => {
        if (endpointPath === '/storefront/partners/transient') {
          partnerCalls += 1;
          if (partnerCalls === 1) {
            const err = new Error('Upstream lookup temporarily unavailable') as Error & { statusCode: number };
            err.statusCode = 503;
            throw err;
          }
          return {
            partner: { name: 'TransientPartner', headline: 'Back online' },
            product: { trial_days: 14 },
          };
        }
        return null;
      },
    });
    await new Promise<void>((resolve) => transientServer.listen(0, '127.0.0.1', () => resolve()));

    try {
      const addr = transientServer.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;

      const firstRes = await fetch(`http://127.0.0.1:${port}/seo/ps/transient.png`);
      expect(firstRes.status).toBeGreaterThanOrEqual(500);

      const secondRes = await fetch(`http://127.0.0.1:${port}/seo/ps/transient.png`);
      expect(secondRes.status).toBe(200);
      expect(partnerCalls).toBe(2);
    } finally {
      await new Promise<void>((resolve) => transientServer.close(() => resolve()));
    }
  });
});
