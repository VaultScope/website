import { None, Page, Tabs, Wait } from '../../components/dash';
import { NoticeBox } from '../../components/dash/Notices';
import { useTab } from '../../components/dash/Views';
import { LoadError } from '../../components/LoadError';
import { useToast } from '../../components/Toast';
import { t } from '../../i18n/pair';
import { day, time } from '../../lib/format';
import { useData } from '../../lib/live';
import { NOTICES, setHidden, type Notice } from '../../lib/notices';
import { problem } from '../../lib/problem';
import { Alerts } from './Alerts';

/** What our team tells customers, and the messages they get about their own services. */
export function Notifications() {
  const [tab, go] = useTab(['news', 'alerts'] as const);
  return (
    <Page title={t('Notifications', 'Mitteilungen')}>
      <div className="d-tools">
        <Tabs label={t('Notifications', 'Mitteilungen')} panel="view" value={tab} onChange={go} items={[{ id: 'news', name: t('News', 'Neuigkeiten') }, { id: 'alerts', name: t('Alerts', 'Warnungen') }]} />
      </div>
      <div id="view" role="tabpanel" aria-labelledby={`view-tab-${tab}`}>{tab === 'alerts' ? <Alerts /> : <News />}</div>
    </Page>
  );
}

/** All notices of our team: those that apply now, and those of the last 90 days. */
function News() {
  const { error: failed } = useToast();
  const { data, error, loading, reload } = useData<Notice[]>(NOTICES);
  const all = Array.isArray(data) ? data : [];
  const current = all.filter((n) => n.current);
  const over = all.filter((n) => !n.current);
  const support = localStorage.getItem('vs_impersonating') === 'true';

  const when = (n: Notice) =>
    !n.current ? t(`${day(n.starts_at)}, ended ${time(n.ends_at)}`, `${day(n.starts_at)}, beendet um ${time(n.ends_at)}`)
    : n.ends_at ? t(`${day(n.starts_at)}, until ${time(n.ends_at)}`, `${day(n.starts_at)}, bis ${time(n.ends_at)}`)
    : day(n.starts_at);
  const change = (n: Notice) => setHidden(n, !n.hidden).catch((e) => failed(problem(e, t('That could not be saved.', 'Das konnte nicht gespeichert werden.'))));

  return (
    <>
      {loading ? (
        <Wait rows={3} height={72} what={t('Loading your notifications', 'Ihre Mitteilungen werden geladen')} />
      ) : error && !data ? (
        <LoadError what={t('your notifications', 'Ihre Mitteilungen')} onRetry={reload} />
      ) : !all.length ? (
        <None title={t('No notifications', 'Keine Mitteilungen')}>{t('Planned maintenance and news about your services appear here.', 'Geplante Wartungen und Neuigkeiten zu Ihren Diensten erscheinen hier.')}</None>
      ) : (
        <>
          {current.length > 0 && (
            <div className="d-notices">
              {current.map((n) => (
                <NoticeBox key={n.id} notice={n} meta={when(n)}>
                  {!support && <button type="button" className="d-never" onClick={() => change(n)}>{n.hidden ? t('Show at the top of every page', 'Oben auf jeder Seite anzeigen') : t('Only show here', 'Nur hier anzeigen')}</button>}
                </NoticeBox>
              ))}
            </div>
          )}
          {over.length > 0 && (
            <>
              <h2 className="s-h2 d-past">{t('Earlier', 'Frühere Mitteilungen')}</h2>
              <div className="d-notices">{over.map((n) => <NoticeBox key={n.id} notice={{ ...n, color: 'gray' }} meta={when(n)} />)}</div>
            </>
          )}
        </>
      )}
    </>
  );
}
