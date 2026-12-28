import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Copy, ExternalLink, Globe, Languages, LifeBuoy, Moon, Play, Plus, RotateCw, Search, Sun, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../hooks/useTheme';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { useData } from '../../lib/live';
import { KINDS, orderAddress } from '../../lib/order';
import { power, useGlances, type Power } from '../../lib/power';
import { problem } from '../../lib/problem';
import { managePath, SERVICE_KIND_LABEL } from '../../lib/serviceKind';
import { isNew, isOver, kindOf, parts, type Service } from '../../lib/services';
import { useToast } from '../Toast';
import { Kind } from './index';

export interface QuickPage {
  name: string;
  path: string;
  icon: LucideIcon;
}

interface Entry {
  id: string;
  name: string;
  /** What stands behind the name. */
  note?: string;
  /** Further words it is found by. */
  words?: string;
  icon: ReactNode;
  /** Stands there before anything was typed. */
  first?: boolean;
  run: () => void;
}
interface Part {
  name: string;
  entries: Entry[];
}

/** The start of the name counts more than a word in it, and that more than anything else it is found by. */
function fit(e: Entry, words: string[]): number {
  const name = e.name.toLowerCase();
  const all = `${name} ${e.note ?? ''} ${e.words ?? ''}`.toLowerCase();
  if (!words.every((w) => all.includes(w))) return 0;
  return words.reduce((sum, w) => sum + (name.startsWith(w) ? 4 : name.includes(` ${w}`) ? 3 : name.includes(w) ? 2 : 1), 0);
}

