import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';
import { useLanguage } from '../i18n';
import type { Copy, Showcase, ShowcaseView } from '../data/dashboardShowcases';
import { Section, Seg, Settle, Swap } from './site';

/** Below this width the phone capture is shown, from it the desktop capture (keep in step with `lg:`). */
const DESKTOP_QUERY = '(min-width: 1024px)';

/**
 * What a product looks like in the dashboard, from real screenshots, with the text beside them.
 * Phones and tablets get the phone capture, desktops the desktop capture, which opens at full size.
 * Several views become tabs.
 */
export function DashboardShowcase({ showcase }: { showcase: Showcase }) {
  const { locale } = useLanguage();
  const t = (c: Copy) => (locale === 'de' ? c.de : c.en);
  const [active, setActive] = useState(showcase.views[0].id);
  const id = useId();
  const { views } = showcase;
  const view = views.find((v) => v.id === active) ?? views[0];
  const tabbed = views.length > 1;

  return (
    <Section
      title={t(showcase.title)}
      text={t(showcase.intro)}
      aside={tabbed && <Seg label={t(showcase.title)} value={view.id} onChange={setActive} panel={id} items={views.map((v) => [v.id, v.tab ? t(v.tab) : v.id] as const)} />}
    >
      <div id={id} role={tabbed ? 'tabpanel' : undefined} aria-labelledby={tabbed ? `${id}-tab-${view.id}` : undefined}>
        <Swap id={view.id} className="s-show">
          <ShowcaseShot view={view} t={t} />
        </Swap>
      </div>
    </Section>
  );
}

function ShowcaseShot({ view, t }: { view: ShowcaseView; t: (c: Copy) => string }) {
  const { desktop, phone } = view.shot;
  const [zoomed, setZoomed] = useState(false);
  const alt = t(view.alt);

  return (
    <>
      <div>
        {view.title && <h3 className="s-h3">{t(view.title)}</h3>}
        {view.body && <p className="s-dim mt-1">{t(view.body)}</p>}
        <button type="button" onClick={() => setZoomed(true)} className="vs-btn-secondary s-btn small gap-2 mt-4 !hidden lg:!inline-flex">
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
          {t({ en: 'View full size', de: 'In voller Größe ansehen' })}
        </button>
        {view.callout && (
          <figure className="hidden lg:block s-shot mt-6">
            <img src={view.callout.src} width={view.callout.width} height={view.callout.height} alt={t(view.callout.alt)} loading="lazy" decoding="async" />
            <figcaption className="s-note px-5 py-3">{t(view.callout.caption)}</figcaption>
          </figure>
        )}
      </div>
      <Settle className="s-shot mx-auto w-full max-w-[440px] lg:max-w-none">
        <picture>
          <source media={DESKTOP_QUERY} srcSet={desktop.srcSet} sizes="860px" width={desktop.width} height={desktop.height} />
          <img
            src={phone.src}
            srcSet={phone.srcSet}
            sizes={`min(${phone.width}px, calc(100vw - 2rem))`}
            width={phone.width}
            height={phone.height}
            alt={alt}
            loading="lazy"
            decoding="async"
          />
        </picture>
      </Settle>

      {zoomed && (
        <FullSizeViewer
          src={desktop.src}
          width={desktop.width}
          height={desktop.height}
          alt={alt}
          closeLabel={t({ en: 'Close', de: 'Schließen' })}
          onClose={() => setZoomed(false)}
        />
      )}
    </>
  );
}

/** The desktop capture at 1:1, scrollable when it is wider than the window. */
function FullSizeViewer({
  src,
  width,
  height,
  alt,
  closeLabel,
  onClose,
}: {
  src: string;
  width: number;
  height: number;
  alt: string;
  closeLabel: string;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
      // The close button is the only control, so Tab stays on it.
      if (e.key === 'Tab') {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, []);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={alt} data-lenis-prevent className="fixed inset-0 z-[100] bg-black/90 overflow-auto overscroll-contain">
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label={closeLabel}
        className="fixed top-4 right-4 z-10 inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20 transition-colors cursor-pointer"
      >
        <X className="w-5 h-5" aria-hidden="true" />
      </button>
      {/* Clicking anywhere outside the close button closes the viewer too. */}
      <div className="min-h-full w-max min-w-full flex items-center justify-center p-6 sm:p-12 cursor-zoom-out" onClick={onClose}>
        <img
          src={src}
          width={width}
          height={height}
          alt=""
          className="block max-w-none rounded-lg ring-1 ring-white/10"
          style={{ width, height: 'auto' }}
        />
      </div>
    </div>,
    document.body,
  );
}
