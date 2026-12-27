import type { ReactNode } from 'react';
import { language } from '../../i18n/pair';

/** What a customer agrees to when ordering. The wording is a legal one: don't shorten it. */

const Doc = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={`${language() === 'de' ? '/de' : ''}${href}`} target="_blank" rel="noreferrer" className="s-link">
    {children}
  </a>
);

const ORDER_EN: ReactNode[] = [
  <>
    I have read and agree to the <Doc href="/legal/terms">Terms of Service</Doc>, <Doc href="/legal/hosting-terms">Hosting Terms</Doc>, <Doc href="/legal/aup">Acceptable Use Policy</Doc>, and <Doc href="/legal/cancellation">Cancellation Policy</Doc>.
  </>,
  <>
    I expressly request immediate commencement of service provisioning before expiry of the 14-day statutory withdrawal period and acknowledge that I must pay proportionate compensation (pro-rata daily) for services rendered up to any withdrawal, and lose my right of withdrawal upon full performance of one-time services (§ 356(4), § 357a(2) BGB).
  </>,
];
const ORDER_DE: ReactNode[] = [
  <>
    Ich habe die <Doc href="/legal/terms">Nutzungsbedingungen (AGB)</Doc>, die <Doc href="/legal/hosting-terms">Hosting-Geschäftsbedingungen</Doc>, die <Doc href="/legal/aup">Nutzungsrichtlinie (AUP)</Doc> und die <Doc href="/legal/cancellation">Widerrufsbelehrung</Doc> gelesen und stimme ihnen zu.
  </>,
  <>
    Ich verlange ausdrücklich, dass vor Ablauf der 14-tägigen Widerrufsfrist mit der Ausführung der Dienstleistung begonnen wird. Mir ist bekannt, dass ich bei einem Widerruf für die bis dahin erbrachten Leistungen einen angemessenen, taggenau anteiligen Betrag zahlen muss und dass mein Widerrufsrecht bei einmaligen Leistungen mit vollständiger Vertragserfüllung erlischt (§ 356 Abs. 4, § 357a Abs. 2 BGB).
  </>,
];

const FREE_EN: ReactNode[] = [
  <>
    I agree to the <Doc href="/legal/terms">Terms of Service</Doc>, <Doc href="/legal/hosting-terms">Hosting Terms</Doc>, <Doc href="/legal/aup">Acceptable Use Policy</Doc>, and <Doc href="/legal/cancellation">Cancellation Policy</Doc>, and request immediate provisioning.
  </>,
];
const FREE_DE: ReactNode[] = [
  <>
    Ich stimme den <Doc href="/legal/terms">Nutzungsbedingungen (AGB)</Doc>, den <Doc href="/legal/hosting-terms">Hosting-Geschäftsbedingungen</Doc>, der <Doc href="/legal/aup">Nutzungsrichtlinie (AUP)</Doc> und der <Doc href="/legal/cancellation">Widerrufsbelehrung</Doc> zu und verlange die sofortige Einrichtung.
  </>,
];

export const orderConsents = () => (language() === 'de' ? ORDER_DE : ORDER_EN);
/** For an order that costs nothing now. */
export const freeConsents = () => (language() === 'de' ? FREE_DE : FREE_EN);

/** The boxes for `texts`. `given` holds which of them are ticked. */
export function Consents({ texts, given, onChange }: { texts: ReactNode[]; given: boolean[]; onChange: (given: boolean[]) => void }) {
  return (
    <div className="grid gap-3">
      {texts.map((text, i) => (
        <label key={i} className="s-check">
          <input type="checkbox" checked={!!given[i]} onChange={(e) => onChange(texts.map((_, at) => (at === i ? e.target.checked : !!given[at])))} />
          <span>{text}</span>
        </label>
      ))}
    </div>
  );
}