/** Goes to any page, service or domain by a few letters, and does the small things on the way. */
export default function Quick({ pages, onClose }: { pages: QuickPage[]; onClose: () => void }) {
  const { success, error: failed } = useToast();
  const { locale, localePath, switchLocale } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const [at, setAt] = useState(0);
  const { data: all } = useData<Service[]>('/storefront/services');
  const { data: names } = useData<{ domains?: { id: string; domain: string; service_id: string }[] }>('/storefront/ocd/domains');
  const { data: tickets } = useData<{ id: string; subject: string; ticket_number?: string | number; status: string }[]>('/storefront/tickets');
  const mine = useMemo(() => (Array.isArray(all) ? all : []).filter((s) => !isOver(s)), [all]);
  const glances = useGlances(mine.some((s) => s.ocd_template_slug || kindOf(s) === 'vps'));

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  const go = (path: string) => () => {
    onClose();
    navigate(localePath(path));
  };
  const act = (service: string, name: string, action: Power) => () => {
    onClose();
    power(service, action).then(() => success(action === 'start' ? t(`${name} is starting.`, `${name} startet.`) : t(`${name} is restarting.`, `${name} startet neu.`)), (e) => failed(problem(e)));
  };
  const copy = (address: string) => () => {
    onClose();
    void navigator.clipboard?.writeText(address).then(() => success(t('Address copied.', 'Adresse kopiert.')), () => failed(t('The address could not be copied.', 'Die Adresse konnte nicht kopiert werden.')));
  };

  const services: Entry[] = mine.map((s) => {
    const kind = kindOf(s);
    const { name, app } = parts(s);
    return {
      id: s.id,
      name,
      note: [s.hostname, s.ip].find((one) => one && one !== name) ?? '',
      words: [app, SERVICE_KIND_LABEL[kind], s.ip].join(' '),
      icon: <Kind kind={kind} slug={s.ocd_template_slug} />,
      first: true,
      run: go(managePath(kind, s.id)),
    };
  });
  const actions: Entry[] = [
    ...mine.flatMap((s): Entry[] => {
      const kind = kindOf(s);
      const { name } = parts(s);
      const host = isNew(s) ? '' : s.hostname || s.ip || '';
      const glance = glances.get(s.id);
      const powered = s.status === 'running' && !s.ocd_target_node_id && (kind === 'ocd' || kind === 'game' || (kind === 'vps' && !!glance));
      const off = glance?.running === false;
      return [
        ...(powered && off ? [{ id: `${s.id}+start`, name: t(`Start ${name}`, `${name} starten`), icon: <Play />, run: act(s.id, name, 'start') }] : []),
        ...(powered && !off ? [{ id: `${s.id}+restart`, name: t(`Restart ${name}`, `${name} neu starten`), icon: <RotateCw />, run: act(s.id, name, 'restart') }] : []),
        ...(kind === 'ocd' && host && !s.ocd_target_node_id ? [{ id: `${s.id}+open`, name: t(`Open ${name} in browser`, `${name} im Browser öffnen`), icon: <ExternalLink />, run: () => { onClose(); window.open(`https://${host}`, '_blank', 'noopener,noreferrer'); } }] : []),
        ...(host ? [{ id: `${s.id}+copy`, name: t(`Copy address of ${name}`, `Adresse von ${name} kopieren`), icon: <Copy />, run: copy(host) }] : []),
      ];
    }),
    { id: 'new', name: t('New service', 'Neuer Dienst'), words: t('order buy', 'bestellen kaufen'), icon: <Plus />, first: true, run: go('/dashboard/new') },
    ...KINDS.map((k) => ({ id: `new-${k.id}`, name: k.add, words: t('order buy', 'bestellen kaufen'), icon: <Plus />, run: go(orderAddress({ category: k.id })) })),
    { id: 'ask', name: t('New support ticket', 'Neues Support-Ticket'), words: t('help question contact', 'Hilfe Frage Kontakt'), icon: <LifeBuoy />, first: true, run: go('/dashboard/support/new') },
    { id: 'theme', name: isDark ? t('Switch to light mode', 'Zum hellen Design wechseln') : t('Switch to dark mode', 'Zum dunklen Design wechseln'), words: 'theme design', icon: isDark ? <Sun /> : <Moon />, run: () => { onClose(); toggleTheme(); } },
    { id: 'language', name: t('Deutsch', 'English'), words: 'language sprache', icon: <Languages />, run: () => { onClose(); switchLocale(locale === 'de' ? 'en' : 'de'); } },
  ];
  const domains: Entry[] = (names?.domains ?? []).flatMap((d) => {
    const s = mine.find((one) => one.id === d.service_id);
    if (!s || s.hostname === d.domain) return [];
    return [{ id: d.id, name: d.domain, note: parts(s).name, icon: <Globe />, run: go(`${managePath(kindOf(s), s.id)}?tab=domains`) }];
  });
  const written: Entry[] = (Array.isArray(tickets) ? tickets : []).map((k) => ({
    id: k.id,
    name: k.subject,
    note: k.status === 'closed' ? t('Closed', 'Geschlossen') : '',
    words: `ticket ${k.ticket_number ?? ''}`,
    icon: <LifeBuoy />,
    run: go(`/dashboard/support/${k.id}`),
  }));
  const parted: Part[] = [
    { name: t('Services', 'Dienste'), entries: services },
    { name: 'Domains', entries: domains },
    { name: t('Pages', 'Seiten'), entries: pages.map((p) => ({ id: p.path, name: p.name, icon: <p.icon />, first: true, run: go(p.path) })) },
    { name: t('Actions', 'Aktionen'), entries: actions },
    { name: 'Tickets', entries: written },
  ];

  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = parted
    .map((p) => ({
      ...p,
      entries: words.length
        ? p.entries.map((e) => [e, fit(e, words)] as const).filter(([, f]) => f).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([e]) => e)
        : p.entries.filter((e) => e.first).slice(0, 6),
    }))
    .filter((p) => p.entries.length);
  const flat = shown.flatMap((p) => p.entries);
  const now = Math.min(at, flat.length - 1);

  const type = (value: string) => {
    setText(value);
    setAt(0);
    list.current?.scrollTo?.(0, 0);
  };
  const move = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') onClose();
      return;
    }
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      flat[now]?.run();
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step || !flat.length) return;
    e.preventDefault();
    const to = (now + step + flat.length) % flat.length;
    setAt(to);
    document.getElementById(`${id}-${to}`)?.scrollIntoView?.({ block: 'nearest' });
  };

  let n = -1;
  return createPortal(
    <div className="site dash">
      <div className="d-veil d-quick-at" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <div role="dialog" aria-modal="true" aria-label={t('Quick search', 'Schnellsuche')} className="d-dialog d-quick" onKeyDown={move}>
          <div className="d-quick-in">
            <Search aria-hidden="true" />
            <input
              type="text"
              autoFocus
              value={text}
              onChange={(e) => type(e.target.value)}
              placeholder={t('Service, domain, page or action', 'Dienst, Domain, Seite oder Aktion')}
              aria-label={t('Service, domain, page or action', 'Dienst, Domain, Seite oder Aktion')}
              role="combobox"
              aria-expanded="true"
              aria-controls={id}
              aria-activedescendant={now >= 0 ? `${id}-${now}` : undefined}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" tabIndex={-1} onClick={onClose}>{t('Close', 'Schließen')}</button>
          </div>
          <div ref={list} id={id} role="listbox" aria-label={t('Results', 'Ergebnisse')} className="d-quick-list">
            {shown.map((p) => (
              <div key={p.name} role="group" aria-label={p.name}>
                <p aria-hidden="true">{p.name}</p>
                {p.entries.map((e) => {
                  n += 1;
                  const mineAt = n;
                  return (
                    <div key={e.id} id={`${id}-${mineAt}`} role="option" aria-selected={mineAt === now} onPointerMove={() => mineAt !== now && setAt(mineAt)} onClick={e.run}>
                      <span className="d-quick-icon" aria-hidden="true">{e.icon}</span>
                      <span className="d-cut">{e.name}</span>
                      {e.note && <small className="d-cut">{e.note}</small>}
                    </div>
                  );
                })}
              </div>
            ))}
            {!flat.length && <p role="status" className="d-quick-none">{t(`Nothing found for “${text.trim()}”.`, `Nichts gefunden für „${text.trim()}“.`)}</p>}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
