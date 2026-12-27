import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { costsOf, fromForm, Settings, startValues } from './Settings';

const fields = fromForm([
  { key: 'uplink', variable: 'uplink', label: 'Uplink', type: 'select', required: true, choices: [{ id: '1g', label: '1 Gbit/s', recurring: '0', once: '0' }, { id: '10g', label: '10 Gbit/s', recurring: '6.00', once: '3.00' }] },
  { variable: 'ips', label: 'More IPv4', type: 'number', default: '0', recurring: '1.50' },
  { variable: 'backup', label: 'Backups', type: 'checkbox', recurring: '2.00' },
  { variable: 'extra', label: 'Extra', type: 'select', choices: [{ id: 'a', label: 'A disk', recurring: '4' }] },
  { variable: 'os', label: 'System', type: 'select', options: 'debian, ubuntu' },
]);

describe('order forms', () => {
  it('chooses nothing that costs money on its own', () => {
    const start = startValues(fields);
    expect(start).toEqual({ uplink: '', ips: '0', backup: 'false', extra: '', os: 'debian' });
    expect(costsOf(fields, start)).toEqual([]);
  });

  it('adds up what the answers cost', () => {
    expect(costsOf(fields, { uplink: '10g', ips: '2', backup: 'true', extra: '' })).toEqual([
      { name: 'Uplink: 10 Gbit/s', recurring: 6, once: 3 },
      { name: 'More IPv4: 2', recurring: 3, once: 0 },
      { name: 'Backups', recurring: 2, once: 0 },
    ]);
  });

  it('shows every price where it is chosen, and lets an optional choice be taken back', () => {
    const change = vi.fn();
    render(<Settings fields={fields} values={{ ...startValues(fields), extra: 'a' }} onChange={change} />);
    expect(screen.getByRole('option', { name: '10 Gbit/s (+€6.00, €3.00 one-time)' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '1 Gbit/s' })).toBeInTheDocument();
    expect(screen.getByLabelText(/More IPv4.*\+€1.50 each/)).toBeInTheDocument();
    expect(screen.getByText('Backups (+€2.00)')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Extra/), { target: { value: '' } });
    expect(change).toHaveBeenCalledWith('extra', '');
  });
});

it('reads the questions of an order as the API sends them, with `key` instead of `variable`', () => {
  // The answer of GET /storefront/orders/form/{product}, word for word.
  const asked = fromForm([
    { key: 'uplink', label: 'Uplink', type: 'select', required: true, advanced: false, choices: [{ id: '1_gbit_s', label: '1 Gbit/s', recurring: '0', once: '0' }, { id: '10_gbit_s', label: '10 Gbit/s', recurring: '46.80', once: '0' }], after: false },
    { key: 'extra_ip_addresses', label: 'Extra IP addresses', type: 'number', required: false, advanced: false, min: 0, max: 4, recurring: '2', once: '5', after: true },
  ]);
  expect(asked.map((f) => f.key)).toEqual(['uplink', 'extra_ip_addresses']);
  expect(asked[0].options).toEqual(['1_gbit_s', '10_gbit_s']);
  expect(costsOf(asked, { uplink: '10_gbit_s', extra_ip_addresses: '2' })).toMatchObject([{ recurring: 46.8 }, { recurring: 4, once: 10 }]);
});
