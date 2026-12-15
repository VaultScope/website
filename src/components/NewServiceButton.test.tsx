import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { NewServiceButton } from './NewServiceButton';

function renderButton() {
  return render(
    <MemoryRouter>
      <NewServiceButton />
    </MemoryRouter>
  );
}

describe('NewServiceButton', () => {
  it('links to the order page', () => {
    renderButton();
    expect(screen.getByRole('link', { name: 'New service' }).getAttribute('href')).toBe('/dashboard/new');
  });

  it('opens a menu with one entry per kind of service, each going to its tab', () => {
    renderButton();
    const toggle = screen.getByRole('button', { name: 'Choose what to order' });
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const items = screen.getAllByRole('menuitem');
    expect(items.map((i) => i.getAttribute('href'))).toEqual([
      '/dashboard/new?category=vps',
      '/dashboard/new?category=ds',
      '/dashboard/new?category=odp',
      '/dashboard/new?category=game',
      '/dashboard/new?category=storage',
    ]);
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(items[0], { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[1]);

    fireEvent.keyDown(items[1], { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(toggle);
  });

  it('closes when clicking elsewhere', () => {
    renderButton();
    fireEvent.click(screen.getByRole('button', { name: 'Choose what to order' }));
    expect(screen.getByRole('menu')).toBeDefined();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
