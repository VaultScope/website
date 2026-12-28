import { useId, type CSSProperties } from 'react';
import { t } from '../../i18n/pair';
import { areas, isRisky, PERIODS, partPresets, PERMISSIONS, presets, type Permission } from '../../lib/apiKeys';
import { day } from '../../lib/format';
import { useData } from '../../lib/live';
import { isOver, parts, type Service } from '../../lib/services';
import { Fold, Many, Pick, Switch } from '.';

interface Props {
  value: Permission[];
  onChange: (value: Permission[]) => void;
  /** For single services only. */
  part?: boolean;
}

/** What a key may do: one of the usual choices, or every permission by itself. */
export function Permissions({ value, onChange, part }: Props) {
  const name = useId();
  const all = part ? partPresets() : presets();
  const chosen = all.find((p) => p.may.length === value.length && p.may.every((id) => value.includes(id)));
  return (
    <>
      <div className="d-picks" style={{ '--col': '250px' } as CSSProperties} role="radiogroup" aria-label={t('Permissions', 'Berechtigungen')}>
        {all.map((p) => <Pick key={p.id} name={name} title={p.name} text={p.text} data-risky={isRisky(p.may) || undefined} checked={p.id === chosen?.id} onChange={() => onChange([...p.may])} />)}
      </div>
      <Fold label={t('Individual permissions', 'Einzelne Berechtigungen')} start={!chosen}><Single value={value} onChange={onChange} part={part} /></Fold>
    </>
  );
}

/** Every permission with a switch of its own */
export function Single({ value, onChange, part }: Props) {
  return (
    <div className="d-may">
      {areas(part).map((area) => (
        <fieldset key={area.name}>
          <legend>{area.name}</legend>
          {area.permissions.map((p) => (
            <Switch key={p.id} checked={value.includes(p.id)} onChange={(on) => onChange(PERMISSIONS.filter((it) => (it === p.id ? on : value.includes(it))))} label={p.name} text={p.text} risky={isRisky([p.id])} />
          ))}
        </fieldset>
      ))}
    </div>
  );
}

/** What a key counts for: `null` is the whole account, otherwise ids such as `service:…` and `group:…`. */
export type Only = string[] | null;
export const toReach = (only: Only) => only && { services: of(only, 'service'), groups: of(only, 'group') };
const of = (only: string[], kind: string) => only.filter((id) => id.startsWith(`${kind}:`)).map((id) => id.slice(kind.length + 1));

/** Whether it counts for the whole account, or for some services and groups. */
export function Reach({ value, onChange }: { value: Only; onChange: (value: Only) => void }) {
  const { data } = useData<Service[]>('/storefront/services');
  const { data: groups } = useData<{ id: string; name: string }[]>('/storefront/ocd/groups');
  const services = (Array.isArray(data) ? data : []).filter((s) => !isOver(s));
  const label = t('Access to', 'Zugriff auf');
  return (
    <div className="s-field">
      <span>{label}</span>
      <div className="d-switcher whole" role="group" aria-label={label}>
        <button type="button" aria-pressed={!value} onClick={() => onChange(null)}>{t('Whole account', 'Ganzes Konto')}</button>
        <button type="button" aria-pressed={!!value} onClick={() => onChange(value ?? [])}>{t('Selected services', 'Einzelne Dienste')}</button>
      </div>
      {value && (
        <div className="d-reach">
          {!!groups?.length && <Many label={t('Groups', 'Gruppen')} value={value} onChange={onChange} items={groups.map((g) => [`group:${g.id}`, g.name] as const)} />}
          <Many label={t('Services', 'Dienste')} value={value} onChange={onChange} items={services.map((s) => [`service:${s.id}`, parts(s).name] as const)} />
          {!!groups?.length && <p className="d-help">{t('With a group, apps you add to it later are included.', 'Bei einer Gruppe gehören auch Apps dazu, die Sie später hinzufügen.')}</p>}
        </div>
      )}
    </div>
  );
}

/** Whether it may do what has consequences only after a yes in the dashboard. */
export function AskFirst({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="d-asked">
      <Switch checked={value} onChange={onChange} label={t('Ask me first', 'Erst nachfragen')} text={t('Deleting, cancelling, reinstalling, ordering and paying then need your confirmation in the dashboard.', 'Löschen, Kündigen, Neuinstallieren, Bestellen und Bezahlen brauchen dann Ihre Bestätigung im Dashboard.')} />
    </div>
  );
}

/** How long it counts, in days. 0 is for good. */
export function Ends({ value, onChange, forever }: { value: number; onChange: (days: number) => void; forever: string }) {
  const id = useId();
  return (
    <div className="s-field">
      <label htmlFor={id}>{t('Expiry', 'Gültig bis')}</label>
      <select id={id} className="vs-input w-full" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {PERIODS.map((days) => (
          <option key={days} value={days}>
            {days ? t(`${day(Date.now() + days * 86_400_000)} (${days === 365 ? '1 year' : `${days} days`})`, `${day(Date.now() + days * 86_400_000)} (${days === 365 ? '1 Jahr' : `${days} Tage`})`) : forever}
          </option>
        ))}
      </select>
    </div>
  );
}
