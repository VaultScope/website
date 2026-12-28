import { t } from '../../i18n/pair';
import { SiteMotion } from '../site';
import { usePlans } from '../site/catalog';
import { HardwarePlans } from '../site/HardwarePlans';

/** The public list of servers with its filters. It comes on its own: nothing else here needs its motion. */
export default function Servers({ kind }: { kind: 'dedicated' | 'vps' }) {
  return (
    <SiteMotion>
      <h2 className="sr-only">{t('Available servers', 'Verfügbare Server')}</h2>
      <HardwarePlans kind={kind} {...usePlans(kind)} />
    </SiteMotion>
  );
}
