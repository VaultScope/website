import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CopyIcon, Def, Defs, Page, Panel, Status, Wait } from '../../../components/dash';
import { usePictures, Write } from '../../../components/dash/Write';
import { LoadError } from '../../../components/LoadError';
import { Logo } from '../../../components/Logo';
import { Prose } from '../../../components/Prose';
import { Btn, To } from '../../../components/site';
import { t } from '../../../i18n/pair';
import { Modal } from '../../../components/Modal';
import { api } from '../../../lib/api';
import { clock, day, longDay, num, time } from '../../../lib/format';
import { errorStatus } from '../../../lib/httpError';
import { put, refresh, useData } from '../../../lib/live';
import { problem } from '../../../lib/problem';
import { managePath } from '../../../lib/serviceKind';
import { describe, isOver, kindOf } from '../../../lib/services';
import { MOST_TEXT, pictureUrl, sizeOf, ticketPath, TICKETS, ticketState, URGENCY, useNewMessages, type Conversation, type Message } from '../../../lib/tickets';

/** /dashboard/support/:id: the conversation with our support. */
export function Ticket() {
  const { id = '' } = useParams();
  return <Talk key={id} id={id} />;
}

function Talk({ id }: { id: string }) {
  const path = ticketPath(id);
  const { data, error, loading, reload } = useData<Conversation>(path);
  const back: [string, string] = ['/dashboard/support', t('Back to your tickets', 'Zurück zu Ihren Tickets')];
  const again = () => {
    refresh(path);
    refresh(TICKETS);
  };
  useNewMessages(data?.ticket ? id : null, (message) => {
    add(path, message);
    // Our answer also changes where the ticket stands.
    again();
  }, again);

  if (!data?.ticket) {
    return (
      <Page title={t('Ticket', 'Ticket')} back={back}>
        {loading ? (
          <Wait rows={3} height={96} what={t('Loading the ticket', 'Das Ticket wird geladen')} />
        ) : [400, 404].includes(errorStatus(error) ?? 0) ? (
          <Panel title={t('Ticket not found', 'Ticket nicht gefunden')}>
            <p className="s-dim">{t('It may belong to another account.', 'Vielleicht gehört es zu einem anderen Konto.')}</p>
          </Panel>
        ) : (
          <LoadError one what={t('the ticket', 'Das Ticket')} onRetry={reload} />
        )}
      </Page>
    );
  }

  const { ticket, related_service: service } = data;
  const messages = Array.isArray(data.messages) ? data.messages : [];
  const state = ticketState({ status: ticket.status, answered: messages.at(-1)?.author_type === 'staff' });
  const urgency = URGENCY.find((u) => u.id === ticket.priority);
  return (
    <Page title={ticket.subject} back={back} text={<Status tone={state.tone}>{state.text}</Status>}>
      <div className="d-order">
        <div className="d-talk">
          <Messages list={messages} />
          <Answer id={id} closed={ticket.status === 'closed'} />
        </div>
        <Panel title={t('About this ticket', 'Zu diesem Ticket')}>
          <Defs>
            {service && (
              <Def label={t('Service', 'Dienst')}>{isOver(service) ? describe(service).name : <To href={managePath(kindOf(service), service.id)} className="s-link">{describe(service).name}</To>}</Def>
            )}
            {urgency && <Def label={t('Urgency', 'Dringlichkeit')}>{urgency.name}</Def>}
            <Def label={t('Opened', 'Eröffnet')}>{day(ticket.created_at)}</Def>
            {ticket.ticket_number && (
              <Def label={t('Number', 'Nummer')} acts={<CopyIcon text={ticket.ticket_number} what={t('ticket number', 'Ticketnummer')} />}><span className="d-code">{ticket.ticket_number}</span></Def>
            )}
          </Defs>
        </Panel>
      </div>
    </Page>
  );
}

const add = (path: string, message: Message) =>
  put<Conversation>(path, (now) => (now.messages.some((m) => m.id === message.id) ? now : { ...now, messages: [...now.messages, message] }));

/** Whether a message goes on where the one before it ended: the same person, within five minutes. */
const goesOn = (one: Message | undefined, next: Message) =>
  one?.author_type === next.author_type && Date.parse(next.created_at) - Date.parse(one.created_at) < 300_000 && longDay(one.created_at) === longDay(next.created_at);

