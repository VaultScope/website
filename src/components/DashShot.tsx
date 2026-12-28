import { useLanguage } from '../i18n';

/** Pictures of the customer dashboard with the example account: `<name>-<language>-<theme>[-phone].webp`. */
const FILES = import.meta.glob<string>('../assets/dashboard/*.webp', { eager: true, query: '?url', import: 'default' });

export type ShotName = 'overview' | 'vps' | 'dedicated' | 'apps' | 'app' | 'domains' | 'move' | 'game' | 'console' | 'storage';

/** One page of the dashboard, in the reader's language and theme. Phones get the picture of a phone. */
export function DashShot({ name, alt }: { name: ShotName; alt: string }) {
  const { locale } = useLanguage();
  return (['dark', 'light'] as const).map((theme) => {
    const file = (phone = '') => FILES[`../assets/dashboard/${name}-${locale}-${theme}${phone}.webp`];
    return (
      <picture key={theme} data-theme-only={theme}>
        <source media="(max-width: 639px)" srcSet={file('-phone')} width={780} height={1280} />
        <img src={file()} width={1500} height={name === 'overview' ? 833 : 948} alt={alt} loading="lazy" decoding="async" />
      </picture>
    );
  });
}
