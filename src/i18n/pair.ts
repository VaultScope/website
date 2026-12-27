import type { Locale } from './context';

/**
 * The dashboard's texts stand in both languages where they are used: `t('Stop', 'Stoppen')`. So a
 * page brings only its own texts along, and neither language can be forgotten.
 *
 * `LanguageProvider` sets the language while it renders, before anything inside of it does. The
 * dashboard's layout has the language as its `key`, so a change builds every page anew. Keep `t`
 * out of module constants: they would stay in the language of the first page (use a getter).
 */

let locale: Locale = 'en';

export const speak = (next: Locale) => {
  locale = next;
};
export const language = () => locale;

export const t = <T,>(en: T, de: T): T => (locale === 'de' ? de : en);
