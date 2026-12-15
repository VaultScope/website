import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { useLanguage } from '../../i18n/context';
import { OCD_PANEL_DEFAULT_URL } from '../../lib/ocdPanel';

const STRINGS = {
  en: {
    title: 'Signing you in to the OCD Panel',
    working: 'Checking your VaultScope login…',
    failed: 'The OCD Panel sign-in did not work.',
    invalid: 'This sign-in link is incomplete. Open the OCD Panel and choose "Sign in with VaultScope" again.',
    retry: 'Back to the OCD Panel',
  },
  de: {
    title: 'Anmeldung im OCD Panel',
    working: 'Ihre VaultScope-Anmeldung wird geprüft…',
    failed: 'Die Anmeldung im OCD Panel hat nicht funktioniert.',
    invalid: 'Dieser Anmeldelink ist unvollständig. Öffnen Sie das OCD Panel und wählen Sie erneut „Mit VaultScope anmelden“.',
    retry: 'Zurück zum OCD Panel',
  },
} as const;

function errorText(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err && typeof (err as { message: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return '';
}

/**
 * The OCD Panel's "Sign in with VaultScope" lands here (the dashboard layout already makes sure
 * the customer is logged in, with 2FA). The API checks the request, prepares the customer's
 * panel account and returns the panel callback with a one-time code.
 */
export function OcdLogin() {
  const { locale } = useLanguage();
  const s = STRINGS[locale === 'de' ? 'de' : 'en'];
  const [params] = useSearchParams();
  const [failed, setFailed] = useState('');
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const clientId = params.get('client_id');
    const redirectUri = params.get('redirect_uri');
    if (!clientId || !redirectUri) {
      setFailed(s.invalid);
      return;
    }
    api
      .post<{ redirect: string }>('/storefront/sso/ocd/authorize', {
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: params.get('response_type') ?? undefined,
        state: params.get('state') ?? undefined,
        code_challenge: params.get('code_challenge') ?? undefined,
        code_challenge_method: params.get('code_challenge_method') ?? undefined,
      })
      .then(({ redirect }) => {
        // Validate the server-returned callback against the configured panel origin.
        const panelOrigin = new URL(
          (import.meta.env.VITE_OCD_PANEL_URL as string | undefined) || 'https://ocd.vaultscope.de',
        ).origin;
        let parsed: URL;
        try {
          parsed = new URL(redirect);
        } catch {
          throw new Error(s.failed);
        }
        if (
          parsed.protocol !== 'https:' ||
          parsed.origin !== panelOrigin ||
          parsed.username ||
          parsed.password
        ) {
          throw new Error(s.failed);
        }
        window.location.replace(parsed.href);
      })
      .catch((err) => setFailed(errorText(err) || s.failed));
  }, [params, s]);

  return (
    <div
      className="max-w-lg mx-auto rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-8 text-center space-y-4"
      role="status"
    >
      <h2 className="text-base font-semibold text-[var(--fg)]">{s.title}</h2>
      <p className={`text-sm ${failed ? 'text-[var(--err)]' : 'text-[var(--fg-muted)]'}`}>{failed || s.working}</p>
      {failed && (
        <a className="vs-btn-secondary inline-flex" href={OCD_PANEL_DEFAULT_URL} rel="noopener noreferrer">
          {s.retry}
        </a>
      )}
    </div>
  );
}
