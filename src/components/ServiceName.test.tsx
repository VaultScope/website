import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// A plain function rather than vi.fn(): Vitest's mock-result tracking reports a rejected
// promise from a reconfigured vi.fn() even though the component catches it.
const patch = vi.hoisted(() => ({
  calls: [] as unknown[][],
  impl: (..._args: unknown[]): Promise<unknown> => Promise.resolve({}),
}));
vi.mock('../lib/api', () => ({
  api: {
    patch: (...args: unknown[]) => {
      patch.calls.push(args);
      return patch.impl(...args);
    },
  },
}));

import { ServiceName } from './ServiceName';

function rename(to: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Rename' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: to } });
  fireEvent.click(screen.getByRole('button', { name: 'Save name' }));
}

describe('ServiceName', () => {
  beforeEach(() => {
    patch.calls = [];
    patch.impl = () => Promise.resolve({});
  });

  it('renames through PATCH and reports the saved name', async () => {
    patch.impl = () => Promise.resolve({ name: 'Survival' });
    const onRenamed = vi.fn();
    render(<ServiceName serviceId="s 1" name="Game 4 GB (minecraft-paper)" fallback="srv" onRenamed={onRenamed} />);
    expect(screen.getByRole('heading', { name: 'Game 4 GB (minecraft-paper)' })).toBeDefined();
    rename('  Survival ');
    await waitFor(() => expect(onRenamed).toHaveBeenCalledWith('Survival'));
    expect(patch.calls).toEqual([['/storefront/services/s%201', { name: 'Survival' }]]);
  });

  it('refuses an empty name without calling the API', () => {
    render(<ServiceName serviceId="s1" name="Old" fallback="srv" onRenamed={vi.fn()} />);
    rename('   ');
    expect(screen.getByRole('alert').textContent).toBe('Enter a name.');
    expect(patch.calls).toEqual([]);
  });

  it('shows the API error and stays in edit mode', async () => {
    patch.impl = () => Promise.reject(new Error('Name can be at most 64 characters.'));
    const onRenamed = vi.fn();
    render(<ServiceName serviceId="s1" name="Old" fallback="srv" onRenamed={onRenamed} />);
    rename('New');
    await waitFor(() => expect(screen.queryByRole('alert')?.textContent).toBe('Name can be at most 64 characters.'));
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeDefined();
    expect(onRenamed).not.toHaveBeenCalled();
  });

  it('hides the rename button when renaming is not allowed', () => {
    render(<ServiceName serviceId="s1" name="Old" fallback="srv" canRename={false} onRenamed={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Rename' })).toBeNull();
  });
});
