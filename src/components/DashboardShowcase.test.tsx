import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../i18n';
import { DashboardShowcase } from './DashboardShowcase';
import { DEDICATED_SHOWCASE, VPS_SHOWCASE } from '../data/dashboardShowcases';

function renderShowcase(showcase = DEDICATED_SHOWCASE, path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LanguageProvider>
        <DashboardShowcase showcase={showcase} />
      </LanguageProvider>
    </MemoryRouter>,
  );
}

describe('DashboardShowcase', () => {
  it('serves the phone capture by default and the desktop capture from 1024px', () => {
    renderShowcase(VPS_SHOWCASE);
    const img = screen.getByRole('img', { name: /Cloud VPS list/ });
    expect(img.getAttribute('srcset')).toMatch(/vps-phone/);
    expect(img).toHaveAttribute('width', '440');
    const source = img.closest('picture')?.querySelector('source');
    expect(source).toHaveAttribute('media', '(min-width: 1024px)');
    expect(source?.getAttribute('srcset')).toMatch(/vps(-1280)?\.webp/);
    // A single view needs no tabs.
    expect(screen.queryByRole('tablist')).toBeNull();
  });

  it('switches views with the tabs and the arrow keys', () => {
    renderShowcase();
    const [servers, controls] = screen.getAllByRole('tab');
    expect(servers).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('img', { name: /Dedicated server list/ })).toBeInTheDocument();

    fireEvent.click(controls);
    expect(controls).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: /Reboot, power and console/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /hardware reboot/ })).toBeInTheDocument();

    fireEvent.keyDown(controls, { key: 'ArrowRight' });
    expect(servers).toHaveAttribute('aria-selected', 'true');
    expect(servers).toHaveFocus();
  });

  it('opens the desktop capture at full size and closes on Escape', () => {
    renderShowcase();
    const open = screen.getByRole('button', { name: 'View full size' });
    open.focus();
    fireEvent.click(open);
    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelector('img')).toHaveAttribute('width', '1925');
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(open).toHaveFocus();
  });

  it('shows German copy on /de pages', () => {
    renderShowcase(DEDICATED_SHOWCASE, '/de/infrastructure/dedicated');
    expect(screen.getByRole('heading', { level: 2, name: /Bare Metal, an das Sie wirklich herankommen/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Serversteuerung' })).toBeInTheDocument();
  });
});
