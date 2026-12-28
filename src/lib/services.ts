import { t } from '../i18n/pair';
import { everyMonths, monthsOf } from './order';
import { classifyService, type ServiceKind } from './serviceKind';

/** A service as `GET /storefront/services` lists it. */
export interface Service {
  id: string;
  product_id?: string;
  name?: string | null;
  hostname?: string | null;
  ip?: string | null;
  status: string;
  order_state?: string | null;
  order_state_note?: string | null;
  product_name?: string | null;
  product_category?: string | null;
  product_provider?: string | null;
  /** What the provider calls it, like `pelican-214:45a7b218` for an app or a game server. */
  provider_resource_id?: string | null;
  /** The app or game type that runs on it. */
  app_name?: string | null;
  price?: string | null;
  billing_cycle?: string | null;
  next_due?: string | null;
  created_at?: string;
  cancel_at_period_end?: boolean;
  is_trial?: boolean;
  trial_ends_at?: string | null;
  /** Paused because of an unpaid invoice: paying it starts the service again. */
  waits_for_payment?: boolean;
  quota_gb?: number | null;
  ocd_group_id?: string | null;
  ocd_template_slug?: string | null;
  ocd_target_node_id?: string | null;
  config?: Record<string, any> | null;
  /** What its plan offers, as the catalogue states it. Only with a single service. */
  product_specs?: Record<string, unknown> | null;
}

/** What `GET /storefront/ocd/glances` knows of a running app or game server. */
export interface Glance {
  service_id: string;
  /** Whether it ran when it was last measured, a few minutes ago at most. */
  running: boolean | null;
  measured_at?: string | null;
  /** The last 24 hours, oldest first; 100 is one core. */
  cpu_percent: (number | null)[];
  /** What the plan allows, in the same unit. */
  cpu_limit_percent?: number | null;
  memory_bytes?: number | null;
  memory_limit_bytes?: number | null;
  /** Received and sent in the last 24 hours. */
  traffic_bytes?: number;
  port: number | null;
  srv: string | null;
}

/** `ours`: it is our turn. */
export type Tone = 'ours' | 'ok' | 'busy' | 'wait' | 'warn' | 'off';

type Words = [tone: Tone, en: string, de: string];

const WORDS: Record<string, Words> = {
  running: ['ok', 'Running', 'Läuft'],
  active: ['ok', 'Active', 'Aktiv'],
  stopped: ['off', 'Stopped', 'Gestoppt'],
  offline: ['off', 'Stopped', 'Gestoppt'],
  suspended: ['warn', 'Paused', 'Pausiert'],
  failed: ['warn', 'Failed', 'Fehlgeschlagen'],
  error: ['warn', 'Failed', 'Fehlgeschlagen'],
  install_failed: ['warn', 'Setup failed', 'Einrichtung fehlgeschlagen'],
  terminated: ['off', 'Ended', 'Beendet'],
  cancelled: ['off', 'Cancelled', 'Storniert'],
  pending: ['busy', 'Being set up', 'Wird eingerichtet'],
  provisioning: ['busy', 'Being set up', 'Wird eingerichtet'],
  installing: ['busy', 'Being set up', 'Wird eingerichtet'],
  reinstalling: ['busy', 'Being reinstalled', 'Wird neu installiert'],
  starting: ['busy', 'Starting', 'Startet'],
  stopping: ['busy', 'Stopping', 'Wird gestoppt'],
  restarting: ['busy', 'Restarting', 'Startet neu'],
};

const ORDER: Record<string, Words> = {
  payment_received: ['busy', 'Payment received', 'Zahlung eingegangen'],
  hardware_setup: ['busy', 'Installing the system', 'System wird installiert'],
  action_required: ['warn', 'Details needed', 'Angaben fehlen'],
  details_unpaid: ['warn', 'Waiting for payment', 'Wartet auf Zahlung'],
  cancelled: ['off', 'Cancelled', 'Storniert'],
};

/**
 * How a service is doing, in words. While it is being set up, how far that is. For apps and game
 * servers the API's own status only says that they are paid for; `glance` knows whether they run.
 */
export function serviceState(s: Pick<Service, 'status' | 'order_state' | 'config'>, glance?: Glance): { tone: Tone; text: string } {
  const status = String(s.status || '').toLowerCase();
  const order = String(s.order_state || '').toLowerCase();
  const raw = status.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
  let words: Words = WORDS[status] ?? ['warn', raw || 'Unknown', raw || 'Unbekannt'];
  // With an invoice, the question after the payment was answered, and only its price is still open.
  const unpaid = order === 'action_required' && !!s.config?.order_form?.invoice_id;
  const known = status === 'terminated' ? undefined : ORDER[unpaid ? 'details_unpaid' : order];
  if (known && (words[0] === 'busy' || order === 'action_required')) words = known;
  else if (words[0] === 'ok' && glance?.running === false) words = WORDS.stopped;
  return { tone: words[0], text: t(words[1], words[2]) };
}

export const isRunning = (s: Pick<Service, 'status'>) => serviceState({ status: s.status }).tone === 'ok';
export const isNew = (s: Pick<Service, 'status'>) => ['pending', 'provisioning', 'installing'].includes(String(s.status).toLowerCase());
export const isOver = (s: Pick<Service, 'status'>) => s.status === 'terminated';

/** "OCD Container Starter" -> "Starter": the kind of service is clear from where it stands. */
export const planName = (name?: string | null) => (name ?? '').replace(/^OCD Container\s+/i, '').replace(/^Game Server\s+/i, '').replace(/^SFTP\s*[-–]\s*/i, '').trim();

/**
 * Name and what it is, as a list shows them. An app that was never renamed has the name the API
 * made for it, "OCD Container Starter (ntfy)": then the app's own name says more.
 */
export function describe(s: Service): { name: string; what: string } {
  const { name, app, plan } = parts(s);
  return { name, what: [name === app ? null : app, plan].filter(Boolean).join(', ') };
}

/** The same in its parts: the name, the app or game that runs on it, and the plan. */
export function parts(s: Service): { name: string; app: string | null; plan: string } {
  const made = !s.name || (!!s.ocd_template_slug && s.name.endsWith(`(${s.ocd_template_slug})`)) || (!!s.product_name && s.name === s.product_name);
  const name = made ? s.app_name || (s.product_name ?? s.name) || s.hostname || t('Service', 'Dienst') : s.name!;
  return { name, app: s.app_name ?? null, plan: name === s.product_name ? '' : planName(s.product_name) };
}

/** How often a service is paid: in months, and in words after its price. Dedicated servers can have longer periods. */
export function period(s: Pick<Service, 'billing_cycle' | 'config'>): { months: number; text: string } {
  const c = s.config ?? {};
  const cycle = s.billing_cycle ?? c.billing_cycle ?? c.raw_response?.billingCycle ?? c.raw_response?.billing_cycle;
  const months = monthsOf(cycle);
  return { months, text: everyMonths(months) };
}

export const kindOf = (s: Service): ServiceKind => classifyService(s);
