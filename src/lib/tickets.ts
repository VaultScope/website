import { useEffect, useRef } from 'react';
import { t } from '../i18n/pair';
import { api, API_BASE } from './api';
import type { Service, Tone } from './services';

export interface Ticket {
  id: string;
  ticket_number?: string;
  subject: string;
  status: string;
  priority?: string;
  related_service_id?: string | null;
  created_at: string;
  updated_at: string;
  /** Only in the list: whether support wrote last. */
  answered?: boolean;
}
/** What came with a message: a picture, a text file or an archive. */
export interface Picture {
  id?: string;
  size?: number;
  filename?: string;
  url: string;
}
export interface Message {
  id: string;
  author_type: 'customer' | 'staff';
  content: string;
  attachments?: Picture[] | null;
  created_at: string;
}
/** What support asks the customer to agree to. The price is due once, and "0.00" for a mere question. */
export interface TicketOffer {
  id: string;
  message_id: string;
  title: string;
  net: string;
  tax_rate: string;
  tax: string;
  total: string;
  valid_until: string;
  state: 'open' | 'accepted' | 'declined' | 'withdrawn';
  decided_at: string | null;
  invoice_id: string | null;
}
export interface Conversation {
  ticket: Ticket;
  messages: Message[];
  offers?: TicketOffer[];
  related_service?: Service | null;
}

export const TICKETS = '/storefront/tickets';
export const ticketPath = (id: string) => `${TICKETS}/${encodeURIComponent(id)}`;

/** Where a ticket stands, seen by the customer. */
export function ticketState({ status, answered }: Pick<Ticket, 'status' | 'answered'>): { tone: Tone; text: string } {
  if (status === 'waiting_customer') return { tone: 'wait', text: t('Waiting for your reply', 'Wartet auf Ihre Antwort') };
  if (status === 'closed') return { tone: 'off', text: t('Closed', 'Geschlossen') };
  if (answered) return { tone: 'ok', text: t('Answered', 'Beantwortet') };
  return { tone: 'ours', text: status === 'in_progress' ? t('We’re on it', 'Wir kümmern uns darum') : t('We’ll get back to you', 'Wir melden uns') };
}

/** Pictures in tickets are not public. The API hands them out, to whoever may read the ticket. */
export function pictureUrl(url: string): string | null {
  const name = /^(?:\/api)?\/uploads\/tickets\/([\w-][\w.-]*)$/.exec(url)?.[1];
  return name ? `${API_BASE}/uploads/tickets/${name}` : null;
}

export const isPicture = (url: string) => !/\.(txt|zip)$/i.test(url);

export const URGENCY: { id: string; readonly name: string; readonly text: string }[] = [
  { id: 'low', get name() { return t('Low', 'Niedrig'); }, get text() { return t('There is no hurry.', 'Es eilt nicht.'); } },
  { id: 'normal', get name() { return t('Normal', 'Normal'); }, get text() { return t('A question, or a small problem.', 'Eine Frage oder ein kleines Problem.'); } },
  { id: 'high', get name() { return t('High', 'Hoch'); }, get text() { return t('Something doesn’t work as it should.', 'Etwas funktioniert nicht, wie es soll.'); } },
  { id: 'critical', get name() { return t('Urgent', 'Dringend'); }, get text() { return t('Something that you rely on is down.', 'Etwas, auf das Sie angewiesen sind, ist ausgefallen.'); } },
];

/** The API counts bytes. */
export const MOST_TEXT = 5000;
export const sizeOf = (text: string) => new TextEncoder().encode(text).length;

/** Uploads a picture or a file to a ticket. It only shows once a message comes with it. */
export function upload(ticket: string, file: File): Promise<Picture> {
  const form = new FormData();
  form.append('file', file);
  return api.post<Picture>(`${ticketPath(ticket)}/attachments`, form);
}

/**
 * Hands over every new message of a ticket while its page is open. `onReturn` is called when the
 * connection was gone for a while and something may have been missed.
 */
export function useNewMessages(ticket: string | null, onMessage: (message: Message) => void, onReturn: () => void) {
  const tell = useRef({ onMessage, onReturn });
  useEffect(() => {
    tell.current = { onMessage, onReturn };
  });
  useEffect(() => {
    if (!ticket || typeof EventSource === 'undefined') return;
    let over = false;
    let tries = 0;
    let timer = 0;
    let source: EventSource | undefined;
    const later = () => {
      source?.close();
      if (!over) timer = window.setTimeout(listen, Math.min(60_000, 2_000 * 2 ** tries++));
    };
    // The pass for a connection works once and for half a minute, so each one needs its own.
    const listen = async () => {
      try {
        const pass = await api.post<{ ticket: string }>('/auth/sse-ticket', {});
        if (over) return;
        source = new EventSource(`${API_BASE}${ticketPath(ticket)}/events?ticket=${encodeURIComponent(pass.ticket)}`);
        source.onopen = () => {
          if (tries) tell.current.onReturn();
          tries = 0;
        };
        source.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data) as Message;
            if (message?.id) tell.current.onMessage(message);
          } catch {
            // Not a message.
          }
        };
        source.onerror = later;
      } catch {
        later();
      }
    };
    void listen();
    return () => {
      over = true;
      window.clearTimeout(timer);
      source?.close();
    };
  }, [ticket]);
}
