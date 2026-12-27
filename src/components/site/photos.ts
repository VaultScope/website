/**
 * The site's photos, all in the same violet. Three widths each; the browser picks one.
 * Sources and licences are listed in `assets/site/SOURCES.md`.
 */
const FILES = import.meta.glob<string>('../../assets/site/*.webp', { eager: true, query: '?url', import: 'default' });

export type PhotoName = 'aisle' | 'rack' | 'fans' | 'drives' | 'inside' | 'storage' | 'code' | 'cables';

/** Real width of the largest copy; two originals are smaller than 2000px. */
const FULL: Partial<Record<PhotoName, number>> = { code: 1700, cables: 1600 };

export function photo(name: PhotoName) {
  const file = (width: number) => FILES[`../../assets/site/${name}-${width}.webp`];
  return {
    src: file(1400),
    small: file(800),
    srcSet: `${file(800)} 800w, ${file(1400)} 1400w, ${file(2000)} ${FULL[name] ?? 2000}w`,
  };
}
