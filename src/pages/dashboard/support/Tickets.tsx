import { useState } from 'react';
import { None, Page, Status, Table, Tabs, Wait } from '../../../components/dash';
import { LoadError } from '../../../components/LoadError';
import { Btn, Search, To } from '../../../components/site';
import { t } from '../../../i18n/pair';
import { ago, time } from '../../../lib/format';
import { useData } from '../../../lib/live';
import { describe, type Service } from '../../../lib/services';
import { TICKETS, ticketState, type Ticket } from '../../../lib/tickets';

/** What waits for the customer comes first, what is done last. */
const RANK: Record<string, number> = { waiting_customer: 0, closed: 2 };
const rank = (ticket: Ticket) => RANK[ticket.status] ?? 1;

export function Tickets() {
  const { data, error, loading, reload } = useData<Ticket[]>(TICKETS);
  const { data: services } = useData<Service[]>('/storefront/services');
  const [part, setPart] = useState<'open' | 'closed'>('open');
  const [words, setWords] = useState('');

  const names = new Map((Array.isArray(services) ? services : []).map((s) => [s.id, describe(s).name]));
  const all = (Array.isArray(data) ? data : []).slice().sort((a, b) => rank(a) - rank(b) || b.updated_at.localeCompare(a.updated_at));
  const closed = all.filter((ticket) => ticket.status === 'closed');
  const open = all.filter((ticket) => ticket.status !== 'closed');
  const wanted = words.trim().toLowerCase();
  const list = wanted
    ? all.filter((ticket) => [ticket.subject, ticket.ticket_number, names.get(ticket.related_service_id ?? '')].some((text) => text?.toLowerCase().includes(wanted)))
    : part === 'closed' && closed.length ? closed : open;

  return (
    <Page
      title="Support"
      text={t('We answer here and by email.', 'Wir antworten hier und per E-Mail.')}
      side={
        <>
          {all.length > 8 && <Search label={t('Subject or service', 'Betreff oder Dienst')} value={words} onChange={setWords} clear={t('Clear the search', 'Suche löschen')} />}
          {all.length > 0 && <Btn href="/dashboard/support/new">{t('New ticket', 'Neues Ticket')}</Btn>}
        </>
      }
    >
      {loading ? (
        <Wait rows={3} height={54} what={t('Loading your tickets', 'Ihre Tickets werden geladen')} />
      ) : error && !data ? (
        <LoadError what={t('your tickets', 'Ihre Tickets')} onRetry={reload} />
      ) : !all.length ? (
        <None title={t('No tickets yet', 'Noch keine Tickets')} act={<Btn href="/dashboard/support/new">{t('Write to us', 'Schreiben Sie uns')}</Btn>}>
          {t('Something doesn’t work, or you have a question about a service or an invoice? Write to us.', 'Etwas funktioniert nicht, oder Sie haben eine Frage zu einem Dienst oder einer Rechnung? Schreiben Sie uns.')}
        </None>
      ) : (
        <>
          {closed.length > 0 && !wanted && (
            <Tabs
              label={t('Tickets', 'Tickets')}
              value={part}
              onChange={setPart}
              items={[
                { id: 'open', name: t('Open', 'Offen'), count: open.length },
                { id: 'closed', name: t('Closed', 'Geschlossen'), count: closed.length },
              ]}
            />
          )}
          {list.length ? (
            <section className="d-panel">
              <Table
                label={t('Tickets', 'Tickets')}
                rows={list}
                id={(ticket) => ticket.id}
                columns={[
                  { name: t('Subject', 'Betreff'), width: 'minmax(200px, 2.4fr)', cell: (ticket) => <To href={`/dashboard/support/${ticket.id}`} className="d-over d-cut">{ticket.subject}</To> },
                  { name: t('Service', 'Dienst'), width: 'minmax(100px, 1fr)', cell: (ticket) => <span className="d-cut">{names.get(ticket.related_service_id ?? '') ?? '–'}</span> },
                  { name: 'Status', width: 'minmax(max-content, 0.8fr)', cell: (ticket) => { const state = ticketState(ticket); return <Status tone={state.tone}>{state.text}</Status>; } },
                  { name: t('Last message', 'Letzte Nachricht'), width: 'minmax(max-content, 0.6fr)', cell: (ticket) => <time dateTime={ticket.updated_at} title={time(ticket.updated_at)} className="whitespace-nowrap">{ago(ticket.updated_at)}</time> },
                ]}
              />
            </section>
          ) : (
            <None title={wanted ? t('Nothing found', 'Nichts gefunden') : t('No open tickets', 'Keine offenen Tickets')}>
              {wanted ? t(`No ticket matches “${words.trim()}”.`, `Zu „${words.trim()}“ gibt es kein Ticket.`) : t('Everything is answered.', 'Alles ist beantwortet.')}
            </None>
          )}
        </>
      )}
    </Page>
  );
}
