import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { Service } from '../../lib/services';
import { Hardware } from './Hardware';

it('shows what was chosen instead of what the plan comes with', () => {
  const service = { id: 's1', product_name: 'AX102', product_specs: { cpu: 'AMD Ryzen 9 7950X3D', uplink: '1 Gbit/s' }, config: { order_form: { answers: [{ label: 'Uplink', shown: '10 Gbit/s' }] } } } as never as Service;
  render(<Hardware service={service} />);
  expect(screen.getAllByText('Uplink')).toHaveLength(1);
  expect(screen.getByText('10 Gbit/s')).toBeDefined();
});

it('leaves out what nobody chose, and shows the ordered uplink instead of the usual one', () => {
  const items = [
    { group_id: null, group_name: 'Base Server', label: 'Rapid Deploy Server' },
    { group_id: 659, group_name: 'Bandwidth', label: '2 Gbps Unmetered' },
    { group_id: 653, group_name: 'Graphics card', label: 'No GPU' },
    { group_id: 642, group_name: 'DDoS protection', label: 'DDoS Protection (NO PROXIES)' },
  ];
  const service = { id: 's1', product_name: 'EPYC', product_specs: { cpu: 'AMD Epyc 4545P', uplink: '1 Gbps Unmetered' }, config: { quote_line_items: items } } as never as Service;
  render(<Hardware service={service} />);
  expect(screen.getByText('2 Gbit/s, no traffic limit')).toBeDefined();
  for (const gone of [/Rapid Deploy/, /No GPU|^None$/, /DDoS/, /^1 Gb/]) expect(screen.queryByText(gone)).toBeNull();
});
