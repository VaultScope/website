import { useId, useState } from 'react';
import { Button } from './Shared';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';

type Status = 'idle' | 'loading' | 'success' | 'error' | 'unconfigured';

const LISTMONK_URL =
  (import.meta.env.VITE_LISTMONK_URL as string | undefined) || 'https://sub.vaultscope.de';
const LISTMONK_LIST_UUID =
  (import.meta.env.VITE_LISTMONK_LIST_UUID as string | undefined) ||
  '75f4bf59-4f9b-41ea-b636-7d4bdb062041';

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
  const [status, setStatus] = useState<Status>(
    !LISTMONK_URL || !LISTMONK_LIST_UUID ? 'unconfigured' : 'idle',
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [name, setName] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'loading' || status === 'success') return;

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    if (!trimmedEmail || !trimmedName) return;

    setStatus('loading');
    setErrorMsg('');

    try {
      const endpoint = '/api/listmonk/api/public/subscription';

      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          name: trimmedName,
          list_uuids: [LISTMONK_LIST_UUID],
        }),
      });

      if (res.ok) {
        setStatus('success');
        setEmail('');
        setName('');
      } else {
        const body = await res.json().catch(() => ({}));
        setErrorMsg(body?.message ?? t.waitlistForm.errorGeneric);
        setStatus('error');
      }
    } catch {
      setErrorMsg(t.waitlistForm.errorNetwork);
      setStatus('error');
    }
  };

  if (status === 'unconfigured') {
    return (
      <div className="w-full">
        <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[var(--line)]">
          <p className="text-[13px] font-medium text-[var(--fg-secondary)]">
            {t.waitlistForm.label}
          </p>
          <span className="font-mono text-[13px] text-[var(--fg-secondary)]">
            info@vaultscope.de
          </span>
        </div>
        <p className="text-sm text-[var(--fg-secondary)] leading-relaxed mb-5">
          {isDe
            ? 'Für Vorab-Kontingente, individuelle Hardware-Anfragen oder Status-Updates zu unseren Servern und unserer Software kontaktieren Sie unser Engineering-Team direkt.'
            : 'For priority capacity allocation, custom hardware configurations, or release notifications across our servers and software, contact our engineering team directly.'}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <LocaleLink to="/company/contact/">
            <Button variant="primary" size="md">
              {t.common.contact}
            </Button>
          </LocaleLink>
          <a
            href="mailto:info@vaultscope.de?subject=VaultScope%20Allocation%20Inquiry"
            className="vs-btn-secondary h-10 min-h-[40px] px-4 text-sm"
          >
            info@vaultscope.de
          </a>
        </div>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="w-full py-2" role="status" aria-live="polite">
        <p className="text-[13px] font-semibold text-[var(--ok)] mb-1.5">
          {t.waitlistForm.subscribedLabel}
        </p>
        <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
          {t.waitlistForm.successMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
          <div className="sm:col-span-5">
            <label
              htmlFor={nameId}
              className="block text-[13px] font-medium text-[var(--fg)] mb-1.5"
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
          <div className="sm:col-span-7">
            <label
              htmlFor={emailId}
              className="block text-[13px] font-medium text-[var(--fg)] mb-1.5"
            >
              {isDe ? 'E-Mail' : 'Email'}
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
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
                className="vs-input sm:flex-1 disabled:opacity-50"
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={status === 'loading'}
                className="shrink-0 px-6"
              >
                {status === 'loading' ? t.waitlistForm.sending : t.waitlistForm.notifyMe}
              </Button>
            </div>
          </div>
        </div>
      </form>

      {status === 'error' && (
        <p role="alert" aria-live="polite" className="mt-2.5 text-[13px] text-[var(--err)]">
          {errorMsg}
        </p>
      )}

      <p className="mt-3.5 text-[13px] text-[var(--fg-secondary)]">
        {t.waitlistForm.disclaimer}{' '}
        <LocaleLink to="/legal/privacy/" className="vs-link underline decoration-current/40">
          {t.nav.privacyPolicy}
        </LocaleLink>
      </p>
    </div>
  );
};
