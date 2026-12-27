import { useState } from 'react';
import { useLanguage } from '../../i18n';
import { Field } from '../../components/site';
import { ReportForm } from './ReportForm';

export function ReportOther() {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const mailtoHref = `mailto:info@vaultscope.de?subject=${encodeURIComponent(
    `[Issue Report] ${subject || 'General Compliance Inquiry'}`
  )}&body=${encodeURIComponent(
    `Reporter Email: ${email}\nSubject: ${subject}\n\nDescription:\n${description}`
  )}`;

  return (
    <ReportForm
      title={isDe ? 'Etwas anderes melden' : 'Report Other Issue'}
      text={
        isDe
          ? 'Sicherheitslücken, Markenrechte oder andere Compliance-Fragen. Beim Absenden öffnet sich Ihr E-Mail-Programm mit der Meldung an info@vaultscope.de.'
          : 'Security problems, trademark concerns or other compliance questions. Submitting opens your email program with the report addressed to info@vaultscope.de.'
      }
      done={isDe ? 'Ihre Meldung liegt in Ihrem E-Mail-Programm bereit.' : 'Your report is ready in your email program.'}
      mailto={mailtoHref}
      action={isDe ? 'Meldung absenden' : 'Submit Report'}
    >
      <Field label={isDe ? 'Ihre E-Mail-Adresse' : 'Your Email'}>
        <input id="other-email" type="email" required className="vs-input" placeholder={isDe ? 'name@example.com' : 'you@example.com'} value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={isDe ? 'Betreff' : 'Subject'}>
        <input id="other-subject" type="text" required className="vs-input" value={subject} onChange={(e) => setSubject(e.target.value)} />
      </Field>
      <Field label={isDe ? 'Beschreibung' : 'Description'}>
        <textarea id="other-description" required rows={5} className="vs-input" value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
    </ReportForm>
  );
}
