import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../components/Toast';
import { LanguageProvider } from '../../i18n';
import { forget } from '../../lib/live';
import { Alerts, type AlertChannel, type AlertList } from './Alerts';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }));
vi.mock('../../lib/api', () => ({ api }));

const channel = (more: Partial<AlertChannel> = {}): AlertChannel => ({ id: 'a', kind: 'ntfy', hint: 'ntfy.sh/ale…', events: ['storage', 'crash', 'backup', 'update'], storage_percent: 90, enabled: true, ...more });
const show = (list: Partial<AlertList>) => {
  api.get.mockResolvedValue({ channels: [], discord: null, discord_available: true, ...list });
  render(<MemoryRouter><LanguageProvider><ToastProvider><Alerts /></ToastProvider></LanguageProvider></MemoryRouter>);
};

beforeEach(() => {
  forget();
  localStorage.clear();
  Object.values(api).forEach((f) => f.mockReset());
});

describe('Alerts', () => {
  it('adds an ntfy topic and sends a test message right away', async () => {
    show({});
    api.post.mockImplementation((path: string) => Promise.resolve(path.endsWith('/test') ? { sent: true } : { channel: channel(), secret: null }));
    fireEvent.click(await screen.findByRole('button', { name: 'Add alert' }));
    const box = within(screen.getByRole('dialog'));
    fireEvent.change(box.getByRole('combobox', { name: /Send to/ }), { target: { value: 'ntfy' } });
    fireEvent.change(box.getByLabelText(/Address of the topic/), { target: { value: 'https://ntfy.sh/alex' } });
    fireEvent.click(box.getByRole('checkbox', { name: 'Invoice due' }));
    fireEvent.click(box.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/alerts/a/test'));
    expect(api.post.mock.calls[0]).toEqual(['/storefront/alerts', { kind: 'ntfy', url: 'https://ntfy.sh/alex', events: ['storage', 'crash', 'backup', 'update', 'invoice'], storage_percent: 90, language: 'en' }]);
    expect(await screen.findByText(/Full storage, crashes, failed backups and automatic updates/)).toBeTruthy();
  });

  it('offers no invoices by email and asks to link Discord first', async () => {
    show({});
    fireEvent.click(await screen.findByRole('button', { name: 'Add alert' }));
    const box = within(screen.getByRole('dialog'));
    expect(box.queryByRole('checkbox', { name: 'Invoice due' })).toBeNull();
    fireEvent.change(box.getByRole('combobox', { name: /Send to/ }), { target: { value: 'discord_dm' } });
    expect(box.getByRole('link', { name: 'link your Discord account' })).toBeTruthy();
    expect((box.getByRole('button', { name: 'Add' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the secret of a webhook once, before any message', async () => {
    show({});
    api.post.mockResolvedValue({ channel: channel({ kind: 'webhook', hint: 'example.com/…' }), secret: 'whsec_1' });
    fireEvent.click(await screen.findByRole('button', { name: 'Add alert' }));
    const box = within(screen.getByRole('dialog'));
    fireEvent.change(box.getByRole('combobox', { name: /Send to/ }), { target: { value: 'webhook' } });
    fireEvent.change(box.getByLabelText(/^Address/), { target: { value: 'https://example.com/x' } });
    fireEvent.click(box.getByRole('button', { name: 'Add' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Show the secret' }));
    expect(screen.getByText('whsec_1')).toBeTruthy();
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('says why nothing arrives, and pauses', async () => {
    show({ channels: [channel({ last_problem: 'gone' })] });
    expect(await screen.findByText(/This address no longer exists/)).toBeTruthy();
    api.patch.mockResolvedValue(channel({ enabled: false }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit: ntfy' }));
    const box = within(screen.getByRole('dialog'));
    fireEvent.click(box.getByRole('switch', { name: /Send messages/ }));
    fireEvent.click(box.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Paused')).toBeTruthy();
    expect(api.patch.mock.calls[0][1].enabled).toBe(false);
  });

  it('lets our support only look', async () => {
    localStorage.setItem('vs_impersonating', 'true');
    show({ channels: [channel()] });
    expect(await screen.findByText('ntfy.sh/ale…')).toBeTruthy();
    expect(screen.queryAllByRole('button')).toEqual([]);
  });
});
