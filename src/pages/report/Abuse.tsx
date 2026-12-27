import { useState } from 'react';
import { useLanguage } from '../../i18n';
import { Field } from '../../components/site';
import { ReportForm } from './ReportForm';

export function ReportAbuse() {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const [email, setEmail] = useState('');
  const [target, setTarget] = useState('');
  const [evidence, setEvidence] = useState('');

  const mailtoHref = `mailto:info@vaultscope.de?subject=${encodeURIComponent(
    `[Abuse Report] ${target || 'Network Abuse'}`
  )}&body=${encodeURIComponent(
    `Reporter Email: ${email}\nOffending IP / URL: ${target}\n\nLogs & Evidence:\n${evidence}`
  )}`;

  return (
    <ReportForm
      title={isDe ? 'Netzwerkmissbrauch melden' : 'Report Network Abuse'}
      text={
        isDe
          ? 'Nennen Sie die IP-Adresse oder URL und Logs mit Zeitstempeln in UTC. Beim Absenden öffnet sich Ihr E-Mail-Programm mit der Meldung an info@vaultscope.de.'
          : 'Give the IP address or URL and logs with timestamps in UTC. Submitting opens your email program with the report addressed to info@vaultscope.de.'
      }
      done={isDe ? 'Ihre Meldung liegt in Ihrem E-Mail-Programm bereit.' : 'Your abuse report is ready in your email program.'}
      mailto={mailtoHref}
      action={isDe ? 'Meldung absenden' : 'Submit Report'}
    >
      <Field label={isDe ? 'Ihre E-Mail-Adresse' : 'Your Email'}>
        <input id="abuse-email" type="email" required className="vs-input" placeholder={isDe ? 'security@example.com' : 'security@example.com'} value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={isDe ? 'Betroffene IP-Adresse oder URL' : 'Offending IP or URL'}>
        <input id="abuse-target" type="text" required className="vs-input" placeholder={isDe ? 'z. B. 192.0.2.10 oder https://example.com' : 'e.g. 192.0.2.10 or https://example.com'} value={target} onChange={(e) => setTarget(e.target.value)} />
      </Field>
      <Field label={isDe ? 'Logs oder Nachweise' : 'Logs or Evidence'}>
        <textarea id="abuse-evidence" required rows={5} className="vs-input" value={evidence} onChange={(e) => setEvidence(e.target.value)} />
      </Field>
    </ReportForm>
  );
}
