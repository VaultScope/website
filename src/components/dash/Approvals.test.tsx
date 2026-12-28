import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { api } from '../../lib/api';
import { answers, show } from '../../test/dashboard';
import { Approvals, APPROVALS, type Approval } from './Approvals';

const asked = (more: Partial<Approval> = {}): Approval => ({ id: 'a', key_name: 'Claude Code', action: 'cancel', service_id: 's1', service_name: 'web-prod', subject: '', created_at: '2026-12-28T10:00:00Z', expires_at: '2026-12-28T10:15:00Z', ...more });

it('says who wants what, and lets it through once', async () => {
  answers({ [APPROVALS]: [asked(), asked({ id: 'b', action: 'order', service_id: null, service_name: null, subject: 'Forgejo, OCD Starter' })] });
  const post = vi.spyOn(api, 'post').mockResolvedValue({ ok: true });
  show(<Approvals />, '/dashboard');
  expect(await screen.findByRole('heading', { name: 'Claude Code wants to cancel web-prod' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Claude Code wants to order Forgejo, OCD Starter' })).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole('button', { name: 'Allow once' })[0]);
  await waitFor(() => expect(screen.queryByText('Claude Code wants to cancel web-prod')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Refuse' }));
  await waitFor(() => expect(screen.queryByRole('heading')).toBeNull());
  expect(post.mock.calls.map((call) => call[0])).toEqual([`${APPROVALS}/a/allow`, `${APPROVALS}/b/refuse`]);
});

it('says so when a link comes too late', async () => {
  answers({ [APPROVALS]: [] });
  show(<Approvals />, '/dashboard/api?approval=old');
  expect(await screen.findByText('This request is no longer waiting')).toBeInTheDocument();
});
