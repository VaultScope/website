import { describe, it, expect } from 'vitest';
import { formatDate, formatMonthly, serviceTone } from './serviceDisplay';

describe('serviceDisplay', () => {
  it('maps statuses to tones', () => {
    expect(serviceTone('running')).toBe('ok');
    expect(serviceTone('provisioning')).toBe('busy');
    expect(serviceTone('suspended')).toBe('warn');
    expect(serviceTone('terminated')).toBe('off');
  });

  it('formats prices and dates', () => {
    expect(formatMonthly('12')).toBe('€12.00 / mo');
    expect(formatMonthly('120', 'yearly')).toBe('€120.00 / yr');
    expect(formatMonthly('0')).toBe('—');
    expect(formatDate(null)).toBe('—');
  });
});
