import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ResetPassword } from './ResetPassword';

vi.mock('../i18n', () => ({
  useLanguage: () => ({ locale: 'en', localePath: (p: string) => p }),
}));
vi.mock('../lib/useDocumentMeta', () => ({ useDocumentMeta: () => {} }));

const fetchMock = vi.fn();

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <ResetPassword />
    </MemoryRouter>,
  );
}

describe('ResetPassword', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('requests a reset link and shows the neutral confirmation', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ message: 'If an account exists, we sent a link.' }) });
    renderAt('/reset-password');
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'jane@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('If an account exists'));
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/auth\/forgot-password$/);
    expect(JSON.parse(init.body)).toEqual({ email: 'jane@example.com' });
  });

  it('checks the new password locally before sending it', async () => {
    renderAt('/reset-password?token=' + 'a'.repeat(64));
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'longenough' } });
    fireEvent.change(screen.getByLabelText('Repeat password'), { target: { value: 'different1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('do not match');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends token and new password, then offers sign in', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ message: 'Your password has been changed.' }) });
    const token = 'b'.repeat(64);
    renderAt('/reset-password?token=' + token);
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'new-password-1' } });
    fireEvent.change(screen.getByLabelText('Repeat password'), { target: { value: 'new-password-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('changed'));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ token, new_password: 'new-password-1' });
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toBeInTheDocument();
  });

  it('explains an expired link', async () => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ error: 'This reset link is invalid or has expired.' }) });
    renderAt('/reset-password?token=' + 'c'.repeat(64));
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'new-password-1' } });
    fireEvent.change(screen.getByLabelText('Repeat password'), { target: { value: 'new-password-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('expired');
    fireEvent.click(screen.getByRole('button', { name: 'Request a new link' }));
    expect(await screen.findByLabelText('Email address')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
