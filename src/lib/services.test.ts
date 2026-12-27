import { describe, expect, it } from 'vitest';
import { serviceState } from './services';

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
