import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../i18n';

export interface SeoHeadProps {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  author?: string;
  noIndex?: boolean;
  /** The content exists only in English, so the German URL names the English one as the original. */
  singleLocale?: boolean;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

const DEFAULT_TITLE = 'VaultScope — Infrastructure and Software, Engineered Together';
const DEFAULT_DESCRIPTION =
  'VaultScope builds and operates European cloud infrastructure, dedicated servers, encrypted SFTP storage, One-Click Deploy (OCD), and open-source software in Germany.';
const DEFAULT_IMAGE = 'https://vaultscope.de/og-image.png';
const DOMAIN = 'https://vaultscope.de';
const DYNAMIC_IMAGE_FALLBACK_PREFIXES = ['/dashboard', '/admin', '/auth', '/login', '/register', '/checkout', '/verify'];

function normalizeLocalizedPaths(rawPath: string, locale: 'en' | 'de') {
  const clean = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const enPath =
    clean === '/de'
      ? '/'
      : clean.startsWith('/de/')
        ? clean.slice(3)
        : clean;
  const dePath = enPath === '/' ? '/de' : `/de${enPath}`;
  const canonicalPath = locale === 'de' ? dePath : enPath;

  return {
    enUrl: `${DOMAIN}${enPath === '/' ? '/' : enPath}`,
    deUrl: `${DOMAIN}${dePath}`,
    canonicalPath: canonicalPath === '/' ? '/' : canonicalPath.replace(/\/+$/, ''),
    canonicalUrl: `${DOMAIN}${canonicalPath === '/' ? '' : canonicalPath}` || `${DOMAIN}/`,
  };
}

function resolveDefaultSeoImage(canonicalPath: string, noIndex: boolean): string {
  if (noIndex) return DEFAULT_IMAGE;
  if (canonicalPath === '/') return `${DOMAIN}/seo/home.png`;
  if (DYNAMIC_IMAGE_FALLBACK_PREFIXES.some((prefix) => canonicalPath.startsWith(prefix) || canonicalPath.startsWith(`/de${prefix}`))) {
    return DEFAULT_IMAGE;
  }
  const safeSegments = canonicalPath
    .replace(/^\/+/, '')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..')
    .map((seg) => seg.replace(/[^a-zA-Z0-9._-]/g, '-'));
  return safeSegments.length > 0 ? `${DOMAIN}/seo/${safeSegments.join('/')}.png` : DEFAULT_IMAGE;
}

export const SeoHead: React.FC<SeoHeadProps> = ({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image,
  type = 'website',
  publishedTime,
  author,
  noIndex = false,
  singleLocale = false,
  jsonLd,
}) => {
  const location = useLocation();
  const { locale } = useLanguage();
  const { isDark } = useTheme();
  const themeColor = isDark ? '#000000' : '#FFFFFF';
  const rawPath = path ?? location.pathname;
  const contentLocale = singleLocale ? 'en' : locale;
  const { enUrl, deUrl, canonicalPath, canonicalUrl } = normalizeLocalizedPaths(rawPath, contentLocale);

  const fullTitle = title
    ? title.includes('VaultScope')
      ? title
      : `${title} — VaultScope`
    : DEFAULT_TITLE;

  const selectedImage = image ?? resolveDefaultSeoImage(canonicalPath, noIndex);
  const fullImageUrl = selectedImage.startsWith('http')
    ? selectedImage
    : `${DOMAIN}${selectedImage.startsWith('/') ? '' : '/'}${selectedImage}`;

  const jsonLdSerialized = jsonLd ? JSON.stringify(Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : '';

  useEffect(() => {
    if (!jsonLdSerialized || typeof document === 'undefined') return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-vs-seo-jsonld', 'true');
    script.textContent = jsonLdSerialized;
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [jsonLdSerialized]);

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      {!noIndex && !singleLocale && (
        <>
          <link rel="alternate" hrefLang="en" href={enUrl} />
          <link rel="alternate" hrefLang="de" href={deUrl} />
          <link rel="alternate" hrefLang="x-default" href={enUrl} />
        </>
      )}
      {noIndex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow" />
      )}

      <meta name="theme-color" content={themeColor} />
      <meta name="msapplication-TileColor" content={themeColor} />

      <meta property="og:site_name" content="VaultScope" />
      <meta property="og:type" content={type} />
      <meta property="og:locale" content={contentLocale === 'de' ? 'de_DE' : 'en_US'} />
      {!singleLocale && <meta property="og:locale:alternate" content={locale === 'de' ? 'en_US' : 'de_DE'} />}
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={fullImageUrl} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="675" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@vaultscope" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={fullImageUrl} />

      {type === 'article' && publishedTime && (
        <meta property="article:published_time" content={publishedTime} />
      )}
      {type === 'article' && author && (
        <meta property="article:author" content={author} />
      )}
    </Helmet>
  );
};
