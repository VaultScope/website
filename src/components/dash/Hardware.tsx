import { useMemo } from 'react';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { normalizeCatalogProduct } from '../../lib/catalog';
import { optionName, partName } from '../../lib/serverParts';
import type { Service } from '../../lib/services';
import { specRows } from '../site/specs';
import { Def, Defs, Panel, Wait } from './index';

interface Chosen {
  group_name?: string;
  label?: string;
}

/** What was chosen with a dedicated server when it was ordered. */
export const chosenOf = (s: Service): Chosen[] => {
  const items = s.config?.quote_line_items;
  return Array.isArray(items) ? items.filter((one) => one?.group_name && one?.label) : [];
};

/** What a dedicated server is made of: what its plan states, then what was chosen with it. The list of services doesn't say, so it may still be on its way. */
export function Hardware({ service: s, loading }: { service: Service; loading?: boolean }) {
  const { t: words, locale } = useLanguage();
  const specs = s.product_specs;
  const rows = useMemo(
    () => (specs ? specRows(normalizeCatalogProduct({ id: s.id, name: s.product_name ?? '', specs } as Parameters<typeof normalizeCatalogProduct>[0]), 'dedicated', words, locale === 'de').filter(([name]) => name !== words.hardware.delivery && name !== words.hardware.location) : []),
    [specs, s.id, s.product_name, words, locale],
  );
  const chosen = chosenOf(s);
  if (!rows.length && loading) return <Panel title="Hardware"><Wait rows={6} /></Panel>;
  if (!rows.length && !chosen.length) return null;
  return (
    <Panel title="Hardware">
      <Defs>
        {rows.map(([name, value]) => <Def key={name} label={name}>{value}</Def>)}
      </Defs>
      {chosen.length > 0 && (
        <>
          <h3 className="d-sub">{t('Chosen by you', 'Von Ihnen gewählt')}</h3>
          <Defs>
            {chosen.map((one, i) => <Def key={i} label={partName(one.group_name!)}>{optionName(one.label)}</Def>)}
          </Defs>
        </>
      )}
    </Panel>
  );
}
