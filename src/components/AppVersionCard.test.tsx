import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AppVersionCard } from './AppVersionCard';
import { ToastProvider } from './Toast';

vi.mock('../lib/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import { api } from '../lib/api';
const mockGet = vi.mocked(api.get);
const mockPost = vi.mocked(api.post);

function renderCard(running = true) {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <AppVersionCard serviceId="svc 1" running={running} />
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe('AppVersionCard', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPost.mockReset();
  });

  it('shows deployed and latest version and the update button when an update exists', async () => {
    mockGet.mockResolvedValue({ kind: 'release', deployed: '1.22.4', latest: '28.4.0', update_available: true, note: null });
    renderCard();
    expect(await screen.findByTestId('deployed-version')).toHaveTextContent('v1.22.4');
    expect(screen.getByTestId('latest-version')).toHaveTextContent('v28.4.0');
    expect(mockGet).toHaveBeenCalledWith('/storefront/ocd/instances/svc%201/version');
    expect(screen.getByRole('button', { name: /update available/i })).toBeInTheDocument();
  });

  it('says up to date and offers no update when there is none', async () => {
    mockGet.mockResolvedValue({ kind: 'runtime', deployed: '26', latest: '26', update_available: false, note: null });
    renderCard();
    expect(await screen.findByText('Up to date.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /update available/i })).toBeNull();
  });

  it('shows the note for databases that need a manual major upgrade', async () => {
    mockGet.mockResolvedValue({
      kind: 'fixed',
      deployed: '14',
      latest: '14',
      update_available: false,
      note: 'Version 16 is available for new apps.',
    });
    renderCard();
    expect(await screen.findByText('Version 16 is available for new apps.')).toBeInTheDocument();
  });

  it('requires the risk confirmation before the update is sent', async () => {
    mockGet.mockResolvedValue({ kind: 'release', deployed: '1.22.4', latest: '28.4.0', update_available: true, note: null });
    mockPost.mockResolvedValue({ ok: true, message: 'Updating from 1.22.4 to 28.4.0.' });
    renderCard();
    fireEvent.click(await screen.findByRole('button', { name: /update available/i }));

    expect(screen.getByRole('dialog', { name: 'Update container' })).toBeInTheDocument();
    expect(screen.getByText('The container may fail to start after the update.')).toBeInTheDocument();
    expect(screen.getByText(/strongly recommend creating a full backup/i)).toBeInTheDocument();
    expect(screen.getByText(/Downtime/)).toBeInTheDocument();

    const updateNow = screen.getByRole('button', { name: 'Update now' });
    expect(updateNow).toBeDisabled();
    fireEvent.click(updateNow);
    expect(mockPost).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('checkbox'));
    expect(updateNow).toBeEnabled();
    fireEvent.click(updateNow);

    await waitFor(() =>
      expect(mockPost).toHaveBeenCalledWith('/storefront/ocd/instances/svc%201/update', { accept_risks: true }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('button', { name: /update available/i })).toBeNull();
  });

  it('keeps the dialog open and shows the error when the update fails', async () => {
    mockGet.mockResolvedValue({ kind: 'runtime', deployed: '22', latest: '26', update_available: true, note: null });
    mockPost.mockRejectedValue(new Error('The app is being installed right now.'));
    renderCard(false);
    fireEvent.click(await screen.findByRole('button', { name: /update available/i }));
    expect(screen.queryByText(/Downtime/)).toBeNull();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Update now' }));
    expect(await screen.findByText('The app is being installed right now.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
