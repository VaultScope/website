import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { forget, useData } from './live';
import { useServiceEvents } from './power';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock('./api', () => ({ api, API_BASE: '/api' }));

class Source {
  static all: Source[] = [];
  onopen?: () => void;
  onmessage?: (e: { data: string }) => void;
  onerror?: () => void;
  close = vi.fn();
  url: string;
  constructor(url: string) {
    this.url = url;
    Source.all.push(this);
  }
}
const asked = (path: string) => api.get.mock.calls.filter(([p]) => p === path).length;

function Page() {
  useServiceEvents(true);
  const { data } = useData<string>('/storefront/services');
  useData('/storefront/ocd/instances/a/stats');
  useData('/storefront/services/b');
  return <p>{data}</p>;
}

beforeEach(() => {
  forget();
  Source.all = [];
  vi.stubGlobal('EventSource', Source);
  api.get.mockReset().mockResolvedValue('list');
  api.post.mockReset().mockResolvedValue({ ticket: 'abc' });
});
afterEach(() => vi.unstubAllGlobals());

it('loads what changed, and only that', async () => {
  render(<Page />);
  await screen.findByText('list');
  await waitFor(() => expect(Source.all[0]?.url).toBe('/api/storefront/services/events?ticket=abc'));
  const [source] = Source.all;

  act(() => source.onmessage?.({ data: '{"service":"a","state":"stopping"}' }));
  await waitFor(() => expect(asked('/storefront/ocd/instances/a/stats')).toBe(2));
  expect(asked('/storefront/services')).toBe(1);

  // Several changes in a moment are one request.
  api.get.mockResolvedValue('newer');
  act(() => ['a', 'a', 'a'].forEach((service) => source.onmessage?.({ data: JSON.stringify({ service }) })));
  await screen.findByText('newer');
  expect(asked('/storefront/services')).toBe(2);
  expect(asked('/storefront/services/b')).toBe(1);
});
