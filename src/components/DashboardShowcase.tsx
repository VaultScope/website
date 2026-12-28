import { useId, useState } from 'react';
import type { Copy, Showcase } from '../data/dashboardShowcases';
import { useLanguage } from '../i18n';
import { DashShot } from './DashShot';
import { Btn, Section, Seg, Settle, Swap } from './site';

/** What a product looks like in the dashboard, with the text beside it and the way into the example account. Several views become tabs. */
export function DashboardShowcase({ showcase: { title, intro, views } }: { showcase: Showcase }) {
  const { locale } = useLanguage();
  const t = (c: Copy) => c[locale];
  const [active, setActive] = useState(views[0].shot);
  const id = useId();
  const view = views.find((v) => v.shot === active) ?? views[0];
  const tabbed = views.length > 1;

  return (
    <Section
      title={t(title)}
      text={t(intro)}
      aside={tabbed && <Seg label={t(title)} value={view.shot} onChange={setActive} panel={id} items={views.map((v) => [v.shot, t(v.tab)] as const)} />}
    >
      <div id={id} role={tabbed ? 'tabpanel' : undefined} aria-labelledby={tabbed ? `${id}-tab-${view.shot}` : undefined}>
        <Swap id={view.shot} className="s-show">
          <div>
            <h3 className="s-h3">{t(view.title)}</h3>
            <p className="s-dim mt-1 mb-4">{t(view.body)}</p>
            <Btn small soft href={`/dashboard${view.path}${view.path.includes('?') ? '&' : '?'}demo`}>{locale === 'de' ? 'Ohne Konto ausprobieren' : 'Try it without an account'}</Btn>
          </div>
          <Settle className="s-shot"><DashShot name={view.shot} alt={t(view.alt)} /></Settle>
        </Swap>
      </div>
    </Section>
  );
}
