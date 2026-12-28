import { t } from '../i18n/pair';
import { supportMode } from '../lib/supportSession';
import { Btn } from './site';

/** Stands in for something that couldn't be loaded, so an outage never looks like an empty list. */
export function LoadError({
  what,
  one,
  onRetry,
}: {
  /** In the reader's language: "your services" → "Could not load your services." */
  what: string;
  /** It is a single thing. German needs to know. */
  one?: boolean;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="s-band" data-tone="warn">
      <div>
        <h2>{t(`Could not load ${what}.`, `${what[0].toUpperCase()}${what.slice(1)} ${one ? 'konnte' : 'konnten'} nicht geladen werden.`)}</h2>
        <p>{supportMode() ? t('Files, passwords and the like stay closed in a support session. For anything else, try again in a moment.', 'Dateien, Passwörter und Ähnliches bleiben in einer Support-Sitzung verschlossen. Versuchen Sie es sonst gleich noch einmal.') : t('This is a connection or server problem, not an issue with your data. Try again in a moment.', 'Das liegt an der Verbindung oder am Server, nicht an Ihren Daten. Bitte versuchen Sie es gleich noch einmal.')}</p>
      </div>
      {onRetry && (
        <div className="s-btns">
          <Btn soft small onClick={onRetry}>{t('Try again', 'Erneut versuchen')}</Btn>
        </div>
      )}
    </div>
  );
}
