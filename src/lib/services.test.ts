import { describe, expect, it } from 'vitest';
import { serviceState, type Service } from './services';

describe('serviceState', () => {
  it('maps statuses to tones', () => {
    expect(serviceState({ status: 'running' }).tone).toBe('ok');
    expect(serviceState({ status: 'provisioning' }).tone).toBe('busy');
    expect(serviceState({ status: 'suspended' }).tone).toBe('warn');
    expect(serviceState({ status: 'terminated' }).tone).toBe('off');
  });

  it('says how far an order is while it is being set up', () => {
    expect(serviceState({ status: 'pending', order_state: 'hardware_setup' }).text).toBe('Installing the system');
    expect(serviceState({ status: 'running', order_state: 'active' }).text).toBe('Running');
  });
});

it('says whether an order waits for an answer or for the payment of that answer', () => {
  const s = { status: 'pending', order_state: 'action_required', config: { order_form: { open: [{ key: 'ips' }] } } } as never as Service;
  expect(serviceState(s).text).toBe('Needs your answer');
  s.config!.order_form.invoice_id = 'i1';
  expect(serviceState(s).text).toBe('Waiting for payment');
  expect(serviceState({ ...s, status: 'terminated' }).text).not.toBe('Waiting for payment');
});
