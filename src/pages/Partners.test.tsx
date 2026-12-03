import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { Partners } from './Partners';
import { renderWithI18n } from '../test/utils';
import { api } from '../lib/api';

describe('Partners page', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue([]);
  });

  it('renders FTHR Clips and Nodvard partner sections with logos and website links', async () => {
    renderWithI18n(
      <HelmetProvider>
        <Partners />
      </HelmetProvider>,
      { route: '/company/partners' },
    );

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/storefront/partners');
    });

    expect(screen.getByRole('heading', { level: 1, name: /Our Partners\./i })).toBeInTheDocument();

    // FTHR Clips
    const fthrLogo = screen.getByRole('img', { name: 'FTHR Clips' });
    expect(fthrLogo).toHaveAttribute('src', '/assets/partners/fthrclips-logo.png');
    expect(screen.getByRole('link', { name: /FTHRClips\.com/i })).toHaveAttribute(
      'href',
      'https://fthrclips.com',
    );
    expect(screen.queryByRole('link', { name: /GitHub Repository/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Discord Community/i })).not.toBeInTheDocument();

    // Nodvard (logo used as partner name)
    const nodvardLogo = screen.getByRole('img', { name: 'Nodvard' });
    expect(nodvardLogo).toHaveAttribute('src', '/assets/partners/nodvard.png');
    expect(screen.getByRole('link', { name: /nodvard\.com/i })).toHaveAttribute(
      'href',
      'https://nodvard.com',
    );
    expect(screen.getByText(/With Nodvard Deck, administrators can manage Docker containers/i)).toBeInTheDocument();
  });
});
