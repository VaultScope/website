import { useId, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, domAnimation, LazyMotion, m } from 'framer-motion';
import { useLanguage } from '../../i18n';
import { To } from './index';
import { useSmoothHeight } from './smooth';

function Legal() {
  const isDe = useLanguage().locale === 'de';
  return (
    <p className="s-note flex flex-wrap gap-x-5 gap-y-1 mt-8">
      <To className="hover:underline underline-offset-4" href="/legal/privacy">{isDe ? 'Datenschutz' : 'Privacy'}</To>
      <To className="hover:underline underline-offset-4" href="/legal/terms">{isDe ? 'AGB' : 'Terms'}</To>
      <To className="hover:underline underline-offset-4" href="/legal/imprint">{isDe ? 'Impressum' : 'Imprint'}</To>
    </p>
  );
}

function Slab({ d, light: [x1, y1, x2, y2], from, to }: { d: string; light: [number, number, number, number]; from: string; to: string }) {
  const id = useId();
  return (
    <svg className="s-slabs" viewBox="160 160 1067 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <linearGradient id={id} gradientUnits="userSpaceOnUse" {...{ x1, y1, x2, y2 }}>
        <stop offset="0" stopColor={from} />
        <stop offset="1" stopColor={to} />
      </linearGradient>
      <path d={d} fill={`url(#${id})`} />
    </svg>
  );
}

/** Content that makes room for the next: the old fades out, then the new fades in and rises by a few pixels. */
function Swap({ step, rise = 8, className, children }: { step?: string; rise?: number; className?: string; children: ReactNode }) {
  return (
    // Its own copy of the features, in the same file: a lost connection must not keep the message about it invisible.
    <LazyMotion features={domAnimation}>
      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={step}
          className={className}
          initial={{ opacity: 0, y: rise }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
        >
          {children}
        </m.div>
      </AnimatePresence>
    </LazyMotion>
  );
}

interface ArrivalProps {
  step?: string;
  shown: RefObject<string | undefined>;
  held: RefObject<boolean>;
  panel: RefObject<HTMLElement | null>;
  heading: RefObject<HTMLElement | null>;
}

/** The new content is there but still invisible: the moment to go to its beginning. */
function Arrival({ step, shown, held, panel, heading }: ArrivalProps) {
  useLayoutEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    // The button at the end of a long form was pressed, and what follows it is short.
    if (panel.current!.getBoundingClientRect().top < 68) window.scrollTo({ top: 0, behavior: 'instant' });
    // That button is gone: then the heading takes the focus.
    if (held.current && document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
  }, [step, shown, held, panel, heading]);
  return null;
}

/** "E-Mail-Adresse" stays in one piece. */
const whole = (text: ReactNode) => (typeof text === 'string' ? text.replace(/E-Mail(-\p{L}+)?/gu, (word) => word.replaceAll('-', '\u2011')) : text);

interface AuthPanelProps {
  title: string;
  text?: ReactNode;
  wide?: boolean;
  /** A `PixelMark` above the heading. */
  mark?: ReactNode;
  /** Name of what the panel shows. When it changes, the content is swapped smoothly and read out. */
  step?: string;
  children?: ReactNode;
}

/** One panel with heading and form, in front of the two slabs of the VaultScope V. */
export function AuthPanel({ title, text, wide, mark, step, children }: AuthPanelProps) {
  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);
  /** Whether the focus is, or was until its element vanished or was disabled, in the panel. */
  const held = useRef(false);
  useSmoothHeight(panel, content);

  return (
    <section className="s-login">
      {/* The outline of the logo, larger than the page, in the logo's own coordinates. One picture per slab. */}
      <Slab d="M-166-308H241L896 722 805 868H590Z" light={[250, 480, 594, 260]} from="var(--slab-1)" to="var(--slab-3)" />
      <Slab d="M1209-308H1554L935 661 761 387Z" light={[860, 240, 1150, 425]} from="var(--slab-2)" to="var(--slab-1)" />
      <div
        ref={panel}
        className={`s-login-panel ${wide ? 'wide' : ''}`}
        onFocus={() => { held.current = true; }}
        onBlur={(e) => { held.current = (e.target as Element).matches(':disabled'); }}
      >
        <div ref={content}>
          <Swap step={mark ? 'mark' : 'none'} rise={0}>{mark || null}</Swap>
          <div role={step && 'status'}>
            <Swap step={step}>
              <h1 ref={heading} tabIndex={-1} className="s-h1">{whole(title)}</h1>
              {text && <p className="s-dim mt-2">{whole(text)}</p>}
            </Swap>
          </div>
          <Swap step={step} className="mt-6 empty:hidden">
            {children}
            <Arrival {...{ step, shown, held, panel, heading }} />
          </Swap>
          <Legal />
        </div>
      </div>
    </section>
  );
}

/** Tells what went wrong, above the button that failed. */
export function FormError({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-[24px] bg-[var(--err-bg)] px-5 py-3 text-[15px] text-[var(--err)]">{whole(children)}</p>;
}
