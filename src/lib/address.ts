import { language, t } from '../i18n/pair';

/** The countries of the European Union. Accounts are only for these. */
export const EU_CODES = ['AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK'];

/** A country in the reader's language, by its code. */
export function countryName(code?: string | null): string {
  try {
    return (code && new Intl.DisplayNames([language()], { type: 'region' }).of(code.toUpperCase())) || '';
  } catch {
    return code ?? '';
  }
}

/** The countries of the EU, in the reader's alphabet. */
export function countries(): { code: string; name: string }[] {
  return EU_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, language()));
}

/** What is wrong with a postal code, or nothing. */
export function postalCodeProblem(country: string, code: string): string | undefined {
  const it = code.trim();
  if (country === 'DE' && !/^[0-9]{5}$/.test(it)) return t('5 digits, like 10115.', '5 Ziffern, wie 10115.');
  if (country === 'AT' && !/^[0-9]{4}$/.test(it)) return t('4 digits, like 1010.', '4 Ziffern, wie 1010.');
}

export const cleanVatId = (id: string) => id.replace(/\s+/g, '').toUpperCase();

/** What is wrong with a VAT ID, or nothing. An empty one is fine. */
export function vatIdProblem(country: string, id: string): string | undefined {
  const it = cleanVatId(id);
  if (!it) return;
  if (country === 'DE' && !/^DE[0-9]{9}$/.test(it)) return t('A German VAT ID is DE followed by 9 digits, such as DE123456789.', 'Eine deutsche USt-IdNr. besteht aus DE und 9 Ziffern, zum Beispiel DE123456789.');
  if (!/^[A-Z]{2}[A-Z0-9]{2,15}$/.test(it)) return t('A VAT ID starts with the country code, such as ATU12345678.', 'Eine USt-IdNr. beginnt mit dem Ländercode, zum Beispiel ATU12345678.');
}
