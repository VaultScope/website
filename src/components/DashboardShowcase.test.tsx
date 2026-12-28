import { existsSync } from 'node:fs';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';
import * as data from '../data/dashboardShowcases';
import account from '../demo/account.json';
import { LanguageProvider } from '../i18n';
import { DashboardShowcase } from './DashboardShowcase';

const show = (showcase: data.Showcase, path = '/') =>
  render(<MemoryRouter initialEntries={[path]}><LanguageProvider><DashboardShowcase showcase={showcase} /></LanguageProvider></MemoryRouter>);

it('leads from the picture to the same page of the example account', () => {
  show(data.OCD_SHOWCASE);
  fireEvent.click(screen.getByRole('tab', { name: 'Domains' }));
  expect(screen.getByRole('heading', { name: 'Your address, with HTTPS' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Try it without an account' })).toHaveAttribute('href', '/dashboard/odp/d10f5f0f-538f-42bd-a52e-7f547bd59722?tab=domains&demo');
});

it('shows the dashboard in the language of the page', () => {
  show(data.VPS_SHOWCASE, '/de/infrastructure/cloud');
  expect(screen.queryByRole('tablist')).toBeNull();
  for (const img of screen.getAllByAltText(/Seite eines Cloud VPS/)) expect(img.getAttribute('src')).toMatch(/vps-de-(dark|light)/);
});

it('has every picture, and every service in the example account', () => {
  const services = (account.answers['/storefront/services'] as { id: string }[]).map((s) => s.id);
  for (const { views } of [data.VPS_SHOWCASE, data.DEDICATED_SHOWCASE, data.OCD_SHOWCASE, data.GAMES_SHOWCASE, data.SFTP_SHOWCASE]) {
    for (const { shot, path } of views) {
      for (const lang of ['en', 'de']) for (const theme of ['dark', 'light']) for (const phone of ['', '-phone']) expect(existsSync(`src/assets/dashboard/${shot}-${lang}-${theme}${phone}.webp`), shot).toBe(true);
      const id = /[\da-f-]{36}/.exec(path)?.[0];
      if (id) expect(services).toContain(id);
    }
  }
});
