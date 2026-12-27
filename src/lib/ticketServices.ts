import { t } from '../i18n/pair';
import type { CustomSelectOption } from '../components/Shared';
import { classifyService, SERVICE_KIND_LABEL, type ServiceKind } from './serviceKind';

/** A service as the ticket form needs it (from GET /storefront/services). */
export interface ServiceSummary {
  id: string;
  name?: string | null;
  hostname?: string | null;
  status?: string;
  product_category?: string | null;
  product_provider?: string | null;
}

const KIND_ORDER: ServiceKind[] = ['vps', 'dedicated', 'ocd', 'game', 'storage', 'unknown'];

/** The ticket form's service choices: none first, then every live service grouped by kind. */
export function serviceOptions(services: ServiceSummary[]): CustomSelectOption[] {
  const live = services
    .filter((s) => s.status !== 'terminated')
    .map((s) => ({ s, kind: classifyService(s) }))
    .sort(
      (a, b) =>
        KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
        (a.s.name || a.s.hostname || '').localeCompare(b.s.name || b.s.hostname || ''),
    );
  return [
    { value: '', label: t('No particular service', 'Kein bestimmter Dienst'), description: t('A general question', 'Allgemeine Frage') },
    ...live.map(({ s, kind }) => {
      const title = s.name || s.hostname || `${t('Service', 'Dienst')} ${s.id.slice(0, 8)}`;
      const host = s.hostname && s.hostname !== title ? `, ${s.hostname}` : '';
      return { value: s.id, label: title, description: `${SERVICE_KIND_LABEL[kind]}${host}` };
    }),
  ];
}
