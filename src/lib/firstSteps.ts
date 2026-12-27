import { api } from './api';
import { changed, put, useData } from './live';

/** `GET /storefront/first-steps`: what someone who is new has done already. */
export interface FirstSteps {
  /** Missing once it is hidden, or the account is older than a month. */
  account?: { service: boolean; secured: boolean; app: boolean; /** Missing if Discord can't be linked. */ discord?: boolean };
  /** New services, the first of their kind, that the customer may need a hand with. */
  services: string[];
}

export const FIRST_STEPS = '/storefront/first-steps';

export const useFirstSteps = () => useData<FirstSteps>(FIRST_STEPS).data;

/** Hides the steps of the account or of one service, on every device. */
export async function hideSteps(service?: string) {
  put<FirstSteps>(FIRST_STEPS, (old) => (service ? { ...old, services: old.services.filter((id) => id !== service) } : { ...old, account: undefined }));
  try {
    await api.put(service ? `${FIRST_STEPS}/services/${encodeURIComponent(service)}/hidden` : `${FIRST_STEPS}/hidden`);
  } catch (error) {
    changed(FIRST_STEPS);
    throw error;
  }
}
