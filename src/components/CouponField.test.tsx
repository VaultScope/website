import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useState } from 'react';

const mockPost = vi.fn();
vi.mock('../lib/api', () => ({ api: { post: (...a: unknown[]) => mockPost(...a) } }));

import { CouponField } from './CouponField';
import { couponDurationText, type CouponPreview } from '../lib/coupons';

function Harness() {
  const [applied, setApplied] = useState<CouponPreview | null>(null);
  return <CouponField productId="p1" billingCycle="monthly" applied={applied} onChange={setApplied} />;
}

describe('CouponField', () => {
  beforeEach(() => {
    mockPost.mockReset();
  });

  it('checks the code with the API and shows the discount', async () => {
    mockPost.mockResolvedValue({
      code: 'SPRING', discount_type: 'percentage', discount_value: '20', subtotal_net: '10.00',
      discount_net: '2.00', total_net: '8.00', tax_amount: '0.00', total_gross: '8.00', duration: 'repeating', duration_cycles: 3,
    });
    render(<Harness />);
    fireEvent.change(screen.getByLabelText(/discount code/i), { target: { value: ' spring ' } });
    fireEvent.click(screen.getByRole('button', { name: /apply/i }));
    expect(await screen.findByText(/SPRING applied/)).toBeDefined();
    expect(screen.getByText(/−€2.00 on the first 3 payments/)).toBeDefined();
    expect(mockPost).toHaveBeenCalledWith('/storefront/orders/coupon-preview', {
      product_id: 'p1', promo_code: 'spring', billing_cycle: 'monthly',
    });
    fireEvent.click(screen.getByRole('button', { name: /remove code/i }));
    expect(screen.getByLabelText(/discount code/i)).toBeDefined();
  });

  it('shows why a code is refused', async () => {
    mockPost.mockRejectedValue(new Error("This code can't be used for this product."));
    render(<Harness />);
    fireEvent.change(screen.getByLabelText(/discount code/i), { target: { value: 'GAMES' } });
    fireEvent.click(screen.getByRole('button', { name: /apply/i }));
    expect(await screen.findByText("This code can't be used for this product.")).toBeDefined();
  });

  it('describes durations in plain words', () => {
    expect(couponDurationText({ duration: 'once' })).toBe('on the first payment');
    expect(couponDurationText({ duration: 'forever' })).toMatch(/every payment/);
  });
});
