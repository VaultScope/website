import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forget } from '../../lib/live';
import { ToastProvider } from '../Toast';
import { VersionDef } from './Update';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

let version: Record<string, unknown>;
const show = (running = true) => render(<ToastProvider><MemoryRouter><VersionDef id="s1" name="App" running={running} onUpdated={vi.fn()} /></MemoryRouter></ToastProvider>);

beforeEach(() => {
  forget();
  vi.clearAllMocks();
  version = { kind: 'release', deployed: '1.22.4', latest: '28.4.0', update_available: true, note: null };
  api.get.mockImplementation((path: string) => Promise.resolve(path.endsWith('/version') ? version : { backups: [], limit: 3 }));
});

describe('VersionDef', () => {
  it('offers no update when there is none', async () => {
    version = { kind: 'runtime', deployed: '26', latest: '26', update_available: false, note: null };
    show();
    expect(await screen.findByText('26')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Update' })).toBeNull();
  });

  it('names what runs, what is new, and what a stopped app will load', async () => {
    version = { kind: 'fixed', deployed: '0.16.2', latest: '0.16.3', update_available: true, update_by: 'restart', note: null };
    const { unmount } = show();
    expect(await screen.findByText('0.16.2')).toBeInTheDocument();
    expect(screen.getByText('0.16.3 is available')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(within(screen.getByRole('dialog')).getByText(/This update restarts the app/)).toBeInTheDocument();
    unmount();
    forget();
    version = { kind: 'fixed', deployed: null, latest: '0.16.3', update_available: false, update_by: null, note: 'Version 0.16.3 is loaded at the next start.' };
    show(false);
    expect(await screen.findByText('0.16.3 is loaded at the next start.')).toBeInTheDocument();
  });

  it('leaves a version alone that was chosen in the settings', async () => {
    version = { kind: 'game', deployed: '26.3', latest: '26.4.1', update_available: true, update_by: null, note: 'Version 26.3 is chosen in the settings of this server. Choose another one there to update.' };
    show();
    expect(await screen.findByText('26.4.1 is available')).toBeInTheDocument();
    expect(screen.getByText(/is set in the settings/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Update' })).toBeNull();
  });

  it('explains that a database needs a manual major upgrade', async () => {
    version = { kind: 'fixed', deployed: '14', latest: '14', update_available: false, note: 'Version 16 is available for new apps.' };
    show();
    expect(await screen.findByText(/Version 16 is available for new apps/)).toBeInTheDocument();
  });

  it('sends the update only once the risks are confirmed', async () => {
    api.post.mockImplementation(async () => {
      version = { ...version, update_available: false };
      return { ok: true };
    });
    show();
    expect(await screen.findByText('28.4.0 is available')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('The container may fail to start after the update.')).toBeInTheDocument();
    expect(dialog.getByText(/strongly recommend creating a full backup/)).toBeInTheDocument();
    expect(dialog.getByText(/Downtime/)).toBeInTheDocument();
    const now = dialog.getByRole('button', { name: 'Update now' });
    expect(now).toBeDisabled();
    fireEvent.click(dialog.getByRole('checkbox'));
    fireEvent.click(now);
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/ocd/instances/s1/update', { accept_risks: true }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('button', { name: 'Update' })).toBeNull();
  });

  it('keeps the dialog open and says why when the update fails', async () => {
    api.post.mockRejectedValue(new Error('The app is being installed right now.'));
    show(false);
    fireEvent.click(await screen.findByRole('button', { name: 'Update' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.queryByText(/Downtime/)).toBeNull();
    fireEvent.click(dialog.getByRole('checkbox'));
    fireEvent.click(dialog.getByRole('button', { name: 'Update now' }));
    expect(await screen.findByText(/being installed right now|could not be started/)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
