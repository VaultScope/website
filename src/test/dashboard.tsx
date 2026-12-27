import type { ReactElement } from 'react';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, vi } from 'vitest';
import { ToastProvider } from '../components/Toast';
import { speak } from '../i18n/pair';
import { api } from '../lib/api';
import { forget } from '../lib/live';

/** For tests of the dashboard's pages. What the pages know about the account is gone after each test. */

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  window.scrollTo = () => {};
});
afterEach(() => {
  cleanup();
  forget();
  speak('en');
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** An error as `api` throws it. */
export const failure = (status: number, message = `API error ${status}`) => Object.assign(new Error(message), { status });

/** What the API answers to GET, by path. Functions are asked each time, errors are thrown, and the rest isn't found. */
export function answers(all: Record<string, unknown>) {
  return vi.spyOn(api, 'get').mockImplementation(async (path: string) => {
    const known = all[path];
    const answer = typeof known === 'function' ? await known() : (known ?? failure(404));
    if (answer instanceof Error) throw answer;
    return answer;
  });
}

/** Shows a page at an address. `where()` tells where it led to. */
export function show(page: ReactElement, at: string, route = at.split('?')[0]) {
  let now = '';
  const Probe = () => {
    const { pathname, search } = useLocation();
    now = pathname + search;
    return null;
  };
  const view = render(
    <MemoryRouter initialEntries={[at]}>
      <ToastProvider>
        <Probe />
        <Routes>
          <Route path={route} element={page} />
          <Route path="*" element={null} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
  return { ...view, where: () => now };
}
