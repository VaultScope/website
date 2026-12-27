import { useRef, useState, type ReactNode } from 'react';
import { useLanguage } from '../../i18n';
import type { CatalogProduct } from '../../lib/catalog';
import { fill, serverBuilds, serverSpec, type Plans } from './catalog';
import { hardware, matches, NO_FILTER, stated } from './hardware';
import { HardwareFilters } from './HardwareFilters';
import { Btn, Notice } from './index';
import { PlanList } from './products';
import { useSmoothHeightOn } from './smooth';
import { specRows } from './specs';

/** Dedicated servers and VPS plans: every row opens its full specs, and the list can be filtered by them. */

type Kind = 'dedicated' | 'vps';

/** What a row's "Specs" button opens. */
function Specs({ plan, kind }: { plan: CatalogProduct; kind: Kind }) {
  const { t, locale } = useLanguage();
  return (
    <dl className="s-spec">
      {specRows(plan, kind, t, locale === 'de').map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface RowsProps extends Plans {
  empty?: string;
  none?: ReactNode;
  note?: ReactNode;
}

/** Live dedicated servers, every build once. `limit` leaves out what is sold out and shows only the first few. */
export function ServerRows({ limit, plans, ...rest }: RowsProps & { limit?: number }) {
  const { dedicated } = useLanguage().t.home;
  const builds = serverBuilds(plans).map((s) => s.plan);
  return (
    <PlanList
      {...rest}
      plans={limit ? builds.filter((p) => p.inStock).slice(0, limit) : builds}
      cols="1.5fr 1fr 1fr"
      action={dedicated.configure}
      specs={(plan) => <Specs plan={plan} kind="dedicated" />}
    >
      {(plan) => {
        const spec = serverSpec(plan);
        return (
          <>
            <h3>
              {spec.cpu === '—' ? plan.name.trim() : spec.cpu}
              <small>{[spec.gpu, spec.location, plan.inStock && (plan.preorder ? dedicated.preorder : dedicated.ready)].filter(Boolean).join(', ')}</small>
            </h3>
            <span>{spec.memory !== '—' && fill(dedicated.memory, { size: spec.memory })}</span>
            <span>{spec.disks !== '—' && spec.disks}</span>
          </>
        );
      }}
    </PlanList>
  );
}

function VpsRows(props: RowsProps) {
  const { dedicated } = useLanguage().t.home;
  return (
    <PlanList {...props} cols="1.3fr 1fr 1fr 1fr" action={dedicated.configure} specs={(plan) => <Specs plan={plan} kind="vps" />}>
      {(plan) => (
        <>
          <h3>
            {plan.name.trim()}
            <small>{serverSpec(plan).location}</small>
          </h3>
          <span>{stated(plan.cpu)}</span>
          <span>{stated(plan.ram)}</span>
          <span>{stated(plan.storage)}</span>
        </>
      )}
    </PlanList>
  );
}

/** The whole list of a product page: filters, then the plans that match. `soon` stands in for a list that is still empty. */
export function HardwarePlans({ kind, soon, ...source }: Plans & { kind: Kind; soon?: ReactNode }) {
  const text = useLanguage().t.hardware;
  const [filter, setFilter] = useState(NO_FILTER);
  const plans = kind === 'dedicated' ? serverBuilds(source.plans).map((s) => s.plan) : source.plans;
  const all = plans.map(hardware);
  const shown = plans.filter((_, i) => matches(all[i], filter));
  const none = !plans.length && !source.loading && !source.failed;
  const List = kind === 'dedicated' ? ServerRows : VpsRows;
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // Only for another choice of servers. Opening the specs of one has its own movement.
  useSmoothHeightOn(`${none} ${source.loading} ${shown.map((plan) => plan.id)}`, box, content);
  // The button vanishes, and the servers come back in its place.
  const reset = () => {
    setFilter(NO_FILTER);
    content.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <HardwareFilters kind={kind} all={all} shown={shown.length} status={none ? text.nothing : ''} filter={filter} setFilter={setFilter} />
      <div ref={box} className="s-lines">
        <div ref={content} tabIndex={-1} className="outline-none">
          {none && soon ? soon : (
            <List
              {...source}
              plans={shown}
              none={plans.length > 0 && <Notice text={text.none}><Btn small soft onClick={reset}>{text.reset}</Btn></Notice>}
              note={shown.some((plan) => plan.specs.raw.configurable_options === true) && <p className="s-note">{text.base}</p>}
            />
          )}
        </div>
      </div>
    </>
  );
}
