/** What `GET /storefront/profile` answers. Texts that were never entered are missing or empty. */
export interface Profile {
  id: string;
  username?: string | null;
  name?: string | null;
  email: string;
  phone?: string | null;
  company?: string | null;
  address?: string | null;
  postal_code?: string | null;
  city?: string | null;
  country?: string | null;
  vat_id?: string | null;
  vat_verified?: boolean;
  two_factor_enabled?: boolean;
  /** Missing with an API from before they were counted. */
  recovery_codes_left?: number;
  created_at?: string | null;
}
export const PROFILE = '/storefront/profile';

/** The end of the account's ID, short enough to be read out. CAMOS finds the customer by it. */
export const customerNumber = (id: string) => `VS-${id.replace(/-/g, '').slice(-8).toUpperCase()}`;
