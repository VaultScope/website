import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';
import { useLanguage } from '../i18n';
import type { Copy, Showcase, ShowcaseView } from '../data/dashboardShowcases';

/** Below this width the phone capture is shown, from it the desktop capture (keep in step with `lg:`). */
const DESKTOP_QUERY = '(min-width: 1024px)';

/**
 * "This is what you get" section for a product page, built from real dashboard screenshots.
 * Phones and tablets get the phone capture at its natural size (440px wide); desktops get the
 * desktop capture across the page, up to its natural 1925px, and can open it at full size.
 * Several views become tabs.
 */
export function DashboardShowcase({ showcase }: { showcase: Showcase }) {
  const { locale } = useLanguage();
  const t = (c: Copy) => (locale === 'de' ? c.de : c.en);
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const views = showcase.views;
  const view = views[activeIndex] ?? views[0];
  const tabbed = views.length > 1;

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    let to: number;
    if (e.key === 'ArrowRight') to = (activeIndex + 1) % views.length;
    else if (e.key === 'ArrowLeft') to = (activeIndex - 1 + views.length) % views.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = views.length - 1;
    else return;
    e.preventDefault();
    setActiveIndex(to);
    tabRefs.current[to]?.focus();
  };

  return (
    <section className="py-20 lg:py-28 border-b border-[var(--line)] bg-[var(--bg)] overflow-hidden">
      <div className="vs-container">
        <div className="max-w-3xl space-y-3">
          <span className="vs-eyebrow">{t(showcase.eyebrow)}</span>
          <h2 className="text-display-m text-[var(--fg)]">{t(showcase.title)}</h2>
          <p className="text-body-l text-[var(--fg-secondary)] max-w-[60ch]">{t(showcase.intro)}</p>
        </div>

        {tabbed && (
          <div
            role="tablist"
            aria-label={t(showcase.title)}
            className="flex flex-wrap gap-1 w-fit max-w-full p-1 mt-10 rounded-[var(--radius-md)] ring-1 ring-[var(--line)] bg-[var(--bg-subtle)]"
          >
            {views.map((v, i) => {
              const selected = i === activeIndex;
              return (
                <button
                  key={v.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  id={`${baseId}-tab-${v.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveIndex(i)}
                  onKeyDown={onTabKey}
                  className={`px-3.5 py-1.5 rounded-[var(--radius-sm)] text-[13px] font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--bg)] text-[var(--fg)] shadow-sm ring-1 ring-[var(--line)]'
                      : 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                  }`}
                >
                  {v.tab ? t(v.tab) : v.id}
                </button>
              );
            })}
          </div>
        )}

        {(view.title || view.body) && (
          <div className="max-w-2xl mt-8 space-y-1.5">
            {view.title && <h3 className="text-lg font-semibold tracking-tight text-[var(--fg)]">{t(view.title)}</h3>}
            {view.body && <p className="text-[15px] leading-relaxed text-[var(--fg-secondary)]">{t(view.body)}</p>}
          </div>
        )}
      </div>

      <div
        id={`${baseId}-panel`}
        role={tabbed ? 'tabpanel' : undefined}
        aria-labelledby={tabbed ? `${baseId}-tab-${view.id}` : undefined}
        className="mt-10 px-4 sm:px-6 lg:px-8"
      >
        <ShowcaseShot key={view.id} view={view} t={t} />
      </div>
    </section>
  );
}

function ShowcaseShot({ view, t }: { view: ShowcaseView; t: (c: Copy) => string }) {
  const { desktop, phone } = view.shot;
  const [zoomed, setZoomed] = useState(false);
  const alt = t(view.alt);

  return (
    <>
      <figure className="relative m-0 mx-auto max-w-[440px] lg:max-w-[1925px]">
        <picture>
          <source
            media={DESKTOP_QUERY}
            srcSet={desktop.srcSet}
            sizes={`min(${desktop.width}px, calc(100vw - 4rem))`}
            width={desktop.width}
            height={desktop.height}
          />
          <img
            src={phone.src}
            srcSet={phone.srcSet}
            sizes={`min(${phone.width}px, calc(100vw - 2rem))`}
            width={phone.width}
            height={phone.height}
            alt={alt}
            loading="lazy"
            decoding="async"
            className="block w-full h-auto rounded-[1.25rem] lg:rounded-xl bg-[#050507] ring-1 ring-white/10 shadow-[0_30px_80px_-35px_rgba(20,8,60,0.6)] [mask-image:linear-gradient(to_bottom,#000_88%,transparent)] lg:[mask-image:none]"
          />
        </picture>

        {view.callout && (
          <figure className="hidden lg:block absolute right-6 -bottom-14 m-0 w-[min(30vw,480px)] rounded-xl bg-[#0b0b0f] ring-1 ring-white/15 shadow-2xl overflow-hidden">
            <img
              src={view.callout.src}
              width={view.callout.width}
              height={view.callout.height}
              alt={t(view.callout.alt)}
              loading="lazy"
              decoding="async"
              className="block w-full h-auto"
            />
            <figcaption className="px-4 py-2.5 border-t border-white/10 text-xs text-[#C9C9D1]">
              {t(view.callout.caption)}
            </figcaption>
          </figure>
        )}
      </figure>
      <div className={`hidden lg:flex mx-auto max-w-[1925px] ${view.callout ? 'mt-16' : 'mt-3'}`}>
        <button
          type="button"
          onClick={() => setZoomed(true)}
          className="inline-flex items-center gap-1.5 h-8 px-1 text-[13px] font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors cursor-zoom-in"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          {t({ en: 'View full size', de: 'In voller Größe ansehen' })}
        </button>
      </div>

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
    <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[100] bg-black/90 overflow-auto overscroll-contain">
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
