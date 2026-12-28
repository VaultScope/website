import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmModal } from '../Modal';
import { ToastProvider } from '../Toast';
import { Cancel } from './Cancel';
import { Code } from './Code';
import { ImportEnv } from './Env';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));
beforeEach(() => {
  vi.clearAllMocks();
  api.get.mockResolvedValue({});
  api.post.mockResolvedValue({});
});

it('waits for the name before something that can’t be undone', () => {
  const done = vi.fn();
  render(<ConfirmModal open danger retype="web-prod" onClose={() => {}} onConfirm={done} title="Reinstall?" confirmLabel="Reinstall" />);
  const act = screen.getByRole('button', { name: 'Reinstall' });
  expect(act).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/type web-prod/), { target: { value: 'web-pro' } });
  expect(act).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/type web-prod/), { target: { value: ' Web-Prod ' } });
  fireEvent.click(act);
  expect(done).toHaveBeenCalledOnce();
});

it('asks for the name only when a service ends at once', async () => {
  render(<ToastProvider><MemoryRouter><Cancel service={{ id: 'x' }} name="web-prod" onClose={() => {}} onDone={() => {}} /></MemoryRouter></ToastProvider>);
  fireEvent.click(screen.getByRole('checkbox'));
  expect(screen.getByRole('button', { name: 'Cancel at period end' })).toBeEnabled();
  fireEvent.click(screen.getByRole('radio', { name: /Immediately/ }));
  const act = screen.getByRole('button', { name: 'Cancel now' });
  expect(act).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/type web-prod/), { target: { value: 'web-prod' } });
  fireEvent.click(act);
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/services/x/cancel', expect.objectContaining({ mode: 'immediate' })));
});

it('fills in what a .env file and the app have in common', () => {
  const take = vi.fn();
  render(<ImportEnv fields={[{ key: 'PORT' }, { key: 'DEBUG', type: 'checkbox', on: '1', off: '0' }]} onClose={() => {}} onTake={take} />);
  expect(screen.getByRole('button', { name: 'Fill in' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('.env'), { target: { value: 'export PORT=8080 # web\nDEBUG=true\nOTHER=1\nnonsense' } });
  expect(screen.getByRole('status')).toHaveTextContent('2 settings found');
  expect(screen.getByText('Not a setting of this app: OTHER')).toBeInTheDocument();
  expect(screen.getByText('Can’t be read: line 4')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Fill in' }));
  expect(take).toHaveBeenCalledWith({ PORT: '8080', DEBUG: '1' });
});

it('colours a config file and leaves other files alone', () => {
  const { container, rerender } = render(<Code name="server.properties" value={'# x\nmotd=Hi'} onChange={() => {}} />);
  expect(container.querySelector('[data-kind="key"]')).toHaveTextContent('motd');
  expect(container.querySelector('pre')?.textContent).toBe('# x\nmotd=Hi\n');
  rerender(<Code name="run.sh" value="# x" onChange={() => {}} />);
  expect(container.querySelector('pre')).toBeNull();
});
