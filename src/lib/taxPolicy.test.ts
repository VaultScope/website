import { describe, expect, it } from 'vitest';
import { DEFAULT_TAX_POLICY, grossOf, parseTaxPolicy } from './taxPolicy';

describe('parseTaxPolicy', () => {
  it('defaults to no VAT when config is missing', () => {
    expect(parseTaxPolicy(null)).toEqual(DEFAULT_TAX_POLICY);
    expect(parseTaxPolicy({})).toEqual({ exempt: true, ratePercent: 0 });
  });

  it('honours small-business mode even if a rate is set', () => {
    expect(parseTaxPolicy({ tax_mode: 'small_business', tax_rate_percent: 19, small_business_exempt: true })).toEqual({
      exempt: true,
      ratePercent: 0,
    });
  });

  it('uses the configured standard rate', () => {
    expect(parseTaxPolicy({ tax_mode: 'exclusive', tax_rate_percent: 19, small_business_exempt: false })).toEqual({
      exempt: false,
      ratePercent: 19,
    });
  });

  it('rejects nonsense rates', () => {
    expect(parseTaxPolicy({ tax_rate_percent: -5 }).ratePercent).toBe(0);
    expect(parseTaxPolicy({ tax_rate_percent: 'abc' }).exempt).toBe(true);
  });
});

describe('grossOf', () => {
  it('adds nothing when exempt', () => {
    expect(grossOf(9.99, DEFAULT_TAX_POLICY)).toBe(9.99);
  });
  it('rounds VAT to cents like invoices', () => {
    expect(grossOf(9.99, { exempt: false, ratePercent: 19 })).toBe(11.89);
  });
});
