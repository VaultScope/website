import { sanitizeSafeUrl } from './auth';

export const OCD_PANEL_DEFAULT_URL = 'https://ocd.vaultscope.de';

/**
 * "View in OCD": the OCD panel's VaultScope sign-in. Signed-in panel sessions go straight to
 * the panel; otherwise the panel sends the customer through VaultScope's login (with 2FA)
 * and back, already signed in.
 */
export function ocdPanelLoginUrl(panelUrl?: string | null): string {
  const base = sanitizeSafeUrl(panelUrl ?? undefined, false, ['https:', 'http:']) || OCD_PANEL_DEFAULT_URL;
  // The API gives the address of the server's own page there; the sign-in stands at the panel's root.
  return `${base.replace(/\/server\/[^/]*\/?$/, '').replace(/\/+$/, '')}/auth/oauth/redirect/authentik`;
}
