import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { PressKit } from './PressKit';
import { DEPLOY_BUTTONS, buildDeployButtonSnippet } from '../lib/deployButton';
import { renderWithI18n } from '../test/utils';
import { buildUncompressedZip } from '../lib/zipBundle';

function renderPressKit(route = '/company/press-kit') {
  return renderWithI18n(
    <HelmetProvider>
      <PressKit />
    </HelmetProvider>,
    { route },
  );
}

describe('PressKit page', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders all three official logo assets with direct download links', () => {
    renderPressKit();

    expect(
      screen.getByRole('heading', { level: 1, name: /Official Logos, Brand Colors & Press Assets\./i }),
    ).toBeInTheDocument();

    const lockupDark = document.querySelector('a[href="/logos/vaultscope-lockup-dark.png"]');
    const lockupLight = document.querySelector('a[href="/logos/vaultscope-lockup-light.png"]');
    const mark = document.querySelector('a[href="/logos/vaultscope-mark.png"]');

    expect(lockupDark).not.toBeNull();
    expect(lockupDark?.getAttribute('download')).toBe('vaultscope-lockup-dark.png');
    expect(lockupLight).not.toBeNull();
    expect(lockupLight?.getAttribute('download')).toBe('vaultscope-lockup-light.png');
    expect(mark).not.toBeNull();
    expect(mark?.getAttribute('download')).toBe('vaultscope-mark.png');
  });

  it('displays official VaultScope brand colors and copies hex codes', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: { writeText },
    });

    renderPressKit();

    const markHexBtn = screen.getByRole('button', { name: /#3A01A9/i });
    const accentHexBtn = screen.getByRole('button', { name: /#8152F5/i });
    expect(markHexBtn).toBeInTheDocument();
    expect(accentHexBtn).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /#000000/i })).toBeInTheDocument();

    fireEvent.click(markHexBtn);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('#3A01A9');
    });
  });

  it('renders German translations on /de/company/press-kit', () => {
    renderPressKit('/de/company/press-kit');

    expect(
      screen.getByRole('heading', { level: 1, name: /Offizielle Logos, Farben & Medien-Assets\./i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Offizielle Markenfarben/i)).toBeInTheDocument();
  });

  it('builds README snippets with an empty link by default and keeps pasted links from breaking them', () => {
    const button = DEPLOY_BUTTONS[0];
    expect(buildDeployButtonSnippet(button, 'markdown')).toBe(
      '[![Deploy on VaultScope OCD](https://vaultscope.de/assets/dev-buttons/deploy-on-ocd.png)]()',
    );
    expect(buildDeployButtonSnippet(button, 'markdown', ' https://example.com/a (b) ')).toBe(
      '[![Deploy on VaultScope OCD](https://vaultscope.de/assets/dev-buttons/deploy-on-ocd.png)](https://example.com/a%20%28b%29)',
    );
    expect(buildDeployButtonSnippet(button, 'html', 'https://x.dev/"><script>')).toBe(
      '<a href="https://x.dev/%22%3E%3Cscript%3E"><img src="https://vaultscope.de/assets/dev-buttons/deploy-on-ocd@2x.png" alt="Deploy on VaultScope OCD" height="40"></a>',
    );
  });

  it('lets people pick a deploy button, switch format, add a link and copy the snippet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderPressKit();

    expect(screen.getByRole('radio', { name: /Deploy on OCD/i })).toBeChecked();
    const snippet = screen.getByTestId('deploy-button-snippet');
    expect(snippet.textContent).toMatch(/^\[!\[Deploy on VaultScope OCD\]\(.+deploy-on-ocd\.png\)\]\(\)$/);

    fireEvent.change(screen.getByLabelText(/Link \(optional\)/i), { target: { value: 'https://github.com/me/app' } });
    expect(snippet.textContent).toContain('](https://github.com/me/app)');

    fireEvent.click(screen.getByRole('button', { name: 'HTML' }));
    expect(snippet.textContent).toContain('<a href="https://github.com/me/app"><img src=');

    fireEvent.click(screen.getByRole('button', { name: /Copy snippet/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(snippet.textContent));
  });

  it('creates a valid PKZIP archive via buildUncompressedZip', async () => {
    const blob = buildUncompressedZip([
      { name: 'hello.txt', data: new TextEncoder().encode('VaultScope') },
    ]);
    const buf = new Uint8Array(await blob.arrayBuffer());
    // PKZIP local file header signature 0x04034b50 -> 50 4b 03 04
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
    expect(buf[2]).toBe(0x03);
    expect(buf[3]).toBe(0x04);
  });
});
