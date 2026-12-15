export interface OrderStateDisplay {
  value: string;
  label: string;
  /** Label without the explanation in brackets, for tight spots such as a table cell. */
  shortLabel: string;
  /** How the state reads at a glance: done, under way, needs the customer, or over. */
  tone: 'ok' | 'busy' | 'warn' | 'off';
  badgeClass: string;
}

export function getOrderStateDisplay(state?: string | null): OrderStateDisplay {
  const normalized = (state || 'active').trim().toLowerCase();
  switch (normalized) {
    case 'payment_received':
      return {
        value: 'payment_received',
        label: 'Payment Received',
        shortLabel: 'Payment Received',
        tone: 'busy',
        badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-400 border border-sky-500/30',
      };
    case 'provisioning':
      return {
        value: 'provisioning',
        label: 'Provisioning (up to 7 business days)',
        shortLabel: 'Provisioning',
        tone: 'busy',
        badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-400 border border-amber-500/30',
      };
    case 'hardware_setup':
      return {
        value: 'hardware_setup',
        label: 'Hardware Setup & OS Install',
        shortLabel: 'Hardware Setup & OS Install',
        tone: 'busy',
        badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border border-indigo-500/30',
      };
    case 'active':
      return {
        value: 'active',
        label: 'Active / Ready',
        shortLabel: 'Active / Ready',
        tone: 'ok',
        badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
      };
    case 'action_required':
      return {
        value: 'action_required',
        label: 'Action Required',
        shortLabel: 'Action Required',
        tone: 'warn',
        badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border border-orange-500/30',
      };
    case 'cancelled':
      return {
        value: 'cancelled',
        label: 'Cancelled',
        shortLabel: 'Cancelled',
        tone: 'off',
        badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30',
      };
    default:
      return {
        value: normalized,
        label: normalized.replace(/_/g, ' '),
        shortLabel: normalized.replace(/_/g, ' '),
        tone: 'off',
        badgeClass: 'bg-[var(--bg-subtle)] text-[var(--fg-muted)] border border-[var(--line)]',
      };
  }
}
