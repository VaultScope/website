import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const get = vi.fn();
const post = vi.fn();
const del = vi.fn();
vi.mock('../lib/api', () => ({ api: { get: (...a: any[]) => get(...a), post: (...a: any[]) => post(...a), delete: (...a: any[]) => del(...a) } }));
vi.mock('./Toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));

import { forget } from '../lib/live';
import { DomainAddonBillingRow } from './DomainAddonBillingRow';

describe('DomainAddonBillingRow', () => {
  beforeEach(() => {
    forget();
    get.mockReset();
    post.mockReset();
    del.mockReset();
  });

  it('renders nothing without an add-on', async () => {
    get.mockResolvedValue({ addon: { active: false, subscription: null, partner_grant: null } });
    const { container } = render(<DomainAddonBillingRow />);
    await waitFor(() => expect(get).toHaveBeenCalledWith('/storefront/ocd/domains'));
    expect(container.textContent).toBe('');
  });

  it('cancels a paid add-on on its own', async () => {
    get.mockResolvedValue({
      addon: { active: true, price_eur: '1.99', subscription: { status: 'active', price_eur: '1.99', cancel_at_period_end: false, next_due: '2027-01-15T00:00:00Z' } },
    });
    del.mockResolvedValue({ ok: true });
    render(<DomainAddonBillingRow />);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel Add-On' }));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/storefront/ocd/domains/addon'));
    expect(screen.getByTestId('domain-addon-billing-row').textContent).toContain('€1.99 a month');
  });

  it('offers to keep an add-on that is set to end', async () => {
    get.mockResolvedValue({
      addon: { active: true, subscription: { status: 'active', price_eur: '1.99', cancel_at_period_end: true, next_due: '2027-01-15T00:00:00Z' } },
    });
    post.mockResolvedValue({ ok: true });
    render(<DomainAddonBillingRow />);
    fireEvent.click(await screen.findByRole('button', { name: 'Keep Add-On' }));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/storefront/ocd/domains/addon', {}));
  });

  it('lists a partner grant without a cancel button', async () => {
    get.mockResolvedValue({
      addon: { active: true, price_eur: '1.99', subscription: null, partner_grant: { active: true, expires_at: '2027-01-11T00:00:00Z' } },
    });
    render(<DomainAddonBillingRow />);
    expect(await screen.findByText(/ends automatically, no need to cancel/)).toBeDefined();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
