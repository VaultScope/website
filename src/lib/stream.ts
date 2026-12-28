import { useEffect, useRef } from 'react';
import { api, API_BASE } from './api';
import { demo } from './demo';

/**
 * Hands over what the API reports at this address, while the page is open. `null`: nothing to listen
 * to. `onReturn` is called when the connection was gone for a while and something may have been missed.
 */
export function useStream<T>(path: string | null, onEvent: (event: T) => void, onReturn: () => void) {
  const tell = useRef({ onEvent, onReturn });
  useEffect(() => {
    tell.current = { onEvent, onReturn };
  });
  useEffect(() => {
    if (!path || typeof EventSource === 'undefined' || demo()) return;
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
        source = new EventSource(`${API_BASE}${path}?ticket=${encodeURIComponent(pass.ticket)}`);
        source.onopen = () => {
          if (tries) tell.current.onReturn();
          tries = 0;
        };
        source.onmessage = (event) => {
          let said: T;
          try {
            said = JSON.parse(event.data) as T;
          } catch {
            return;
          }
          if (said) tell.current.onEvent(said);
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
  }, [path]);
}
