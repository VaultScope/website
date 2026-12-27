import '@testing-library/jest-dom';
import { vi } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Framer Motion without the motion: elements render at once, with their normal attributes.
vi.mock('framer-motion', async () => {
  const React = await import('react');
  const ANIMATION = new Set(['initial', 'animate', 'exit', 'transition', 'variants', 'layout', 'layoutId', 'layoutDependency', 'whileHover', 'whileTap', 'whileFocus', 'whileInView', 'viewport']);
  // One component per tag, so that elements keep their identity between renders.
  const tags = new Map<string, unknown>();
  const motion = new Proxy({} as Record<string, unknown>, {
    get(_target, tag: string) {
      if (!tags.has(tag)) {
        tags.set(tag, React.forwardRef(({ children, style, ...props }: any, ref: any) => {
          const attributes = Object.fromEntries(Object.entries(props).filter(([name]) => !ANIMATION.has(name)));
          const plain = style && Object.fromEntries(Object.entries(style).filter(([, value]) => typeof value !== 'object' && typeof value !== 'function'));
          return React.createElement(tag, { ...attributes, style: plain, ref }, children);
        }));
      }
      return tags.get(tag);
    },
  });
  const pass = ({ children }: any) => children;

  return {
    motion,
    m: motion,
    domMax: {},
    domAnimation: {},
    LazyMotion: pass,
    MotionConfig: pass,
    LayoutGroup: pass,
    AnimatePresence: pass,
    useReducedMotion: () => true,
    useScroll: () => ({ scrollYProgress: { get: () => 0 } }),
    useTransform: () => 0,
    useInView: () => true,
    useMotionValue: (v: number) => ({ get: () => v, set: () => {} }),
    useSpring: (v: any) => v,
    useAnimation: () => ({ start: () => Promise.resolve(), stop: () => {} }),
  };
});

vi.mock('react-helmet-async', () => ({
  Helmet: ({ children }: any) => children,
  HelmetProvider: ({ children }: any) => children,
}));
