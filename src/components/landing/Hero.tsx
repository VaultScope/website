import { useState, type CSSProperties } from 'react';
import { useLanguage } from '../../i18n';
import { LocaleLink } from '../../i18n/LocaleLink';
import { GROUPS, LINE, PRODUCTS, priceLabel, type Landing, type ProductId } from './data';
import { goTo, useGlider } from './motion';
import { Photo } from './parts';

/**
 * Measured so that the letters of the headline span the stairs below it exactly, from edge to edge:
 * its size as a share of the content width, on one line and with one sentence per line (small
 * screens), and the blank that the first letter brings along on its left.
 */
const FIT = {
  en: { '--fit': 0.0779, '--fit-small': 0.1553, '--bearing': '0.08em' },
  de: { '--fit': 0.0575, '--fit-small': 0.102, '--bearing': '0.062em' },
};

interface HeroProps {
  landing: Landing;
  current: ProductId;
  onSelect: (id: ProductId) => void;
}

/**
 * The page's one idea in one picture: violet is what the customer runs, the rack photo is what
 * VaultScope runs, and every product draws the line at a different height.
 */
export function Hero(props: HeroProps) {
  const { t, locale } = useLanguage();
  const { hero } = t.home;
  return (
    <section className="lp-hero">
      <Photo eager />
      <div className="lp-hero-top">
        <h1 style={FIT[locale] as CSSProperties}>
          <span>{hero.yours}</span> <span>{hero.ours}</span>
        </h1>
        <p>{hero.intro}</p>
        <div className="lp-actions">
          <a
            href="#catalog"
            className="lp-btn"
            onClick={(e) => {
              e.preventDefault();
              goTo('catalog');
            }}
          >
            {hero.plans}
          </a>
          <LocaleLink to="/company/contact/" className="lp-btn lp-btn--ghost">
            {hero.contact}
          </LocaleLink>
        </div>
      </div>
      <Stairs {...props} />
    </section>
  );
}

/** Columns of the stairs: 1 is the page margin, 2 to 7 the products, 8 the margin again. */
const STEPS = PRODUCTS.map((id, i) => ({ k: LINE[id], from: i ? i + 2 : 1, to: i === PRODUCTS.length - 1 ? 9 : i + 3 }));

/**
 * Six products side by side, sorted by category. Only one spells out who runs what: the one under the pointer or in
 * focus, otherwise the chosen one. The white line moves along with it.
 */
function Stairs({ landing, current, onSelect }: HeroProps) {
  const { t, locale } = useLanguage();
  const { line, products, buy } = t.home;
  const [near, setNear] = useState<ProductId | null>(null);
  const shown = near ?? current;
  const ref = useGlider<HTMLDivElement>(current);
  return (
    <div
      ref={ref}
      className="lp-stairs"
      style={{ '--at': PRODUCTS.indexOf(shown), '--k': LINE[shown] } as CSSProperties}
      onPointerLeave={() => setNear(null)}
    >
      {STEPS.map(({ k, from, to }, i) => (
        <div key={from} className="lp-step" style={{ gridColumn: `${from} / ${to}`, gridRow: `1 / ${k + 3}`, '--i': i } as CSSProperties} />
      ))}
      <span className="lp-glide" />
      <span className="lp-line" />
      {GROUPS.map((ids, g) => (
        <div key={line.groups[g]} role="group" aria-labelledby={`products-${g}`}>
          <span id={`products-${g}`} className="lp-group" style={{ gridColumn: `${PRODUCTS.indexOf(ids[0]) + 2} / span ${ids.length}` }}>
            {line.groups[g]}
          </span>
          {ids.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === current}
              aria-controls="catalog"
              data-on={id === current ? '' : undefined}
              data-shown={id === shown ? '' : undefined}
              style={{ gridColumn: PRODUCTS.indexOf(id) + 2 }}
              onPointerEnter={() => setNear(id)}
              onFocus={() => setNear(id)}
              onBlur={() => setNear(null)}
              onClick={() => onSelect(id)}
            >
              <span className="lp-stairs-name">
                <strong>{products[id].short}</strong> <span>{priceLabel(landing, id, buy, locale === 'de')}</span>
              </span>
              <span className="lp-stairs-yours" style={{ gridRow: `2 / ${LINE[id] + 2}` }}>
                <strong>{line.yours}</strong> {products[id].yours}
              </span>
              <span className="lp-stairs-ours" style={{ gridRow: `${LINE[id] + 2} / -1` }}>
                <strong>{line.ours}</strong> {products[id].ours}
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
