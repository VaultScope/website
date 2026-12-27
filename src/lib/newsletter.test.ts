import { afterEach, describe, expect, it, vi } from 'vitest';
import { NewsletterError, subscribe } from './newsletter';

const answer = (status: number, body: unknown) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe('subscribe', () => {
  afterEach(() => vi.restoreAllMocks());

  it('says whether the list asks for a confirmation by email', async () => {
    const fetched = answer(200, { data: { has_optin: false } });
    expect(await subscribe(' Max ', ' max@acme.de ')).toEqual({ confirm: false });
    expect(JSON.parse(fetched.mock.calls[0][1]?.body as string)).toMatchObject({ name: 'Max', email: 'max@acme.de' });
    answer(200, { data: { has_optin: true } });
    expect(await subscribe('Max', 'max@acme.de')).toEqual({ confirm: true });
  });

  it('passes on why the server refused', async () => {
    answer(400, { message: 'Invalid email' });
    await expect(subscribe('Max', 'x')).rejects.toThrow(new NewsletterError('Invalid email'));
  });
});
