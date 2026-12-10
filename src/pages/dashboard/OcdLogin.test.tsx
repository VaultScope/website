import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mockPost = vi.fn();
vi.mock('../../lib/api', () => ({ api: { post: (...a: unknown[]) => mockPost(...a) } }));
vi.mock('../../i18n/context', () => ({ useLanguage: () => ({ locale: 'en' }) }));

import { OcdLogin } from './OcdLogin';

const replace = vi.fn();

describe('OcdLogin', () => {
  beforeEach(() => {
    mockPost.mockReset();
    replace.mockReset();
    vi.stubGlobal('location', { ...window.location, replace });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('passes the panel request to the API and follows the returned callback', async () => {
    mockPost.mockResolvedValue({ redirect: 'https://ocd.vaultscope.de/auth/oauth/callback/authentik?code=c&state=s' });
    render(
      <MemoryRouter initialEntries={['/dashboard/ocd-login?client_id=ocd-panel&redirect_uri=https%3A%2F%2Focd.vaultscope.de%2Fauth%2Foauth%2Fcallback%2Fauthentik&response_type=code&state=s']}>
        <OcdLogin />
      </MemoryRouter>,
    );
    await waitFor(() => expect(replace).toHaveBeenCalledWith('https://ocd.vaultscope.de/auth/oauth/callback/authentik?code=c&state=s'));
    expect(mockPost).toHaveBeenCalledWith('/storefront/sso/ocd/authorize', expect.objectContaining({
      client_id: 'ocd-panel',
      redirect_uri: 'https://ocd.vaultscope.de/auth/oauth/callback/authentik',
      state: 's',
    }));
  });

  it('shows the API error and does not navigate', async () => {
    mockPost.mockRejectedValue(new Error('Please confirm your email address first.'));
    render(
      <MemoryRouter initialEntries={['/dashboard/ocd-login?client_id=ocd-panel&redirect_uri=https%3A%2F%2Focd.vaultscope.de%2Fcb']}>
        <OcdLogin />
      </MemoryRouter>,
    );
    expect(await screen.findByText('Please confirm your email address first.')).toBeDefined();
    expect(replace).not.toHaveBeenCalled();
  });

  it('rejects an incomplete link without calling the API', async () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/ocd-login']}>
        <OcdLogin />
      </MemoryRouter>,
    );
    expect(await screen.findByText(/This sign-in link is incomplete/)).toBeDefined();
    expect(mockPost).not.toHaveBeenCalled();
  });
});
