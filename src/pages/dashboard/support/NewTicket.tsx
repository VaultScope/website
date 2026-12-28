import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Choice, Page, Panel, Status } from '../../../components/dash';
import { Affected } from '../../../components/dash/Notices';
import { usePictures, Write } from '../../../components/dash/Write';
import { Btn, To } from '../../../components/site';
import { useToast } from '../../../components/Toast';
import { useLanguage } from '../../../i18n';
import { t } from '../../../i18n/pair';
import { api } from '../../../lib/api';
import { DOCS_URL, KB_URL, STATUS_PAGE } from '../../../lib/docsSite';
import { num } from '../../../lib/format';
import { put, refresh, useData } from '../../../lib/live';
import { useTroubled } from '../../../lib/notices';
import { problem } from '../../../lib/problem';
import { describe, isOver, type Service } from '../../../lib/services';
import { MOST_TEXT, sizeOf, ticketPath, TICKETS, URGENCY, type Ticket } from '../../../lib/tickets';

/** /dashboard/support/new, with `?service=` when it is written from a service's page. */
export function NewTicket() {
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  const { error: failed } = useToast();
  const [query] = useSearchParams();
  const { data } = useData<Service[]>('/storefront/services');
  const [chosen, setChosen] = useState(query.get('service') ?? '');
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [urgency, setUrgency] = useState('normal');
  const [wrong, setWrong] = useState<{ subject?: string; text?: string; all?: string }>({});
  const [busy, setBusy] = useState(false);
  const pictures = usePictures();
  const troubled = useTroubled();

  const services = useMemo(
    () => (Array.isArray(data) ? data : []).filter((s) => !isOver(s)).map((s) => ({ id: s.id, ...describe(s) })).sort((a, b) => a.name.localeCompare(b.name)),
    [data],
  );
  const service = services.some((s) => s.id === chosen) ? chosen : '';
  const size = sizeOf(text);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    const found = {
      ...(!subject.trim() && { subject: t('Enter a subject.', 'Bitte geben Sie einen Betreff ein.') }),
      ...(!text.trim() ? { text: t('Describe what it is about.', 'Bitte beschreiben Sie, worum es geht.') } : size > MOST_TEXT && { text: t('This text is too long. Please shorten it, or send the rest as a reply.', 'Dieser Text ist zu lang. Bitte kürzen Sie ihn, oder schicken Sie den Rest als Antwort.') }),
    };
    setWrong(found);
    const first = found.subject ? 'ticket-subject' : found.text ? 'ticket-text' : null;
    if (first) return document.getElementById(first)?.focus();
    setBusy(true);
    try {
      const ticket = await api.post<Ticket>(TICKETS, { subject: subject.trim(), content: text.trim(), category: 'support', priority: urgency, related_service_id: service || null });
      put<Ticket[]>(TICKETS, (list) => [ticket, ...(Array.isArray(list) ? list : [])]);
      // Pictures belong to a ticket, so they can only follow it.
      if (pictures.shots.length) {
        try {
          await api.post(`${ticketPath(ticket.id)}/messages`, { content: '', attachments: await pictures.send(ticket.id) });
        } catch (err) {
          failed(`${t('Your ticket has been opened, but without the images. Please add them there again.', 'Ihr Ticket wurde eröffnet, aber ohne die Bilder. Bitte fügen Sie sie dort noch einmal hinzu.')} ${problem(err, '')}`.trim());
        }
      }
      refresh(TICKETS);
      navigate(localePath(`/dashboard/support/${ticket.id}`), { replace: true });
    } catch (err) {
      setWrong({ all: problem(err, t('Your ticket could not be sent. Try again.', 'Ihr Ticket konnte nicht gesendet werden. Bitte versuchen Sie es noch einmal.')) });
      setBusy(false);
    }
  };

  return (
    <Page title={t('New ticket', 'Neues Ticket')} back={['/dashboard/support', t('Back to your tickets', 'Zurück zu Ihren Tickets')]}>
      <div className="d-two">
        <Panel>
          <form onSubmit={send} noValidate className="grid gap-4">
            {services.length > 0 && (
              <div className="s-field">
                <label htmlFor="ticket-service">{t('Which service is it about?', 'Um welchen Dienst geht es?')}</label>
                <select id="ticket-service" className="vs-input w-full" value={service} onChange={(e) => setChosen(e.target.value)}>
                  <option value="">{t('General / No specific service', 'Allgemein / kein bestimmter Dienst')}</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.what ? `${s.name} (${s.what})` : s.name}</option>)}
                </select>
                {service && <div className="mt-2.5 empty:hidden"><Affected service={service} rest /></div>}
              </div>
            )}
            <div className="s-field">
              <label htmlFor="ticket-subject">{t('Subject', 'Betreff')}</label>
              <input
                id="ticket-subject"
                className="vs-input w-full"
                maxLength={120}
                value={subject}
                onChange={(e) => { setSubject(e.target.value); setWrong(({ subject: _, ...rest }) => rest); }}
                aria-invalid={!!wrong.subject || undefined}
                aria-describedby={wrong.subject ? 'ticket-subject-wrong' : undefined}
              />
              {wrong.subject && <p id="ticket-subject-wrong" role="alert" className="s-wrong">{wrong.subject}</p>}
            </div>
            <div className="s-field">
              <label htmlFor="ticket-text">{t('What is it about?', 'Worum geht es?')}</label>
              <Write
                id="ticket-text"
                label={t('What did you do, what happened, and what does the error say?', 'Was haben Sie getan, was ist passiert, und wie lautet die Fehlermeldung?')}
                rows={7}
                value={text}
                onChange={(value) => { setText(value); setWrong(({ text: _, ...rest }) => rest); }}
                pictures={pictures}
                busy={busy}
                invalid={!!wrong.text}
                describedBy={wrong.text ? 'ticket-text-wrong' : undefined}
                onSend={send}
              />
              {size > MOST_TEXT * 0.9 && <p className={size > MOST_TEXT ? 's-wrong' : 'd-help'}>{t(`${num(size)} of ${num(MOST_TEXT)} characters`, `${num(size)} von ${num(MOST_TEXT)} Zeichen`)}</p>}
              {(wrong.text || pictures.wrong) && <p id="ticket-text-wrong" role="alert" className="s-wrong">{wrong.text || pictures.wrong}</p>}
            </div>
            <div className="s-field">
              <span>{t('How urgent is it?', 'Wie dringend ist es?')}</span>
              <Choice label={t('How urgent is it?', 'Wie dringend ist es?')} value={urgency} onChange={setUrgency} items={URGENCY.map((u) => [u.id, u.name] as const)} />
              <p className="d-help">{URGENCY.find((u) => u.id === urgency)?.text}</p>
            </div>
            {wrong.all && <p role="alert" className="s-wrong !mt-0">{wrong.all}</p>}
            <div className="d-save"><Btn type="submit" disabled={busy}>{busy ? t('Sending…', 'Wird gesendet …') : t('Send', 'Absenden')}</Btn></div>
          </form>
        </Panel>

        <Panel title={t('This may be quicker', 'Vielleicht geht es so schneller')}>
          <ul className="d-lines">
            {[
              [STATUS_PAGE, t('Service status', 'Service-Status'), t('Shows whether something is down at our end.', 'Zeigt, ob bei uns gerade etwas ausgefallen ist.')],
              [KB_URL, t('Knowledge base', 'Wissensdatenbank'), t('Step-by-step solutions for common problems.', 'Lösungen für häufige Probleme, Schritt für Schritt (auf Englisch).')],
              [DOCS_URL, t('Documentation', 'Dokumentation'), t('How everything in the dashboard works.', 'Wie alles im Dashboard funktioniert (auf Englisch).')],
              ['/resources/forum', 'Forum', t('Ask other customers.', 'Fragen Sie andere Kunden.')],
            ].map(([href, name, what]) => (
              <li key={href}>
                <div>
                  <b><To href={href} className="s-quiet">{name}</To></b>
                  <small>{what}</small>
                  {href === STATUS_PAGE && troubled !== null && services.length > 0 && (
                    <small className="mt-1">
                      {troubled
                        ? <Status tone="wait">{t(`${troubled} of your services ${troubled === 1 ? 'is' : 'are'} affected right now`, `${troubled} Ihrer Dienste ${troubled === 1 ? 'ist' : 'sind'} gerade betroffen`)}</Status>
                        : <Status tone="ok">{t('No known problem with your services', 'Kein bekanntes Problem bei Ihren Diensten')}</Status>}
                    </small>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </Page>
  );
}
