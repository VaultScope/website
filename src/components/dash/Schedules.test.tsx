import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../i18n';
import { api } from '../../lib/api';
import { ToastProvider } from '../Toast';
import { Schedules } from './Schedules';

vi.mock('../../lib/api', async (real) => ({ ...(await real<typeof import('../../lib/api')>()), api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const nightly = { id: 7, name: 'Nightly restart', on: true, running: false, only_when_online: true, times: { minute: '0', hour: '4', day_of_month: '*', month: '*', day_of_week: '*' }, timezone: zone, steps: [{ action: 'command', command: 'say Restart soon', wait_seconds: 0 }, { action: 'restart', wait_seconds: 300 }], next_at: '2027-01-02T03:00:00Z' };
const answer = (part: object) => vi.mocked(api.get).mockResolvedValue({ schedules: [], limit: 20, backups: true, unavailable: null, ...part } as never);
let count = 0;
const show = () => render(<MemoryRouter><LanguageProvider><ToastProvider><Schedules id={`s${(count += 1)}`} name="Survival" game /></ToastProvider></LanguageProvider></MemoryRouter>);

beforeEach(() => vi.clearAllMocks());

it('makes a schedule: warn, wait, restart, on two days', async () => {
  answer({});
  vi.mocked(api.post).mockResolvedValue({} as never);
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Create the first schedule' }));
  const form = within(screen.getByRole('dialog'));
  fireEvent.click(form.getByRole('button', { name: 'Save' }));
  expect(form.getByRole('alert')).toHaveTextContent('Enter a name.');
  expect(api.post).not.toHaveBeenCalled();

  fireEvent.change(form.getByLabelText('Name'), { target: { value: 'Weekend restart' } });
  fireEvent.click(form.getByRole('radio', { name: 'Weekly' }));
  fireEvent.click(form.getByRole('checkbox', { name: 'Mon' }));
  fireEvent.click(form.getByRole('checkbox', { name: 'Sat' }));
  fireEvent.click(form.getByRole('checkbox', { name: 'Sun' }));
  fireEvent.change(form.getByLabelText('Time'), { target: { value: '05:30' } });
  fireEvent.change(form.getByLabelText('Step 1'), { target: { value: 'command' } });
  fireEvent.change(form.getByLabelText('Command for step 1'), { target: { value: 'say Restart soon' } });
  fireEvent.click(form.getByRole('button', { name: 'Add step' }));
  fireEvent.click(form.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith(`/storefront/ocd/instances/s${count}/schedules`, {
    name: 'Weekend restart', on: true, only_when_online: false, timezone: zone,
    times: { minute: '30', hour: '5', day_of_month: '*', month: '*', day_of_week: '0,6' },
    steps: [{ action: 'command', command: 'say Restart soon', wait_seconds: 0 }, { action: 'restart', command: null, wait_seconds: 300 }],
  }));
});

it('switches one off without changing the rest, runs and deletes it', async () => {
  answer({ schedules: [nightly] });
  for (const call of [api.put, api.post, api.delete]) vi.mocked(call).mockResolvedValue({} as never);
  show();
  fireEvent.click(await screen.findByRole('switch', { name: 'Turn on Nightly restart' }));
  const { id, running, next_at, ...rest } = nightly;
  void [running, next_at];
  await waitFor(() => expect(api.put).toHaveBeenCalledWith(expect.stringMatching(/schedules\/7$/), { ...rest, on: false }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Run Nightly restart now' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Run Nightly restart now' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Run now' }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith(expect.stringMatching(`schedules/${id}/run$`), {}));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Delete Nightly restart' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(api.delete).toHaveBeenCalledWith(expect.stringMatching(/schedules\/7$/)));
});

it('leaves alone what only the panel understands', async () => {
  answer({ schedules: [{ ...nightly, steps: [{ action: 'other', wait_seconds: 0 }] }] });
  show();
  expect(await screen.findByRole('switch')).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Edit Nightly restart' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Delete Nightly restart' })).toBeEnabled();
});

it('says why there are none', async () => {
  answer({ unavailable: 'own_server' });
  show();
  expect(await screen.findByText('Schedules aren’t managed here')).toBeInTheDocument();
});
