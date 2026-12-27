import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'react-router-dom';
import '../components/landing/landing.css';
import { PRODUCTS, useLanding, type ProductId } from '../components/landing/data';
import { Hero } from '../components/landing/Hero';
import { goTo, useSmoothScroll } from '../components/landing/motion';
import { Products } from '../components/landing/Products';
import { Rest } from '../components/landing/Sections';
import { SeoHead } from '../components/SeoHead';
import { useLanguage } from '../i18n';

const isProduct = (id: string): id is ProductId => (PRODUCTS as readonly string[]).includes(id);

export const Home = () => {
  const { seo, faq } = useLanguage().t.home;
  const landing = useLanding();
  const { hash, key } = useLocation();
  useSmoothScroll();

  // The product shown below the stairs, and the side it comes in from.
  const [{ current, side }, setShown] = useState<{ current: ProductId; side: 1 | -1 }>({ current: 'apps', side: 1 });
  const show = useCallback(
    (id: ProductId) => setShown((last) => (last.current === id ? last : { current: id, side: PRODUCTS.indexOf(id) > PRODUCTS.indexOf(last.current) ? 1 : -1 })),
    [],
  );
  const select = useCallback(
    (id: ProductId) => {
      flushSync(() => show(id));
      goTo(id, 'nearest');
    },
    [show],
  );

  // Links such as `/#catalog` ("Pricing" in the footer) or `/#apps` lead to a part of this page.
  useEffect(() => {
    const id = hash.slice(1);
    if (!id) return;
    if (isProduct(id)) show(id);
    const frame = requestAnimationFrame(() => goTo(id));
    return () => cancelAnimationFrame(frame);
  }, [hash, key, show]);

  return (
    <div className="lp">
      <SeoHead
        title={seo.title}
        description={seo.description}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'VaultScope',
            url: 'https://vaultscope.de',
            logo: 'https://vaultscope.de/logos/vaultscope-lockup-dark.png',
            email: 'administration@vaultscope.de',
            slogan: "Beyond Today. Built For What's Next.",
            address: { '@type': 'PostalAddress', addressCountry: 'DE' },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faq.topics.flatMap((topic) => topic.items).map(([question, answer]) => ({
              '@type': 'Question',
              name: question,
              acceptedAnswer: { '@type': 'Answer', text: answer },
            })),
          },
        ]}
      />
      <Hero landing={landing} current={current} onSelect={select} />
      <Products landing={landing} current={current} side={side} onSelect={select} />
      <Rest />
    </div>
  );
};
