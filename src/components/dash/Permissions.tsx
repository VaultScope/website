import { useId, type CSSProperties } from 'react';
import { t } from '../../i18n/pair';
import { areas, isRisky, PERIODS, PERMISSIONS, presetOf, presets, type Permission } from '../../lib/apiKeys';
import { day } from '../../lib/format';
import { Fold, Pick, Switch } from '.';

interface Props {
  value: Permission[];
  onChange: (value: Permission[]) => void;
}

/** What a key may do: one of the usual choices, or every permission by itself. */
export function Permissions({ value, onChange }: Props) {
  const name = useId();
  const chosen = presetOf(value);
  return (
    <>
      <div className="d-picks" style={{ '--col': '250px' } as CSSProperties} role="radiogroup" aria-label={t('Permissions', 'Berechtigungen')}>
        {presets().map((p) => <Pick key={p.id} name={name} title={p.name} text={p.text} data-risky={isRisky(p.may) || undefined} checked={p.id === chosen?.id} onChange={() => onChange([...p.may])} />)}
      </div>
      <Fold label={t('Individual permissions', 'Einzelne Berechtigungen')} start={!chosen}><Single value={value} onChange={onChange} /></Fold>
    </>
  );
}

/** Every permission with a switch of its own */
export function Single({ value, onChange }: Props) {
  return (
    <div className="d-may">
      {areas().map((area) => (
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

/** How long it counts, in days. 0 is for good. */
export function Ends({ value, onChange, forever }: { value: number; onChange: (days: number) => void; forever: string }) {
  const id = useId();
  return (
    <div className="s-field">
      <label htmlFor={id}>{t('Expiration', 'Gültig bis')}</label>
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
