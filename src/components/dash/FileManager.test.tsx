import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forget } from '../../lib/live';
import { FileManager, type Entry } from './FileManager';
import { Logs } from './Logs';

const { api, failed } = vi.hoisted(() => ({ api: { get: vi.fn(), put: vi.fn(), post: vi.fn() }, failed: vi.fn() }));
vi.mock('../../lib/api', () => ({ api }));
vi.mock('../Toast', () => ({ useToast: () => ({ error: failed, success: vi.fn() }) }));

const BASE = '/storefront/ocd/instances/s1/files';
const entry = (name: string, more: Partial<Entry> = {}): Entry => ({ name, folder: false, link: false, size_bytes: 12, editable: true, archive: false, changed_at: '2026-12-20T10:00:00Z', ...more });
const FILES = [entry('plugins', { folder: true, editable: false }), entry('server.properties'), entry('paper.jar', { editable: false }), entry('old.zip', { editable: false, archive: true })];
let texts: Record<string, string>;

function Where() {
  return <output>{decodeURIComponent(useLocation().search)}</output>;
}
const show = (address = '/x?tab=files') => render(<MemoryRouter initialEntries={[address]}><FileManager id="s1" game /><Where /></MemoryRouter>);
const where = () => screen.getByRole('status', { name: '' }).textContent;

beforeEach(() => {
  vi.clearAllMocks();
  forget();
  texts = { '/server.properties': 'motd=Hi' };
  api.get.mockImplementation((path: string) => {
    const [at, query] = path.split('?');
    const q = new URLSearchParams(query);
    if (at === BASE) return Promise.resolve({ directory: q.get('directory'), files: q.get('directory') === '/' ? FILES : [], unavailable: null });
    const file = q.get('path')!;
    return file in texts ? Promise.resolve({ path: file, text: texts[file] }) : Promise.reject(Object.assign(new Error("This isn't a text file. Download it instead."), { status: 400 }));
  });
  api.put.mockResolvedValue({ ok: true });
  api.post.mockResolvedValue({ ok: true });
});

const menu = async (name: string, item: string) => {
  fireEvent.click(await screen.findByRole('button', { name: `More for ${name}` }));
  fireEvent.click(screen.getByRole('menuitem', { name: item }));
};

describe('The files of a game server', () => {
  it('opens folders, and leads back through the path', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'plugins' }));
    expect(await screen.findByText(/This folder is empty/)).toBeTruthy();
    expect(where()).toBe('?tab=files&dir=/plugins');
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Folder' })).getByRole('button', { name: 'Files' }));
    expect(await screen.findByRole('button', { name: 'server.properties' })).toBeTruthy();
    expect(where()).toBe('?tab=files');
    // What isn't text is no button.
    expect(screen.queryByRole('button', { name: 'paper.jar' })).toBeNull();
  });

  it('keeps what was typed until it is saved', async () => {
    const first = show();
    fireEvent.click(await screen.findByRole('button', { name: 'server.properties' }));
    const save = async () => (await screen.findByRole('button', { name: 'Save' })) as HTMLButtonElement;
    expect((await save()).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Contents of server.properties'), { target: { value: 'motd=Hello' } });
    first.unmount();

    show('/x?tab=files&file=/server.properties');
    const text = (await screen.findByLabelText('Contents of server.properties')) as HTMLTextAreaElement;
    expect(text.value).toBe('motd=Hello');
    expect(screen.getByText('Not saved yet')).toBeTruthy();
    fireEvent.keyDown(text, { key: 's', ctrlKey: true });
    await waitFor(() => expect(api.put).toHaveBeenCalled());
    const [path, body] = api.put.mock.calls[0] as [string, Blob];
    expect(path).toBe(`${BASE}/content?path=${encodeURIComponent('/server.properties')}`);
    const sent = await new Promise((done) => {
      const reader = new FileReader();
      reader.onload = () => done(reader.result);
      reader.readAsText(body);
    });
    expect(sent).toBe('motd=Hello');
    await waitFor(() => expect(screen.queryByText('Not saved yet')).toBeNull());
    expect(text.value).toBe('motd=Hello');
  });

  it('keeps the text when saving fails, and discards it when asked', async () => {
    api.put.mockRejectedValue(new Error('no'));
    show('/x?tab=files&file=/server.properties');
    const text = (await screen.findByLabelText('Contents of server.properties')) as HTMLTextAreaElement;
    fireEvent.change(text, { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(failed).toHaveBeenCalled());
    expect(text.value).toBe('x');
    fireEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    expect(text.value).toBe('motd=Hi');
  });

  it('says why a file can’t be opened', async () => {
    show('/x?tab=files&file=/paper.jar');
    expect(await screen.findByText(/isn.t a text file/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  });

  it('deletes what is selected, after asking', async () => {
    show();
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Select plugins' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select old.zip' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Delete 2 entries?' })).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith(`${BASE}/delete`, { directory: '/', names: ['plugins', 'old.zip'] }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('asks before it replaces a file, and refuses what is too large', async () => {
    show();
    const pick = (file: File) => fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
    await screen.findByRole('button', { name: 'Upload' });
    pick(new File(['b'], 'server.properties'));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Replace “server.properties”?' })).getByRole('button', { name: 'Replace' }));
    await waitFor(() => expect(api.put).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const large = new File(['b'], 'world.zip');
    Object.defineProperty(large, 'size', { value: 21 * 1024 * 1024 });
    pick(large);
    expect(failed.mock.calls[0][0]).toMatch(/larger than 20 MB/);
    expect(api.put).toHaveBeenCalledTimes(1);
  });

  it('renames only to a free name', async () => {
    show();
    await menu('old.zip', 'Rename');
    const dialog = within(screen.getByRole('dialog'));
    const act = () => dialog.getByRole('button', { name: 'Rename' }) as HTMLButtonElement;
    for (const name of ['paper.jar', 'a/b', ' ', 'old.zip']) {
      fireEvent.change(dialog.getByLabelText('Name'), { target: { value: name } });
      expect(act().disabled, name).toBe(true);
    }
    fireEvent.change(dialog.getByLabelText('Name'), { target: { value: 'new.zip' } });
    fireEvent.click(act());
    await waitFor(() => expect(api.post).toHaveBeenCalledWith(`${BASE}/rename`, { directory: '/', from: 'old.zip', to: 'new.zip' }));
  });

  it('explains when there is nothing to manage', async () => {
    api.get.mockResolvedValue({ directory: '/', files: [], unavailable: 'own_server' });
    show();
    expect(await screen.findByText(/runs on a server of your own/)).toBeTruthy();
  });
});

describe('The console of a game server', () => {
  const open = (console: 'on' | 'off') => render(<MemoryRouter><Logs id="s1" name="S" console={console} /></MemoryRouter>);
  beforeEach(() => api.get.mockResolvedValue({ logs: 'ready' }));

  it('sends a command, and brings earlier ones back', async () => {
    open('on');
    const field = (await screen.findByLabelText('Command for the console')) as HTMLInputElement;
    fireEvent.change(field, { target: { value: ' say hi ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/ocd/instances/s1/command', { command: 'say hi' }));
    await waitFor(() => expect(field.value).toBe(''));
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(field.value).toBe('say hi');
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(field.value).toBe('');
  });

  it('takes no commands while the server is off', async () => {
    open('off');
    expect(((await screen.findByLabelText('Command for the console')) as HTMLInputElement).disabled).toBe(true);
  });
});
