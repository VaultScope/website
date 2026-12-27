import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ForumCategory } from './ForumCategory';

/** A signed-in customer, as the sign-in page stores them. */
function signIn(username = 'sysadmin_mark') {
  localStorage.setItem('vs_claims', JSON.stringify({ sub: '1', email: 'mark@example.com', role: 'customer', audience: 'storefront', iat: 0, exp: Date.now() / 1000 + 3600, username }));
}

function renderComponent(cat = 'infrastructure') {
  return render(
    <MemoryRouter initialEntries={[`/community/forum/${cat}`]}>
      <Routes>
        <Route path="/community/forum/:category" element={<ForumCategory />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ForumCategory', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders category name and description', () => {
    renderComponent('infrastructure');
    expect(screen.getByText('Infrastructure')).toBeDefined();
    expect(screen.getByText(/Cloud VPS, dedicated servers/i)).toBeDefined();
  });

  it('renders clean empty state when no discussions exist', () => {
    renderComponent('infrastructure');
    expect(screen.getByText(/No discussions in this channel yet/i)).toBeDefined();
  });

  it('renders "Category not found" for unknown slug', () => {
    renderComponent('nonexistent');
    expect(screen.getByText(/Category not found/i)).toBeDefined();
  });

  it('renders threads when discussions exist in storage', () => {
    localStorage.setItem(
      'vs_forum_threads_infrastructure',
      JSON.stringify([
        {
          id: 'bgp-peering-setup',
          category: 'infrastructure',
          title: 'Custom BGP peering session on Bare Metal',
          author: 'sysadmin_tim',
          timestamp: '2026-03-01T10:00:00Z',
          replyCount: 3,
          viewCount: 45,
          lastActivity: '2026-03-01T12:00:00Z',
          lastActivityAuthor: 'sysadmin_tim',
          status: 'solved',
        },
      ])
    );

    renderComponent('infrastructure');
    expect(screen.getByText(/Custom BGP peering session/i)).toBeDefined();
    expect(screen.getByText(/sysadmin_tim/)).toBeDefined();
    expect(screen.getByText(/Solved/i)).toBeDefined();
  });

  it('sends signed-out visitors to the sign-in, which leads back to the form', () => {
    localStorage.setItem('vs_username', 'left_over');
    renderComponent('infrastructure');
    expect(screen.getByRole('link', { name: 'Sign in to start a discussion' })).toHaveAttribute('href', `/login?redirect=${encodeURIComponent('/community/forum/infrastructure?new')}`);
    expect(screen.queryByRole('button', { name: 'Start a discussion' })).not.toBeInTheDocument();
  });

  it('does not open the form from the address without a session', () => {
    renderComponent('infrastructure?new');
    expect(screen.queryByRole('textbox', { name: 'Title' })).not.toBeInTheDocument();
  });

  it('publishes under the username of the account, without asking for one', async () => {
    signIn();
    renderComponent('infrastructure?new');
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument();
    expect(screen.getByText('sysadmin_mark')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Title' }), 'BIRD2 on Debian');
    await userEvent.type(screen.getByRole('textbox', { name: /^Message/ }), 'How do I announce both?');
    await userEvent.click(screen.getByRole('button', { name: 'Publish discussion' }));
    expect(screen.getByRole('link', { name: 'BIRD2 on Debian' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('vs_forum_threads_infrastructure')!)[0]).toMatchObject({ author: 'sysadmin_mark', title: 'BIRD2 on Debian' });
  });
});
