import { useState } from 'react';
import { useLanguage } from '../../i18n';
import { Field } from '../../components/site';
import { ReportForm } from './ReportForm';

export function ReportDmca() {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [infringingUrls, setInfringingUrls] = useState('');
  const [originalWork, setOriginalWork] = useState('');

  const mailtoHref = `mailto:info@vaultscope.de?subject=${encodeURIComponent(
    `[Copyright / DSA Art. 16 Notice] ${name || 'Infringement Report'}`
  )}&body=${encodeURIComponent(
    `Claimant / Authorized Representative: ${name}\nContact Email: ${email}\n\nInfringing URL(s):\n${infringingUrls}\n\nOriginal Work / Evidence:\n${originalWork}\n\nGood-Faith Declaration (Art. 16(2)(d) DSA): I confirm in good faith that the information and allegations contained in this notice are accurate and complete and that I am authorized to report this infringement.`
  )}`;

  return (
    <ReportForm
      title={isDe ? 'Urheberrechtsmeldung (Art. 16 DSA / UrhG)' : 'Copyright & Takedown Notice (DSA Art. 16 / UrhG)'}
      text={
        isDe
          ? 'Nennen Sie das geschützte Werk und den genauen Fundort des Materials, wie es Art. 16 des Digital Services Act (DSA) und das Urheberrechtsgesetz (UrhG) verlangen.'
          : 'Name the protected work and the exact location of the material, as required by Art. 16 of the EU Digital Services Act (DSA) and the German Copyright Act (UrhG).'
      }
      done={isDe ? 'Ihre Urheberrechtsmeldung liegt in Ihrem E-Mail-Programm bereit.' : 'Your copyright takedown notice has been prepared in your email program.'}
      mailto={mailtoHref}
      action={isDe ? 'Meldung absenden' : 'Submit Copyright Notice'}
    >
      <Field label={isDe ? 'Ihr vollständiger Name / Unternehmen' : 'Your Full Name / Company'}>
        <input id="dmca-name" type="text" required className="vs-input" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label={isDe ? 'Ihre E-Mail-Adresse' : 'Your Email'}>
        <input id="dmca-email" type="email" required className="vs-input" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={isDe ? 'URL(s) der Rechtsverletzung' : 'Infringing URL(s)'}>
        <textarea id="dmca-infringing-urls" required rows={3} className="vs-input" value={infringingUrls} onChange={(e) => setInfringingUrls(e.target.value)} />
      </Field>
      <Field label={isDe ? 'URL(s) des Originalwerks oder Nachweise' : 'Original Work URL(s) or Evidence'}>
        <textarea id="dmca-original-work" required rows={3} className="vs-input" value={originalWork} onChange={(e) => setOriginalWork(e.target.value)} />
      </Field>
      <label className="flex items-start gap-3 px-5 cursor-pointer">
        <input type="checkbox" required className="mt-1 w-[18px] h-[18px] shrink-0 accent-[var(--cta-bg)]" />
        <span className="s-dim">
          {isDe
            ? 'Ich bestätige nach bestem Wissen (Art. 16 Abs. 2 Buchst. d DSA), dass die Angaben in dieser Meldung richtig und vollständig sind und dass ich Rechteinhaber oder zur Meldung berechtigt bin.'
            : 'I confirm in good faith (Art. 16(2)(d) DSA) that the information and allegations in this notice are accurate and complete, and that I am the rights holder or authorized to act on their behalf.'}
        </span>
      </label>
    </ReportForm>
  );
}
