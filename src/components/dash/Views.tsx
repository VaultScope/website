import { ChartNoAxesCombined, Table2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { t } from '../../i18n/pair';
import { Tabs } from './index';

/** Which part of a page is open. It stands in the address (`?tab=`), so a link leads right there; the first one needs none. */
export function useTab<T extends string>(all: readonly T[]): [T, (to: T) => void] {
  const [query, setQuery] = useSearchParams();
  const tab = all.find((one) => one === query.get('tab')) ?? all[0];
  const go = (to: T) =>
    setQuery((q) => {
      if (to === all[0]) q.delete('tab');
      else q.set('tab', to);
      // The open folder or file belongs to the tab with the files.
      q.delete('dir');
      q.delete('file');
      return q;
    }, { replace: true });
  return [tab, go];
}

/** The parts of a service's page, and at the right what belongs to the open one. */
export function Views<T extends string>({ tab, go, items, side, children }: { tab: T; go: (to: T) => void; items: { id: T; name: string }[]; side?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="d-tools">
        <Tabs<T> label={t('Sections of this service', 'Bereiche dieses Dienstes')} panel="view" value={tab} onChange={go} items={items} />
        {side}
      </div>
      <div id="view" role="tabpanel" aria-labelledby={`view-tab-${tab}`}>{children}</div>
    </>
  );
}

/** Over which time the charts go, and whether they are charts or a table. */
export function Period<R extends string>({ value, onChange, items, table, onTable }: { value: R; onChange: (range: R) => void; items: [R, string][]; table: boolean; onTable: (table: boolean) => void }) {
  const other = table ? t('Show as charts', 'Als Diagramme anzeigen') : t('Show as a table', 'Als Tabelle anzeigen');
  return (
    <div className="d-acts">
      <div className="d-switcher" role="group" aria-label={t('Period', 'Zeitraum')}>
        {items.map(([id, name]) => <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>{name}</button>)}
      </div>
      <button type="button" className="s-icon" aria-pressed={table} onClick={() => onTable(!table)} aria-label={other} title={other}>
        {table ? <ChartNoAxesCombined aria-hidden="true" /> : <Table2 aria-hidden="true" />}
      </button>
    </div>
  );
}
