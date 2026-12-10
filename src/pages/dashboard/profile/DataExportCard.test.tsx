import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const mockPost = vi.fn();
vi.mock('../../../lib/api', () => ({ api: { post: (...a: unknown[]) => mockPost(...a) } }));

import { DataExportCard } from './DataExportCard';

describe('DataExportCard', () => {
  beforeEach(() => {
    mockPost.mockReset();
  });

  it('requests the export and shows the confirmation', async () => {
    mockPost.mockResolvedValue({ ok: true, message: 'Your export is being prepared.' });
    render(<DataExportCard />);
    fireEvent.click(screen.getByRole('button', { name: /email me my data/i }));
    expect(await screen.findByText('Your export is being prepared.')).toBeDefined();
    expect(mockPost).toHaveBeenCalledWith('/storefront/profile/data-export');
  });

  it('shows the cooldown error from the API', async () => {
    mockPost.mockRejectedValue(new Error('An export was requested less than an hour ago.'));
    render(<DataExportCard />);
    fireEvent.click(screen.getByRole('button', { name: /email me my data/i }));
    expect(await screen.findByText('An export was requested less than an hour ago.')).toBeDefined();
  });
});
