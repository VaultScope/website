import { t } from '../i18n/pair';

/** What kind of product a customer service is. Decides its list, icon and management page. */
export type ServiceKind = 'vps' | 'dedicated' | 'ocd' | 'game' | 'storage' | 'unknown';

/** What each kind is called in lists and forms. */
export const SERVICE_KIND_LABEL: Record<ServiceKind, string> = {
  vps: 'Cloud VPS',
  get dedicated() { return t('Dedicated server', 'Dedizierter Server'); },
  get ocd() { return t('OCD app', 'OCD-App'); },
  get game() { return t('Game server', 'Gameserver'); },
  get storage() { return t('SFTP storage', 'SFTP-Speicher'); },
  get unknown() { return t('Other', 'Sonstiges'); },
};

interface ServiceLike {
  id?: string;
  name?: string | null;
  hostname?: string | null;
  product_category?: string | null;
  product_provider?: string | null;
  config?: Record<string, unknown> | null;
}

interface ProductLike {
  category?: string | null;
  provider?: string | null;
}

const DEDICATED_CATEGORIES = new Set(['ds', 'dedicated', 'dedicated servers', 'bare-metal']);
const DEDICATED_PROVIDERS = new Set(['reliablesite', 'hetzner_robot', 'vaultscope_dedicated']);
const STORAGE_CATEGORIES = new Set(['sftp', 'storage']);
const OCD_CATEGORIES = new Set(['odp', 'ocd']);
const GAME_CATEGORIES = new Set(['gameserver', 'game', 'games']);
const VPS_CATEGORIES = new Set(['vps', 'cloud']);

/**
 * Classifies a service from its product category and provider. The API sends these with each
 * service (`product_category`, `product_provider`); a catalog product is only a fallback for
 * older API versions. Returns 'unknown' rather than guessing, so a failed lookup never lists,
 * say, a dedicated server as a VPS.
 */
export function classifyService(service: ServiceLike, product?: ProductLike | null): ServiceKind {
  const category = String(service.product_category ?? product?.category ?? '').toLowerCase().trim();
  const provider = String(service.product_provider ?? product?.provider ?? '').toLowerCase().trim();

  if (STORAGE_CATEGORIES.has(category) || provider === 'sftpgo') return 'storage';
  if (DEDICATED_CATEGORIES.has(category) || DEDICATED_PROVIDERS.has(provider)) return 'dedicated';
  // Game servers run on the OCD engine too, so check them before OCD apps.
  if (GAME_CATEGORIES.has(category)) return 'game';
  if (OCD_CATEGORIES.has(category) || provider === 'pelican' || provider === 'ocd_engine') return 'ocd';
  if (VPS_CATEGORIES.has(category) || provider === 'hetzner_cloud') return 'vps';
  if (!category && !provider && service.config && typeof service.config.storage_gb !== 'undefined') return 'storage';
  return 'unknown';
}

/** Dashboard page that manages a service of this kind. */
export function managePath(kind: ServiceKind, serviceId: string): string {
  switch (kind) {
    case 'storage':
      return `/dashboard/sftp/${serviceId}`;
    case 'dedicated':
      return `/dashboard/ds/${serviceId}`;
    case 'ocd':
      return `/dashboard/odp/${serviceId}`;
    case 'game':
      return `/dashboard/games/${serviceId}`;
    case 'vps':
      return `/dashboard/vps/${serviceId}`;
    default:
      return '/dashboard/billing';
  }
}
