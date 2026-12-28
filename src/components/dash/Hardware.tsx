import { useMemo } from 'react';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { normalizeCatalogProduct } from '../../lib/catalog';
import { isNone, isStandard, optionName, partName } from '../../lib/serverParts';
import type { Service } from '../../lib/services';
import { specRows } from '../site/specs';
import { Def, Defs, Panel, Wait } from './index';

interface Chosen {
  /** The server itself has none. */
  group_id?: number | null;
  group_name?: string;
  group_name_de?: string;
  label?: string;
  label_de?: string;
}
interface Answer {
  label: string;
  label_de?: string;
  shown: string;
  shown_de?: string;
  group?: number;
}

/** The parts of a dedicated server as ordered, without the server itself, what every server has, and "No GPU". */
const partsOf = (s: Service): Chosen[] => (Array.isArray(s.config?.quote_line_items) ? (s.config.quote_line_items as Chosen[]) : []).filter((one) => one?.group_name && one.label && one.group_id !== null && !isNone(one.label) && !isStandard(one.label));

/** What was chosen when the service was ordered: the options of a dedicated server, then the answers to the plan's form. */
export const chosenOf = (s: Service): [name: string, value: string][] => {
  const items = partsOf(s);
  const answers: Answer[] = Array.isArray(s.config?.order_form?.answers) ? s.config.order_form.answers : [];
  return [
    ...items.map((one): [string, string] => [one.group_name_de ? t(one.group_name!, one.group_name_de) : partName(one.group_name!), t(optionName(one.label), optionName(one.label_de || one.label))]),
    ...answers.filter((one) => !one.group && one.shown).map((one): [string, string] => [t(one.label, one.label_de || one.label), t(one.shown, one.shown_de || one.shown)]),
  ];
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
  // What was chosen takes the place of what the plan comes with.
  const own = new Set(chosen.map(([name]) => name.toLowerCase()));
  const labels = partsOf(s).map((one) => one.label!);
  if (labels.some((one) => /^\d+ ?(gbps|gbit)/i.test(one))) own.add(words.hardware.uplink.toLowerCase());
  if (labels.some((one) => /\bram$|\bram\b.*ddr|ddr\d.*\bram\b/i.test(one))) own.add(words.hardware.ram.toLowerCase());
  if (!rows.length && loading) return <Panel title="Hardware"><Wait rows={6} /></Panel>;
  if (!rows.length && !chosen.length) return null;
  return (
    <Panel title="Hardware">
      <Defs>
        {rows.filter(([name]) => !own.has(name.toLowerCase())).map(([name, value]) => <Def key={name} label={name}>{value}</Def>)}
      </Defs>
      {chosen.length > 0 && (
        <>
          <h3 className="d-sub">{t('Chosen by you', 'Von Ihnen gewählt')}</h3>
          <Defs>
            {chosen.map(([name, value], i) => <Def key={i} label={name}>{value}</Def>)}
          </Defs>
        </>
      )}
    </Panel>
  );
}
