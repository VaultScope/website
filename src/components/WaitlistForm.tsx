import { useId, useState } from 'react';
import { Button } from './Shared';
import { useLanguage } from '../i18n';
import { NewsletterError, subscribe } from '../lib/newsletter';
import { LocaleLink } from '../i18n/LocaleLink';

type Status = 'idle' | 'loading' | 'success' | 'confirm' | 'error';

export const WaitlistForm = (_props: {
  variant?: string;
  className?: string;
  productSlug?: string;
} = {}) => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';
  const idPrefix = useId();
  const nameId = `${idPrefix}-name`;
  const emailId = `${idPrefix}-email`;

  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [name, setName] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'loading') return;

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    if (!trimmedEmail || !trimmedName) return;

    setStatus('loading');
    setErrorMsg('');

    try {
      const { confirm } = await subscribe(trimmedName, trimmedEmail);
      setStatus(confirm ? 'confirm' : 'success');
      setEmail('');
      setName('');
    } catch (err) {
      setErrorMsg(err instanceof NewsletterError ? err.message || t.waitlistForm.errorGeneric : t.waitlistForm.errorNetwork);
      setStatus('error');
    }
  };

  if (status === 'success' || status === 'confirm') {
    return (
      <div className="w-full py-2" role="status" aria-live="polite">
        <p className="text-[15px] font-semibold text-[var(--ok)] mb-1.5">
          {status === 'confirm' ? t.waitlistForm.subscribedLabel : t.waitlistForm.doneLabel}
        </p>
        <p className="text-[15px] text-[var(--fg-secondary)] leading-relaxed">
          {status === 'confirm' ? t.waitlistForm.successMessage : t.waitlistForm.doneMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full @container">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 @lg:grid-cols-12 gap-3.5 items-end">
          <div className="@lg:col-span-5">
            <label
              htmlFor={nameId}
              className="block text-[15px] font-medium text-[var(--fg)] mb-1.5"
            >
              {isDe ? 'Name' : 'Name'}
            </label>
            <input
              id={nameId}
              name="name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (status === 'error') setStatus('idle');
              }}
              placeholder={isDe ? 'Alex Meyer' : 'Alex Meyer'}
              disabled={status === 'loading'}
              className="vs-input disabled:opacity-50"
            />
          </div>
          <div className="@lg:col-span-7">
            <label
              htmlFor={emailId}
              className="block text-[15px] font-medium text-[var(--fg)] mb-1.5"
            >
              {isDe ? 'E-Mail' : 'Email'}
            </label>
            <div className="flex flex-col @lg:flex-row gap-2.5">
              <input
                id={emailId}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === 'error') setStatus('idle');
                }}
                placeholder={isDe ? 'alex@beispiel.de' : 'alex@example.com'}
                disabled={status === 'loading'}
                className="vs-input @lg:flex-1 disabled:opacity-50"
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={status === 'loading'}
                className="s-btn shrink-0 !min-h-[48px]"
              >
                <span className="s-px">{status === 'loading' ? t.waitlistForm.sending : t.waitlistForm.notifyMe}</span>
              </Button>
            </div>
          </div>
        </div>
      </form>

      {status === 'error' && (
        <p role="alert" aria-live="polite" className="mt-2.5 text-[15px] text-[var(--err)]">
          {errorMsg}
        </p>
      )}

      <p className="mt-3.5 text-[15px] text-[var(--fg-secondary)]">
        {t.waitlistForm.disclaimer}{' '}
        <LocaleLink to="/legal/privacy/" className="vs-link underline decoration-current/40">
          {t.nav.privacyPolicy}
        </LocaleLink>
      </p>
    </div>
  );
};
