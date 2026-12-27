import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Btn } from '../../components/site';
import { AccountPage } from '../../components/site/AccountPage';
import { AuthPanel } from '../../components/site/AuthPage';
import { Boxes, Slabs } from '../../components/site/marks';
import { PixelMark } from '../../components/site/PixelMark';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { errorStatus } from '../../lib/httpError';
import { OCD_PANEL_DEFAULT_URL } from '../../lib/ocdPanel';
import { problem, Told } from '../../lib/problem';
import { useDocumentMeta } from '../../lib/useDocumentMeta';

const PANEL = new URL((import.meta.env.VITE_OCD_PANEL_URL as string | undefined) || OCD_PANEL_DEFAULT_URL);
const PARTS = ['response_type', 'state', 'code_challenge', 'code_challenge_method'];

/** The panel's address with a one-time code goes only to the panel itself. */
function atPanel(address: string): string {
  const url = URL.canParse(address) ? new URL(address) : null;
  if (url?.protocol !== 'https:' || url.origin !== PANEL.origin || url.username || url.password) throw new Told(t('The panel address is invalid.', 'Die Adresse des Panels stimmt nicht.'));
  return url.href;
}

/**
 * /dashboard/ocd-login: "Sign in with VaultScope" in the OCD panel leads here. The API checks the
 * request, prepares the customer's account in the panel, and answers with the way back to it.
 */
export function OcdLogin() {
  const [query] = useSearchParams();
  const [failed, setFailed] = useState<{ why: string; again: boolean } | null>(null);
  const started = useRef(false);
  useDocumentMeta({ title: `${t('OCD panel', 'OCD-Panel')} — VaultScope` });

  const signIn = async () => {
    setFailed(null);
    const [client_id, redirect_uri] = [query.get('client_id'), query.get('redirect_uri')];
    if (!client_id || !redirect_uri) {
      return setFailed({ why: t('This link is not complete. In the OCD panel, choose “Sign in with VaultScope” again.', 'Dieser Link ist unvollständig. Wählen Sie im OCD-Panel noch einmal „Mit VaultScope anmelden“.'), again: false });
    }
    try {
      const { redirect } = await api.post<{ redirect: string }>('/storefront/sso/ocd/authorize', {
        client_id,
        redirect_uri,
        ...Object.fromEntries(PARTS.flatMap((key) => (query.has(key) ? [[key, query.get(key)]] : []))),
      });
      window.location.replace(atPanel(redirect));
    } catch (e) {
      // Asking again only helps if the question didn't arrive, or the API couldn't answer it.
      const status = errorStatus(e);
      setFailed({ why: problem(e, t('Signing in to the panel didn’t work.', 'Die Anmeldung im Panel hat nicht geklappt.')), again: !(e instanceof Told) && (!status || status >= 500 || status === 429) });
    }
  };
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void signIn();
  });

  return (
    <AccountPage>
      <AuthPanel
        step={failed ? 'failed' : 'opening'}
        mark={<PixelMark picture={failed ? 'broken' : 'open'} busy={!failed} before={<Slabs />} after={<Boxes />} />}
        title={failed ? t('The OCD panel could not be opened', 'Das OCD-Panel konnte nicht geöffnet werden') : t('Opening the OCD panel…', 'Das OCD-Panel wird geöffnet …')}
        text={failed ? failed.why : t('You will be signed in there with your VaultScope account.', 'Sie werden dort mit Ihrem VaultScope-Konto angemeldet.')}
      >
        {failed && (
          <div className="grid gap-2.5">
            {failed.again && <Btn onClick={() => void signIn()}>{t('Try again', 'Erneut versuchen')}</Btn>}
            {/* In this tab: the page has nothing more to say. */}
            <a className={`${failed.again ? 'vs-btn-secondary' : 'vs-btn-primary'} s-btn`} href={PANEL.href}>{failed.again ? t('Go to the OCD panel', 'Zum OCD-Panel') : <span className="s-px">{t('Go to the OCD panel', 'Zum OCD-Panel')}</span>}</a>
            <Btn soft href="/dashboard">{t('Go to your services', 'Zu Ihren Diensten')}</Btn>
          </div>
        )}
      </AuthPanel>
    </AccountPage>
  );
}
