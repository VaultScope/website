import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ToastProvider } from '../Toast';
import { Configure } from './Configure';
import { Variables } from './Variables';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), put: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

let id = 0;
const PATH = () => `/storefront/ocd/instances/v${id}/variables`;
const show = (answer: unknown, restart = vi.fn()) => {
  id += 1;
  api.get.mockResolvedValue(answer);
  render(<ToastProvider><Variables id={`v${id}`} running onRestart={restart} /></ToastProvider>);
  return restart;
};
beforeEach(() => {
  vi.clearAllMocks();
  api.put.mockResolvedValue({ ok: true });
});

it('keeps values hidden, saves the whole set and offers a restart', async () => {
  const restart = show({ variables: { DISCORD_TOKEN: 'abc' }, unavailable: null });
  const value = await screen.findByLabelText('Value of DISCORD_TOKEN');
  expect(value).toHaveAttribute('type', 'password');
  fireEvent.click(screen.getByRole('button', { name: 'Show the value of DISCORD_TOKEN' }));
  expect(value).toHaveAttribute('type', 'text');
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Add variable' }));
  fireEvent.change(screen.getByLabelText('Name of variable 2'), { target: { value: 'LEVEL' } });
  fireEvent.change(screen.getByLabelText('Value of LEVEL'), { target: { value: 'debug' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith(PATH(), { variables: { DISCORD_TOKEN: 'abc', LEVEL: 'debug' } }));
  fireEvent.click(await screen.findByRole('button', { name: 'Restart now' }));
  expect(restart).toHaveBeenCalledOnce();
});

it('takes a pasted .env file and keys of several lines', async () => {
  show({ variables: { A: '1' }, unavailable: null });
  fireEvent.click(await screen.findByRole('button', { name: 'Add variable' }));
  fireEvent.paste(screen.getByLabelText('Name of variable 2'), { clipboardData: { getData: () => 'A=2\nB="x y"\n# note\nC=3' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add variable' }));
  fireEvent.change(screen.getByLabelText('Name of variable 4'), { target: { value: 'KEY' } });
  fireEvent.paste(screen.getByLabelText('Value of KEY'), { clipboardData: { getData: () => 'one\r\ntwo\r\n' } });
  expect(screen.getByLabelText('Value of KEY').tagName).toBe('TEXTAREA');
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith(PATH(), { variables: { A: '2', B: 'x y', C: '3', KEY: 'one\ntwo\n' } }));
});

it('names what is wrong and sends nothing', async () => {
  show({ variables: { A: '1' }, unavailable: null });
  for (const [n, name] of [[2, 'A'], [3, '1B'], [4, '']] as const) {
    fireEvent.click(await screen.findByRole('button', { name: 'Add variable' }));
    fireEvent.change(screen.getByLabelText(`Value of variable ${n}`), { target: { value: 'x' } });
    if (name) fireEvent.change(screen.getByLabelText(`Name of variable ${n}`), { target: { value: name } });
  }
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getAllByRole('alert').map((a) => a.textContent)).toEqual(['This name is there twice.', expect.stringContaining('don’t start with a digit'), 'Enter a name.']);
  expect(api.put).not.toHaveBeenCalled();
});

it('says when the file was changed by hand, and stays away from other apps', async () => {
  show({ variables: {}, unavailable: 'changed_by_hand' });
  expect(await screen.findByText(/changed by hand/)).toBeInTheDocument();
  expect(screen.queryByRole('button')).toBeNull();
});

it('asks for a reinstall after a new game version, and for a restart after other settings', async () => {
  api.get.mockResolvedValue({});
  const reinstall = vi.fn();
  const template = { slug: 'game-x', name: 'X', category: 'Game Servers', env_schema: [{ key: 'MC_VERSION', label: 'Version' }, { key: 'MOTD', label: 'Greeting' }] };
  render(
    <ToastProvider><MemoryRouter>
      <Configure service={{ id: 'g1', config: {} } as never} name="G" game template={template} info={{ egg_variables: [] }} plan="" running onRestart={() => {}} onReinstall={reinstall} onCancelled={() => {}} />
    </MemoryRouter></ToastProvider>,
  );
  const save = async (label: string, value: string) => {
    fireEvent.change(screen.getByLabelText(new RegExp(label)), { target: { value } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled());
  };
  await save('Greeting', 'Hi');
  expect(await screen.findByRole('button', { name: 'Restart now' })).toBeInTheDocument();
  await save('Version', '1.21.4');
  const note = await screen.findByText(/needs a reinstall/);
  fireEvent.click(note.querySelector('button')!);
  expect(reinstall).toHaveBeenCalledOnce();
  expect(screen.queryByText('Your own variables')).toBeNull();
});
