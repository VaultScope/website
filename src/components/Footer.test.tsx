import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import { Footer } from './Shared';
import { renderWithI18n } from '../test/utils';

describe('Footer social media icon links', () => {
  it('renders X, TikTok, Discord, and GitHub links with target="_blank" and rel="noopener noreferrer"', () => {
    renderWithI18n(<Footer />);

    const expectedLinks = [
      { label: 'VaultScope on X (@vaultscope_dev)', href: 'https://x.com/vaultscope_dev' },
      { label: 'VaultScope on TikTok (@vaultscope.de)', href: 'https://www.tiktok.com/@vaultscope.de' },
      { label: 'VaultScope on Instagram (@vaultscope.official)', href: 'https://www.instagram.com/vaultscope.official' },
      { label: 'VaultScope Discord', href: 'https://discord.gg/aP64jMRbeh' },
      { label: 'VaultScope on GitHub', href: 'https://github.com/VaultScope' },
    ];

    for (const item of expectedLinks) {
      const link = screen.getByRole('link', { name: item.label });
      expect(link).toHaveAttribute('href', item.href);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }

    expect(screen.queryByRole('heading', { name: /Products/i })).toBeNull();
    expect(screen.getByRole('link', { name: /VaultScope OCD/i })).toHaveAttribute('href', '/deploy/');
    expect(screen.getByRole('link', { name: /Open Source/i })).toHaveAttribute('href', '/company/open-source/');
  });

  it('sorts every link into one of five groups, the legal ones and the cookie settings too', () => {
    renderWithI18n(<Footer />);
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['Hosting', 'Support', 'Community', 'Company', 'Legal']);
    const legal = within(screen.getByRole('heading', { name: 'Legal' }).parentElement!);
    expect(legal.getAllByRole('link')).toHaveLength(7);
    expect(legal.getByRole('button', { name: 'Cookie Settings' })).toBeInTheDocument();
  });
});
