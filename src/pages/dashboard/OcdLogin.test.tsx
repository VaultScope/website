import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../lib/api';
import { failure, show } from '../../test/dashboard';
import { OcdLogin } from './OcdLogin';

vi.mock('../../components/site/AccountPage', () => ({ AccountPage: ({ children }: { children: React.ReactNode }) => children }));

const LINK = '/dashboard/ocd-login?client_id=ocd-panel&redirect_uri=https%3A%2F%2Focd.vaultscope.de%2Fauth%2Foauth%2Fcallback%2Fauthentik&response_type=code&state=s';
const BACK = 'https://ocd.vaultscope.de/auth/oauth/callback/authentik?code=c&state=s';
const replace = vi.fn();
const post = () => vi.spyOn(api, 'post');
beforeEach(() => {
  replace.mockReset();
  vi.stubGlobal('location', { ...window.location, replace });
});

describe('signing in to the OCD panel', () => {
  it('passes the panel’s request to the API and goes back with the answer', async () => {
    const asked = post().mockResolvedValue({ redirect: BACK });
    show(<OcdLogin />, LINK);
    expect(screen.getByRole('heading', { name: 'Opening the OCD panel…' })).toBeInTheDocument();
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(BACK));
    expect(asked).toHaveBeenCalledExactlyOnceWith('/storefront/sso/ocd/authorize', {
      client_id: 'ocd-panel',
      redirect_uri: 'https://ocd.vaultscope.de/auth/oauth/callback/authentik',
      response_type: 'code',
      state: 's',
    });
  });

  it('explains what is in the way, and stays here', async () => {
    post().mockRejectedValue(failure(400, 'Please confirm your email address first. The OCD panel signs you in with it.'));
    show(<OcdLogin />, LINK);
    expect(await screen.findByText(/Please confirm your email address first/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Go to the OCD panel' })).toHaveAttribute('href', 'https://ocd.vaultscope.de/');
    expect(replace).not.toHaveBeenCalled();
  });

  it('asks nothing when the link is not complete', async () => {
    const asked = post();
    show(<OcdLogin />, '/dashboard/ocd-login');
    expect(await screen.findByText(/This link is not complete/)).toBeInTheDocument();
    expect(asked).not.toHaveBeenCalled();
  });

  it.each(['https://evil.example/cb?code=c', 'http://ocd.vaultscope.de/cb?code=c', 'https://a:b@ocd.vaultscope.de/cb', 'javascript:alert(1)', 'nonsense'])('gives the code to nobody but the panel: %s', async (redirect) => {
    post().mockResolvedValue({ redirect });
    show(<OcdLogin />, LINK);
    expect(await screen.findByRole('heading', { name: 'The OCD panel could not be opened' })).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('can be tried again after a lost connection', async () => {
    const asked = post().mockRejectedValueOnce(new Error('Failed to fetch')).mockResolvedValue({ redirect: BACK });
    show(<OcdLogin />, LINK);
    const again = await screen.findByRole('button', { name: 'Try again' });
    await act(async () => fireEvent.click(again));
    await waitFor(() => expect(replace).toHaveBeenCalledWith(BACK));
    expect(asked).toHaveBeenCalledTimes(2);
  });
});
