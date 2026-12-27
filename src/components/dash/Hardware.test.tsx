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
