import { useState, type FormEvent, type ReactNode } from 'react';
import { useLanguage } from '../../i18n';
import { Btn, To } from '../../components/site';

/**
 * Shell of the three report pages. Sending opens the visitor's email program with
 * everything filled in; the note then says so, because nothing is sent from here.
 */
export function ReportForm({ title, text, done, mailto, action, children }: { title: string; text: ReactNode; done: string; mailto: string; action: string; children: ReactNode }) {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const [prepared, setPrepared] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setPrepared(true);
    window.location.href = mailto;
  };

  return (
    <div className="s-panel">
      <h2 className="s-h2">{title}</h2>
      <p className="s-dim mt-2">{text}</p>

      {prepared && (
        <div role="status" className="mt-6 rounded-[28px] bg-[var(--soft)] px-6 py-4">
          <p className="font-semibold">{done}</p>
          <p className="mt-1">
            {isDe ? 'Senden Sie die E-Mail dort ab. Hat sich nichts geöffnet? ' : 'Send the email from there. Did nothing open? '}
            <a href={mailto} className="s-link">{isDe ? 'E-Mail erneut öffnen' : 'Open the email again'}</a>
            {isDe ? ' oder ' : ' or '}
            <To href="/dashboard/support" className="s-link">{isDe ? 'ein Support-Ticket erstellen' : 'create a support ticket'}</To>.
          </p>
        </div>
      )}

      <form className="grid gap-4 mt-6" onSubmit={submit}>
        {children}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-2">
          <Btn type="submit">{action}</Btn>
          <To href="/dashboard/support" className="s-link">{isDe ? 'Bereits Kunde? Support-Ticket öffnen' : 'Already a customer? Open a support ticket'}</To>
        </div>
      </form>
    </div>
  );
}
