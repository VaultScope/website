import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Cog, KeyRound, Layers, LifeBuoy, ReceiptText, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { None, Page, Tabs, Wait } from '../../components/dash';
import { Finder } from '../../components/dash/Finder';
import { LoadError } from '../../components/LoadError';
import { Btn, Search, To } from '../../components/site';
import { useToast } from '../../components/Toast';
import { t } from '../../i18n/pair';
import { ACTIVITY, actionsFor, say, type Answer, type Area, type Entry } from '../../lib/activity';
import { clock, longDay, num, time } from '../../lib/format';
import { load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { managePath } from '../../lib/serviceKind';
import { describe, isOver, kindOf, type Service } from '../../lib/services';

const AREAS: { id: Area; name: string; icon: LucideIcon }[] = [
  { id: 'services', get name() { return t('Services', 'Dienste'); }, icon: Layers },
  { id: 'billing', get name() { return t('Billing', 'Abrechnung'); }, icon: ReceiptText },
  { id: 'support', name: 'Support', icon: LifeBuoy },
  { id: 'security', get name() { return t('Security', 'Sicherheit'); }, icon: ShieldCheck },
  { id: 'account', get name() { return t('Account', 'Konto'); }, icon: UserRound },
];

const HOUR = 3_600_000;
/** How far back, in hours. */
const PERIODS: [id: string, hours: number, en: string, de: string][] = [
  ['day', 24, 'Last 24 hours', 'Letzte 24 Stunden'],
  ['week', 24 * 7, 'Last 7 days', 'Letzte 7 Tage'],
  ['month', 24 * 30, 'Last 30 days', 'Letzte 30 Tage'],
];
/** The first moment of a day in a date field, by the reader's clock. */
const midnight = (field: string, later = 0) => {
  const [y, m, d] = field.split('-').map(Number);
  const at = new Date(y, m - 1, d + later);
  return field && !Number.isNaN(at.getTime()) ? at.toISOString() : null;
};

/** Everything that was done with the account. The filters stand in the address, so they can be linked to. */
export function Activity() {
  const { error: failed } = useToast();
  const [query, setQuery] = useSearchParams();
  const [words, setWords] = useState(query.get('q') ?? '');
  const area = AREAS.find((a) => a.id === query.get('area'))?.id;
  const [service, period, from, to, q] = ['service', 'period', 'from', 'to', 'q'].map((key) => query.get(key) ?? '');
  const { data: all } = useData<Service[]>('/storefront/services');

  const choose = (now: Record<string, string>) =>
    setQuery(
      (old) => {
        const next = new URLSearchParams(old);
        for (const [key, value] of Object.entries(now)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );

  // The API is asked once the typing pauses.
  useEffect(() => {
    if (words.trim() === q) return;
    const timer = window.setTimeout(() => choose({ q: words.trim() }), 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, q]);

  const path = useMemo(() => {
    const ask = new URLSearchParams();
    if (area) ask.set('area', area);
    if (service) ask.set('service', service);
    const hours = PERIODS.find(([id]) => id === period)?.[1];
    // To the full minute, so that the same choice is the same question for a while.
    const start = hours ? new Date(Math.floor(Date.now() / 60_000) * 60_000 - hours * HOUR).toISOString() : period === 'dates' && midnight(from);
    const end = period === 'dates' && midnight(to, 1);
    if (start) ask.set('from', start);
    if (end) ask.set('to', end);
    if (q) {
      ask.set('search', q);
      ask.set('search_actions', q.split(/\s+/).map((word) => actionsFor(word).join()).join(';'));
    }
    return `${ACTIVITY}${ask.size ? `&${ask}` : ''}`;
  }, [area, service, period, from, to, q]);

  const { data, error, loading, reload } = useData<Answer>(path);
  // What was found before stays until the next answer is there.
  const [shown, setShown] = useState<{ path: string; answer: Answer } | null>(null);
  if (data && (shown?.path !== path || shown.answer !== data)) setShown({ path, answer: data });
  const answer = data ?? shown?.answer;

  const [older, setOlder] = useState<{ path: string; items: Entry[]; page: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const further = older?.path === path ? older : { path, items: [], page: 1 };
  const more = async () => {
    setBusy(true);
    try {
      const page = further.page + 1;
      const next = await load<Answer>(path.replace('page=1&', `page=${page}&`));
      setOlder({ path, items: [...further.items, ...next.items], page });
    } catch (e) {
      failed(problem(e, t('Older entries could not be loaded.', 'Ältere Einträge konnten nicht geladen werden.')));
    } finally {
      setBusy(false);
    }
  };

  // Something new pushes the rest down a page, so an entry can come twice.
  const entries = [...new Map([...(answer?.items ?? []), ...(data ? further.items : [])].map((e) => [e.id, e])).values()];
  const days = byDay(entries);
  const filtered = !!(area || service || period || q);
  const counts = new Map((answer?.areas ?? []).map((a) => [a.area, a.count]));
  const everything = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const total = area ? counts.get(area) ?? 0 : everything;

  const services = (Array.isArray(all) ? all : []).map((s) => ({ id: s.id, name: describe(s).name, over: isOver(s) })).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Page
      title={t('Activity', 'Aktivitäten')}
      text={t('What you, your API keys and our support team have done in this account, and what ran automatically.', 'Was Sie, Ihre API-Schlüssel und unser Support in diesem Konto ausgeführt haben und was automatisch lief.')}
      side={<Search label={t('Search', 'Suchen')} value={words} onChange={setWords} clear={t('Clear search', 'Suche zurücksetzen')} />}
    >
      <div className="d-tools">
        <Tabs
          label={t('Area', 'Bereich')}
          value={area ?? 'all'}
          onChange={(id) => choose({ area: id === 'all' ? '' : id })}
          items={[
            { id: 'all' as Area | 'all', name: t('All', 'Alle'), count: answer ? everything : undefined },
            ...AREAS.map((a) => ({ id: a.id, name: a.name, count: answer ? counts.get(a.id) ?? 0 : undefined })),
          ]}
        />
        <div className="d-filters">
          {services.length > 0 && (
            <Finder
              label={t('Service', 'Dienst')}
              value={service}
              onChange={(id) => choose({ service: id })}
              items={[{ id: '', name: t('All services', 'Alle Dienste') }, ...services.filter((s) => !s.over), ...services.filter((s) => s.over).map((s) => ({ ...s, group: t('Ended', 'Beendet') }))]}
            />
          )}
          <select className="vs-input" aria-label={t('Period', 'Zeitraum')} value={period} onChange={(e) => choose({ period: e.target.value, from: '', to: '' })}>
            <option value="">{t('Any time', 'Gesamter Zeitraum')}</option>
            {PERIODS.map(([id, , en, de]) => <option key={id} value={id}>{t(en, de)}</option>)}
            <option value="dates">{t('From … to …', 'Von … bis …')}</option>
          </select>
          {period === 'dates' && (
            <span className="d-span">
              <input type="date" className="vs-input" aria-label={t('From', 'Von')} value={from} max={to || undefined} onChange={(e) => choose({ from: e.target.value })} />
              –
              <input type="date" className="vs-input" aria-label={t('To', 'Bis')} value={to} min={from || undefined} onChange={(e) => choose({ to: e.target.value })} />
            </span>
          )}
        </div>
      </div>

      {error && !data ? (
        <LoadError what={t('your activity', 'Ihre Aktivitäten')} onRetry={reload} />
      ) : !answer ? (
        <Wait rows={8} height={44} what={t('Loading your activity', 'Ihre Aktivitäten werden geladen')} />
      ) : !entries.length ? (
        <None
          title={t('Nothing found', 'Nichts gefunden')}
          act={filtered && <Btn soft onClick={() => { setWords(''); setQuery({}, { replace: true }); }}>{t('Remove all filters', 'Alle Filter entfernen')}</Btn>}
        >
          {q ? t(`Nothing here matches “${q}”.`, `Zu „${q}“ gibt es hier keinen Eintrag.`) : t('Nothing happened during this period.', 'In dieser Zeit ist hier nichts passiert.')}
        </None>
      ) : (
        <div className="d-panel d-days" data-old={loading || undefined}>
          {days.map(([day, lines]) => (
            <section key={day} aria-label={day}>
              <h2>{day}</h2>
              <ol>{alike(lines).map((same) => <Line key={same[same.length - 1].id} entries={same} services={all} />)}</ol>
            </section>
          ))}
          <div className="d-more">
            {data && entries.length < total && <Btn soft onClick={more} disabled={busy}>{busy ? t('Loading…', 'Wird geladen …') : t('Show older entries', 'Ältere Einträge anzeigen')}</Btn>}
            <p className="s-dim" role="status">{entries.length < total ? t(`${num(entries.length)} of ${num(total)} entries`, `${num(entries.length)} von ${num(total)} Einträgen`) : t(`${num(total)} ${total === 1 ? 'entry' : 'entries'}`, `${num(total)} ${total === 1 ? 'Eintrag' : 'Einträge'}`)}</p>
          </div>
        </div>
      )}
    </Page>
  );
}

/** The same thing several times in a row is one line, which opens to show each time. */
function Line({ entries, services }: { entries: Entry[]; services?: Service[] }) {
  const [open, setOpen] = useState(false);
  const [entry] = entries;
  const Icon = AREAS.find((a) => a.id === entry.area)?.icon ?? UserRound;
  const service = Array.isArray(services) ? services.find((s) => s.id === entry.service_id) : undefined;
  return (
    <li>
      <time dateTime={entry.created_at} title={time(entry.created_at)}>{clock(entry.created_at)}</time>
      <Icon aria-hidden="true" />
      <div>
        <p>
          {say(entry).map((piece, i) =>
            typeof piece === 'string' ? piece : service && !isOver(service) ? <To key={i} href={managePath(kindOf(service), service.id)} className="s-quiet">{piece.service}</To> : <b key={i}>{piece.service}</b>,
          )}
          {entries.length > 1 && (
            <button type="button" className="d-times" aria-expanded={open} onClick={() => setOpen(!open)}>
              {t(`${entries.length} times`, `${entries.length}-mal`)}
              <ChevronDown aria-hidden="true" />
            </button>
          )}
        </p>
        <Who entry={entry} />
        {open && <ul>{entries.map((e) => <li key={e.id}><time dateTime={e.created_at}>{clock(e.created_at)}</time></li>)}</ul>}
      </div>
    </li>
  );
}

function Who({ entry: e }: { entry: Entry }) {
  if (e.actor === 'support' || e.by_support) return <small><LifeBuoy aria-hidden="true" />{t('VaultScope support', 'VaultScope-Support')}</small>;
  if (e.actor === 'system') return <small><Cog aria-hidden="true" />{t('Automatic', 'Automatisch')}</small>;
  if (e.actor === 'api_key' || e.api_key) return <small title={t('API key', 'API-Schlüssel')}><KeyRound aria-hidden="true" /><span>{e.api_key ?? t('Deleted API key', 'Gelöschter API-Schlüssel')}</span></small>;
  return <small className="you"><UserRound aria-hidden="true" />{t('You', 'Sie')}</small>;
}

/** Neighbours that say the same and were done by the same. */
export function alike(entries: Entry[]): Entry[][] {
  const groups: Entry[][] = [];
  let before = '';
  for (const e of entries) {
    const what = JSON.stringify([say(e), e.service_id, e.actor, e.api_key, e.by_support]);
    if (what === before) groups[groups.length - 1].push(e);
    else groups.push([e]);
    before = what;
  }
  return groups;
}

/** Entries by the day they happened on, in the order they came. */
function byDay(entries: Entry[]): [string, Entry[]][] {
  const days = new Map<string, Entry[]>();
  for (const e of entries) {
    const day = longDay(e.created_at);
    const lines = days.get(day);
    if (lines) lines.push(e);
    else days.set(day, [e]);
  }
  return [...days];
}
