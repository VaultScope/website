import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { BACKDROPS, type Backdrop } from '../assets/backgrounds';
import type { LandingFaqItem } from '../data/landingFaq';

/* Sections of the landing page below the hero. Copy comes in as props (Home owns the catalog
   data and the language); these components only lay it out. */

type LocalePath = (path: string) => string;

// ─── Product cards ──────────────────────────────────────────────────────────

export interface ProductCardItem {
  id: string;
  /** Product name, shown on the photo (e.g. "VaultScope OCD"). */
  label: string;
  /** What you do with it, the card's heading and link text (e.g. "Deploy Docker apps"). */
  title: string;
  description: string;
  /** One line with the key facts. */
  keyLine: ReactNode;
  image: Backdrop;
  href: string;
  cta: string;
  status: { label: string; ok: boolean } | null;
  /** Live "from" price, or null when the catalog has none (or failed). */
  price: { text: string; note: string } | null;
  priceLoading: boolean;
  /** Large cards take half a row on desktop, small ones a third. */
  size: 'large' | 'small';
}

export interface ProductExtraItem {
  id: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  status?: string;
}

export function ProductCards({
  items,
  extras,
  localePath,
}: {
  items: ProductCardItem[];
  extras: ProductExtraItem[];
  localePath: LocalePath;
}) {
  return (
    <div className="space-y-5">
      <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 lg:gap-5">
        {items.map((item, idx) => {
          const large = item.size === 'large';
          // An odd card left over at the end spans the full row on tablets.
          const lastOdd = idx === items.length - 1 && items.length % 2 === 1;
          return (
            <li
              key={item.id}
              className={`${large ? 'lg:col-span-3' : 'lg:col-span-2'} ${lastOdd ? 'md:col-span-2 lg:col-span-2' : ''}`}
            >
              <article className="group relative h-full flex flex-row md:flex-col rounded-xl overflow-hidden bg-[var(--bg)] ring-1 ring-[var(--line)] hover:ring-[var(--line-strong)] focus-within:ring-2 focus-within:ring-[var(--link)] transition-shadow duration-150">
                {/* Phones: a small photo on the left. From tablets up: a photo across the top. */}
                <div
                  className={`relative overflow-hidden bg-[#0b0718] w-24 sm:w-36 shrink-0 md:w-auto ${
                    large ? 'md:aspect-[16/7]' : lastOdd ? 'md:aspect-[16/5] lg:aspect-[16/8]' : 'md:aspect-[16/8]'
                  }`}
                >
                  <img
                    src={item.image.src}
                    srcSet={item.image.srcSet}
                    sizes={large ? '(min-width: 1024px) 45vw, (min-width: 768px) 50vw, 100vw' : '(min-width: 1024px) 30vw, (min-width: 768px) 50vw, 100vw'}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[linear-gradient(to_top,rgba(9,5,24,0.85)_0%,rgba(9,5,24,0.15)_65%)]"
                  />
                  {item.status && (
                    <span className="hidden md:inline-flex absolute top-3 left-3 items-center gap-1.5 h-6 px-2.5 rounded-full bg-black/55 backdrop-blur-sm text-[12px] font-medium text-white ring-1 ring-white/15">
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rounded-full ${item.status.ok ? 'bg-[#4ADE80]' : 'bg-white/50'}`}
                      />
                      {item.status.label}
                    </span>
                  )}
                  <span className="hidden md:block absolute bottom-3 left-4 right-4 text-[13px] font-semibold tracking-tight text-white">
                    {item.label}
                  </span>
                </div>

                <div className="flex flex-col flex-1 min-w-0 gap-1.5 md:gap-2.5 p-4 md:p-5 lg:p-6">
                  {/* On phones the name and status sit here instead of on the photo. */}
                  <p className="md:hidden flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-[var(--fg-secondary)]">
                    <span className="font-semibold text-[var(--link)]">{item.label}</span>
                    {item.status && (
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${item.status.ok ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'}`}
                        />
                        {item.status.label}
                      </span>
                    )}
                  </p>
                  <h3 className="text-h3 text-[var(--fg)]">
                    {/* Stretched link: the whole card is clickable, with one link for screen readers. */}
                    <Link
                      to={localePath(item.href)}
                      className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none group-hover:text-[var(--link)] transition-colors duration-150"
                    >
                      {item.title}
                    </Link>
                  </h3>
                  <p className="hidden sm:block text-sm text-[var(--fg-secondary)] leading-relaxed">{item.description}</p>
                  <p className="hidden sm:block text-[13px] text-[var(--fg-muted)] leading-snug">{item.keyLine}</p>

                  <div className="mt-auto pt-2 md:pt-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
                    <div className="md:min-h-[38px] flex flex-col justify-end">
                      {item.priceLoading ? (
                        <span aria-hidden="true" className="block h-5 w-28 rounded bg-[var(--bg-hover)]" />
                      ) : item.price ? (
                        <>
                          <span className="text-[15px] font-semibold text-[var(--fg)] tabular-nums whitespace-nowrap">
                            {item.price.text}
                          </span>
                          <span className="text-xs text-[var(--fg-secondary)]">{item.price.note}</span>
                        </>
                      ) : null}
                    </div>
                    <span
                      aria-hidden="true"
                      className="inline-flex items-center gap-1 text-sm font-medium text-[var(--link)] shrink-0"
                    >
                      {item.cta}
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>

      {extras.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
          {extras.map((x) => (
            <div
              key={x.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl ring-1 ring-[var(--line)] px-5 py-4"
            >
              <div className="space-y-0.5 min-w-0">
                <h3 className="text-[15px] font-semibold text-[var(--fg)]">
                  {x.title}
                  {x.status && (
                    <span className="ml-2 text-xs font-medium text-[var(--fg-secondary)]">{x.status}</span>
                  )}
                </h3>
                <p className="text-[13px] text-[var(--fg-secondary)] leading-snug">{x.description}</p>
              </div>
              <Link to={localePath(x.href)} className="vs-link text-sm font-medium shrink-0">
                {x.cta}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── How it works ───────────────────────────────────────────────────────────

export function HowItWorks({ isDe }: { isDe: boolean }) {
  const steps = isDe
    ? [
        {
          title: 'Tarif wählen',
          body: 'App, Gameserver, dedizierter Server oder Speicher: Alle Preise stehen vorab fest, abgerechnet wird monatlich.',
        },
        {
          title: 'Bezahlen, fertig',
          body: 'Sie bezahlen sicher über Stripe. Apps, Gameserver und Speicher werden automatisch eingerichtet, dedizierte Server sind in bis zu 7 Werktagen bereit.',
        },
        {
          title: 'Alles in einem Dashboard',
          body: 'Starten, stoppen, neu installieren, Logs lesen, Konsole öffnen, Rechnungen bezahlen und den Support erreichen – alles an einem Ort.',
        },
      ]
    : [
        {
          title: 'Pick a plan',
          body: 'An app, a game server, a dedicated server or storage. Every price is shown up front and billed monthly.',
        },
        {
          title: 'Pay, and it’s set up',
          body: 'Pay securely through Stripe. Apps, game servers and storage are set up automatically; dedicated servers are ready within 7 business days.',
        },
        {
          title: 'Run it from one dashboard',
          body: 'Start, stop and reinstall, read logs, open the console, pay invoices and reach support, all in the same place.',
        },
      ];

  return (
    <section className="py-20 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
      <div className="vs-container space-y-10">
        <h2 className="text-display-m text-[var(--fg)] max-w-3xl">
          {isDe ? 'In drei Schritten online.' : 'Online in three steps.'}
        </h2>
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
          {steps.map((step, i) => (
            <li key={step.title} className="pt-6 border-t border-[var(--line)] space-y-2.5">
              <span className="block font-mono text-sm text-[var(--link)]" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="text-h3 text-[var(--fg)]">{step.title}</h3>
              <p className="text-body-m text-[var(--fg-secondary)]">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ─── Why VaultScope ─────────────────────────────────────────────────────────

export interface OpenSourceProject {
  name: string;
  role: string;
  href: string;
}

export function WhyVaultScope({
  isDe,
  headline,
  localePath,
  projects,
}: {
  isDe: boolean;
  headline: string;
  localePath: LocalePath;
  projects: OpenSourceProject[];
}) {
  const points = isDe
    ? [
        {
          title: 'Aus Deutschland',
          body: 'Ein deutsches Unternehmen mit europäischer Infrastruktur. Es gilt die DSGVO, und ein Auftragsverarbeitungsvertrag liegt bereit.',
        },
        {
          title: 'Kein Lock-in',
          body: 'Exportieren Sie Ihren Compose-Stack auf jeden VPS, holen Sie Ihre Dateien per rsync oder Borg ab und nutzen Sie vollen Root-Zugriff auf dedizierter Hardware.',
        },
        {
          title: 'Klare Preise',
          body: 'Monatspreise, vorab sichtbar. Jeder Service lässt sich im Dashboard zum Ende des Abrechnungszeitraums kündigen.',
        },
        {
          title: 'Open Source',
          body: 'Die Plattform hinter VaultScope ist quelloffen. Sie können den Code lesen, der Ihre Server betreibt.',
        },
      ]
    : [
        {
          title: 'Built in Germany',
          body: 'A German company running European infrastructure. GDPR applies, and a data processing agreement is ready when you need one.',
        },
        {
          title: 'No lock-in',
          body: 'Export your Compose stack to any VPS, pull your files with rsync or Borg, and get full root on dedicated hardware.',
        },
        {
          title: 'Clear prices',
          body: 'Monthly prices, shown up front. Cancel any service from your dashboard at the end of its billing period.',
        },
        {
          title: 'Open source',
          body: 'The platform behind VaultScope is open source. You can read the code that runs your servers.',
        },
      ];

  return (
    <section className="vs-band-brand py-16 lg:py-28">
      <div className="vs-container space-y-10 lg:space-y-12">
        <h2 className="text-display-m text-[#FAFAFA] max-w-3xl">{headline}</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-10 gap-y-6 lg:gap-y-8">
          {points.map((p) => (
            <div key={p.title} className="pt-5 lg:pt-6 border-t border-white/25 space-y-2">
              <h3 className="text-h3 text-[#FAFAFA]">{p.title}</h3>
              <p className="text-body-m text-[#D9CCFF]">{p.body}</p>
            </div>
          ))}
        </div>

        <div className="pt-8 border-t border-white/25 flex flex-col lg:flex-row lg:items-center gap-x-10 gap-y-4">
          <p className="text-sm font-medium text-[#FAFAFA] shrink-0">
            {isDe ? 'Unsere Open-Source-Software' : 'Our open-source software'}
          </p>
          <ul className="flex flex-wrap gap-x-8 gap-y-3">
            {projects.map((p) => (
              <li key={p.name}>
                <Link
                  to={localePath(p.href)}
                  className="group inline-flex items-baseline gap-2 text-[#FAFAFA] hover:text-white"
                >
                  <span className="text-[15px] font-semibold underline decoration-white/35 underline-offset-4 group-hover:decoration-white">
                    {p.name}
                  </span>
                  <span className="text-[13px] text-[#D9CCFF]">{p.role}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            to={localePath('/company/open-source/')}
            className="lg:ml-auto text-sm font-medium text-[#FAFAFA] underline decoration-white/40 underline-offset-4 hover:decoration-white shrink-0"
          >
            {isDe ? 'Open-Source-Übersicht' : 'Open-source directory'}
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─── FAQ ────────────────────────────────────────────────────────────────────

export function LandingFaq({
  isDe,
  items,
  localePath,
}: {
  isDe: boolean;
  items: LandingFaqItem[];
  localePath: LocalePath;
}) {
  return (
    <section className="py-20 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
      <div className="vs-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        <div className="lg:col-span-4 space-y-3">
          <h2 className="text-display-m text-[var(--fg)]">{isDe ? 'Häufige Fragen' : 'Questions, answered'}</h2>
          <p className="text-body-m text-[var(--fg-secondary)]">
            {isDe ? 'Etwas fehlt? ' : 'Something missing? '}
            <Link to={localePath('/company/contact/')} className="vs-link font-medium">
              {isDe ? 'Fragen Sie uns.' : 'Ask us.'}
            </Link>
          </p>
        </div>
        <div className="lg:col-span-8 border-t border-[var(--line)]">
          {items.map((item) => (
            <details key={item.question} className="group border-b border-[var(--line)]">
              <summary className="flex items-center justify-between gap-6 py-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-[16px] font-semibold text-[var(--fg)] hover:text-[var(--link)] transition-colors">
                {item.question}
                <ChevronDown
                  aria-hidden="true"
                  className="w-4 h-4 shrink-0 text-[var(--fg-secondary)] transition-transform duration-200 group-open:rotate-180"
                />
              </summary>
              <div className="pb-6 -mt-1 space-y-3 max-w-[64ch]">
                <p className="text-body-m text-[var(--fg-secondary)]">{item.answer}</p>
                {item.link && (
                  <Link to={localePath(item.link.href)} className="vs-link inline-block text-sm font-medium">
                    {item.link.label}
                  </Link>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Closing call to action ─────────────────────────────────────────────────

export function ClosingCta({
  isDe,
  localePath,
  onComparePlans,
}: {
  isDe: boolean;
  localePath: LocalePath;
  onComparePlans: () => void;
}) {
  return (
    <section className="py-16 lg:py-20 bg-[var(--bg)]">
      <div className="vs-container">
        <div className="vs-band-brand relative isolate overflow-hidden rounded-2xl px-6 py-14 sm:px-10 lg:px-16 lg:py-20">
          <img
            src={BACKDROPS.overview.src}
            srcSet={BACKDROPS.overview.srcSet}
            sizes="(min-width: 1440px) 1360px, 100vw"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 -z-10 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(9,5,24,0.94)_0%,rgba(9,5,24,0.78)_50%,rgba(9,5,24,0.45)_100%)]"
          />
          <div className="max-w-2xl space-y-5">
            <h2 className="text-display-m text-[#FAFAFA]">
              {isDe ? 'Ihr Server ist bereit. Sie auch?' : 'Your server’s ready. Are you?'}
            </h2>
            <p className="text-body-l text-[#D9CCFF]">
              {isDe
                ? 'Wählen Sie einen Tarif und wir richten alles ein. Für etwas Individuelles sprechen Sie uns direkt an.'
                : 'Pick a plan and we’ll set it up for you. For anything custom, talk to us directly.'}
            </p>
            <div className="flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-center gap-x-6 gap-y-3 pt-2">
              <Link to={localePath('/register')} className="vs-btn-primary px-6">
                {isDe ? 'Jetzt starten' : 'Get started'}
              </Link>
              <button
                type="button"
                onClick={onComparePlans}
                className="inline-flex items-center py-2 text-[15px] font-medium text-[#FAFAFA] underline decoration-white/45 underline-offset-4 hover:decoration-white transition-[text-decoration-color] duration-130 cursor-pointer"
              >
                {isDe ? 'Alle Tarife vergleichen' : 'Compare all plans'}
              </button>
              <Link
                to={localePath('/company/contact/')}
                className="inline-flex items-center py-2 text-[15px] font-medium text-[#D9CCFF] hover:text-white transition-colors"
              >
                {isDe ? 'Kontakt aufnehmen' : 'Talk to us'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
