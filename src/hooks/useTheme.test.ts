import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useTheme } from './useTheme';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('follows the device when nothing is chosen, and every place knows of a choice', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
  localStorage.setItem('vs-theme', 'dark');
  const one = renderHook(() => useTheme());
  const other = renderHook(() => useTheme());
  expect(one.result.current).toMatchObject({ isDark: true, mode: 'dark' });
  act(() => one.result.current.setTheme('system'));
  expect(localStorage.getItem('vs-theme')).toBeNull();
  expect(one.result.current).toMatchObject({ isDark: false, mode: 'system' });
  expect(other.result.current).toMatchObject({ isDark: false, mode: 'system' });
  act(() => other.result.current.toggleTheme());
  expect(one.result.current).toMatchObject({ isDark: true, mode: 'dark' });
});