function Messages({ list }: { list: Message[] }) {
  const [shown, setShown] = useState<{ url: string; name: string } | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const before = useRef({ count: 0, tall: 0 });
  const mineLast = list.at(-1)?.author_type === 'customer';
  // A conversation opens at its newest message. A new one moves the page only for those who wrote it or were at the end anyway.
  useLayoutEffect(() => {
    const { count, tall } = before.current;
    before.current = { count: list.length, tall: document.documentElement.scrollHeight };
    if (list.length <= count || (count && !mineLast && window.scrollY + window.innerHeight < tall - 120)) return;
    end.current?.scrollIntoView?.({ block: 'nearest', behavior: count ? 'smooth' : 'instant' });
  }, [list.length, mineLast]);
  return (
    <div role="log" aria-label={t('Messages', 'Nachrichten')}>
      {list.map((m, i) => {
        const mine = m.author_type === 'customer';
        const date = longDay(m.created_at);
        const more = goesOn(list[i - 1], m);
        const pictures = (m.attachments ?? []).flatMap((a) => {
          const url = pictureUrl(a.url);
          return url ? [{ url, name: a.filename || t('Picture', 'Bild') }] : [];
        });
        return (
          <div key={m.id}>
            {(!i || longDay(list[i - 1].created_at) !== date) && <p className="d-date">{date}</p>}
            <article className={mine ? 'd-msg mine' : 'd-msg'} data-more={more || undefined}>
              {!mine && <span className="d-by" aria-hidden="true">{!more && <Logo />}</span>}
              <div>
                <header className={more ? 'sr-only' : undefined}>
                  <b>{mine ? t('You', 'Sie') : t('VaultScope support', 'VaultScope-Support')}</b>
                  <time dateTime={m.created_at} title={time(m.created_at)}>{clock(m.created_at)}</time>
                </header>
                {m.content.trim() && <Prose text={m.content} />}
                {pictures.length > 0 && (
                  <ul className="d-pictures">
                    {pictures.map((p) => (
                      <li key={p.url}><button type="button" onClick={() => setShown(p)} title={p.name}><img src={p.url} alt={p.name} /></button></li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          </div>
        );
      })}
      <div ref={end} className="d-end" />
      <Modal open={!!shown} onClose={() => setShown(null)} title={shown?.name ?? ''} size="xl">
        {shown && <img src={shown.url} alt={shown.name} className="d-shown" />}
      </Modal>
    </div>
  );
}

function Answer({ id, closed }: { id: string; closed: boolean }) {
  const path = ticketPath(id);
  // What was typed survives a look at another page.
  const draft = `vs_answer_${id}`;
  const [text, setText] = useState(() => sessionStorage.getItem(draft) ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pictures = usePictures();
  const size = sizeOf(text);
  useEffect(() => {
    if (text) sessionStorage.setItem(draft, text);
    else sessionStorage.removeItem(draft);
  }, [draft, text]);

  const send = async () => {
    if (busy || (!text.trim() && !pictures.shots.length)) return;
    if (size > MOST_TEXT) return setError(t('This text is too long. Send it in two parts.', 'Dieser Text ist zu lang. Bitte senden Sie ihn in zwei Teilen.'));
    setBusy(true);
    setError('');
    try {
      const message = await api.post<Message>(`${path}/messages`, { content: text.trim(), attachments: await pictures.send(id) });
      add(path, message);
      setText('');
      pictures.clear();
      refresh(path);
      refresh(TICKETS);
    } catch (e) {
      setError(problem(e, t('Your message could not be sent. Try again.', 'Ihre Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es noch einmal.')));
    } finally {
      setBusy(false);
    }
  };

  const wrong = error || pictures.wrong;
  return (
    <div className="d-answer">
      {closed && <p className="s-dim">{t('This ticket is closed. An answer opens it again.', 'Dieses Ticket ist geschlossen. Eine Antwort öffnet es wieder.')}</p>}
      {wrong && <p id="answer-wrong" role="alert" className="s-wrong">{wrong}</p>}
      <Write id="answer" label={t('Your answer', 'Ihre Antwort')} rows={2} value={text} onChange={(value) => { setText(value); setError(''); }} pictures={pictures} busy={busy} invalid={!!error} describedBy={wrong ? 'answer-wrong' : undefined} onSend={send}>
        {size > MOST_TEXT * 0.9 && <small className={size > MOST_TEXT ? 's-wrong' : 's-dim'}>{num(size)} / {num(MOST_TEXT)}</small>}
        <Btn small onClick={send} disabled={busy || (!text.trim() && !pictures.shots.length)}>{busy ? t('Sending…', 'Wird gesendet …') : t('Send', 'Senden')}</Btn>
      </Write>
    </div>
  );
}
