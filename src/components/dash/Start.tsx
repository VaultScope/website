import type { CSSProperties } from 'react';
import { t } from '../../i18n/pair';
import { euro } from '../../lib/format';
import { matchesProductCategory, type ProductCategoryFilter } from '../../lib/catalog';
import { useData } from '../../lib/live';
import { KINDS, orderAddress } from '../../lib/order';
import { To } from '../site';
import { Kind } from './index';

export interface Product {
  id: string;
  name: string;
  category?: string;
  provider?: string;
  price?: string | number;
  hidden?: boolean;
  stock?: number | null;
  specs?: Record<string, any> | null;
  [more: string]: any;
}

/** Plans that can be ordered now, cheapest first. */
export const plansFor = (catalog: Product[], filter: ProductCategoryFilter) =>
  catalog
    .filter((p) => !p.hidden && p.stock !== 0 && matchesProductCategory({ ...p, category: p.category?.toLowerCase() } as never, filter))
    .sort((a, b) => Number(a.price ?? 0) - Number(b.price ?? 0));

/** The first question of an order: what should run? A kind without plans is left out. */
export function StartChoices() {
  const { data } = useData<Product[]>('/storefront/catalog');
  const list = KINDS.map((type) => ({ ...type, plans: data ? plansFor(data, type.filter) : null })).filter((type) => type.plans?.length !== 0);
  return (
    <div className="d-picks d-start" style={{ '--col': '340px' } as CSSProperties}>
      {list.map((type) => (
        <article key={type.id} className="d-pick icon">
          <Kind kind={type.kind} big />
          <span>
            <h2 className="s-h3"><To href={orderAddress({ category: type.id })} className="d-over">{type.one}</To></h2>
            {type.plans?.[0] && <small className="whitespace-nowrap">{t('from', 'ab')} {euro(type.plans[0].price)}</small>}
          </span>
          <small>{type.text}</small>
        </article>
      ))}
    </div>
  );
}
