import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Check,
  AlertTriangle,
  Copy,
  User,
  Building2,
  ShieldCheck,
  ShieldAlert,
  Pencil,
  CalendarDays,
} from 'lucide-react';
import { api } from '../../../lib/api';
import { getStoredUsername, setStoredUsername } from '../../../lib/quickNav';
import { CARD, INPUT, Field, FormField, GroupTitle, Notice, PageIntro, type Msg } from './ui';

function initialsOf(name: string, fallback: string) {
  const source = name.trim() || fallback.trim();
  if (!source) return '?';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

/** /dashboard/profile: who you are and the details printed on invoices. */
export function ProfileAccount() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<Msg | null>(null);
  const [form, setForm] = useState({
    username: '',
    name: '',
    phone: '',
    company: '',
    address: '',
    city: '',
    country: '',
    vat_id: '',
  });
  const [verifyingVat, setVerifyingVat] = useState(false);
  const [vatResult, setVatResult] = useState<{
    valid: boolean;
    company_name?: string;
    company_address?: string;
  } | null>(null);
  const [idCopied, setIdCopied] = useState(false);

  useEffect(() => {
    api
      .get('/storefront/profile')
      .then((data: any) => {
        setProfile(data);
        if (data) {
          const uname = data.username || getStoredUsername() || '';
          if (data.username) {
            setStoredUsername(data.username);
          }
          setForm({
            username: uname,
            name: data.name || '',
            phone: data.phone || '',
            company: data.company || '',
            address: data.address || '',
            city: data.city || '',
            country: data.country || '',
            vat_id: data.vat_id || '',
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg(null);
    try {
      const updated: any = await api.put('/storefront/profile', form);
      const nextProfile = updated ? { ...updated, username: updated.username ?? form.username } : { ...profile, ...form };
      setProfile(nextProfile);
      if (form.username.trim()) {
        setStoredUsername(form.username.trim());
      }
      setEditing(false);
      setSaveMsg({ type: 'ok', text: 'Profile updated.' });
    } catch (e: any) {
      setSaveMsg({ type: 'err', text: e.message || 'Failed to save profile' });
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyVat = async () => {
    if (!form.vat_id.trim()) return;
    setVerifyingVat(true);
    setVatResult(null);
    try {
      const res: any = await api.post('/storefront/profile/verify-vat', {
        vat_id: form.vat_id.trim(),
      });
      setVatResult(res);
      if (res?.valid && res.company_name && !form.company) {
        setForm((prev) => ({ ...prev, company: res.company_name }));
      }
    } catch (e: any) {
      setSaveMsg({ type: 'err', text: e.message || 'VAT validation failed' });
    } finally {
      setVerifyingVat(false);
    }
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(String(profile?.id ?? ''));
      setIdCopied(true);
      window.setTimeout(() => setIdCopied(false), 1500);
    } catch {
      setIdCopied(false);
    }
  };

  if (loading) {
    return <div className={`${CARD} p-12 text-center text-sm text-[var(--fg-muted)] font-mono`}>Loading profile...</div>;
  }

  if (!profile) {
    return <div className={`${CARD} p-12 text-center text-sm text-[var(--err)]`}>Failed to load profile.</div>;
  }

  const displayedUsername = profile.username || form.username || getStoredUsername() || '-';
  const mfaOn = Boolean(profile.two_factor_enabled);
  const joined = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : null;

  return (
    <div className="space-y-8">
      <PageIntro title="Account" description="Your identity, contact details and the business information printed on invoices." />

      {/* Identity header */}
      <div className={`${CARD} relative overflow-hidden`}>
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent-bright)] to-transparent opacity-60"
        />
        <div className="p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <div
              aria-hidden="true"
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shrink-0 flex items-center justify-center text-lg font-semibold tracking-wide text-[var(--brand-fg)] bg-[var(--brand)] ring-1 ring-[var(--accent-border)]"
            >
              {initialsOf(profile.name || '', displayedUsername === '-' ? profile.email || '' : displayedUsername)}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="text-lg font-semibold tracking-tight text-[var(--fg)] truncate">
                {profile.name || displayedUsername}
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm text-[var(--fg-muted)] min-w-0">
                {profile.email}
                {profile.email_verified && (
                  <BadgeCheck className="w-4 h-4 text-[var(--ok)] shrink-0" aria-label="Email verified" />
                )}
              </span>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Link
                  to="/dashboard/profile/mfa"
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono uppercase tracking-wide border transition-colors ${
                    mfaOn
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-[var(--ok)] hover:bg-emerald-500/20'
                      : 'border-amber-500/30 bg-amber-500/10 text-[var(--warn)] hover:bg-amber-500/20'
                  }`}
                >
                  {mfaOn ? <ShieldCheck className="w-3 h-3" aria-hidden="true" /> : <ShieldAlert className="w-3 h-3" aria-hidden="true" />}
                  {mfaOn ? '2FA on' : '2FA off'}
                </Link>
                {joined && (
                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono uppercase tracking-wide border border-[var(--line-strong)] text-[var(--fg-muted)]">
                    <CalendarDays className="w-3 h-3" aria-hidden="true" />
                    Joined {joined}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="sm:text-right shrink-0 space-y-1 pt-4 sm:pt-0 border-t sm:border-t-0 border-[var(--line)]">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-faint)]">Customer ID</div>
            <button
              type="button"
              onClick={copyId}
              className="group inline-flex items-center gap-1.5 rounded-md px-2 py-1 -mx-2 text-xs font-mono text-[var(--fg-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] transition-colors cursor-pointer"
              aria-label="Copy customer ID"
            >
              <span className="break-all text-left">{profile.id}</span>
              {idCopied ? (
                <Check className="w-3 h-3 text-[var(--ok)] shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="w-3 h-3 shrink-0 opacity-60 group-hover:opacity-100" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {saveMsg && <Notice msg={saveMsg} />}

      {/* Account information */}
      <div className={CARD}>
        <div className="flex items-center justify-between gap-4 px-6 sm:px-7 py-4 border-b border-[var(--line)]">
          <div className="space-y-0.5">
            <h3 className="text-sm font-semibold text-[var(--fg)]">Account Information</h3>
            <p className="text-[11px] text-[var(--fg-faint)]">
              {editing ? 'Editing. Your email address can only be changed by support.' : 'Used for login, invoices and support.'}
            </p>
          </div>
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className="vs-btn-secondary shrink-0">
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              Edit
            </button>
          )}
        </div>

        {!editing ? (
          <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-y md:divide-y-0 divide-[var(--line)]">
            <div className="p-6 sm:p-7 space-y-5">
              <GroupTitle icon={User}>Personal</GroupTitle>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                <Field label="Username" mono>{displayedUsername}</Field>
                <Field label="Full Name">{profile.name || '-'}</Field>
                <div className="sm:col-span-2 min-w-0">
                  <dt className="text-[11px] text-[var(--fg-faint)] mb-1">Email Address</dt>
                  <dd className="text-sm text-[var(--fg)] break-all">{profile.email}</dd>
                </div>
                <Field label="Phone" mono>{profile.phone || '-'}</Field>
              </dl>
            </div>
            <div className="p-6 sm:p-7 space-y-5">
              <GroupTitle icon={Building2}>Business &amp; address</GroupTitle>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                <Field label="Organization">{profile.company || '-'}</Field>
                <Field label="VAT ID" mono>{profile.vat_id || '-'}</Field>
                <Field label="Address">{[profile.address, profile.city].filter(Boolean).join(', ') || '-'}</Field>
                <Field label="Country" mono>{profile.country || '-'}</Field>
              </dl>
            </div>
          </div>
        ) : (
          <form
            id="profile-form"
            onSubmit={(e) => {
              e.preventDefault();
              void handleSave();
            }}
            className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-y md:divide-y-0 divide-[var(--line)]"
          >
            <fieldset className="p-6 sm:p-7 space-y-4 min-w-0">
              <legend className="sr-only">Personal</legend>
              <GroupTitle icon={User}>Personal</GroupTitle>
              <FormField id="profile-username" label="Username (Forum & Login)">
                <input
                  id="profile-username"
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="e.g. lsteiner"
                  className={`${INPUT} font-mono`}
                />
              </FormField>
              <FormField id="profile-name" label="Full Name">
                <input
                  id="profile-name"
                  type="text"
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={INPUT}
                />
              </FormField>
              <FormField id="profile-phone" label="Phone">
                <input
                  id="profile-phone"
                  type="text"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className={`${INPUT} font-mono`}
                />
              </FormField>
            </fieldset>

            <fieldset className="p-6 sm:p-7 space-y-4 min-w-0">
              <legend className="sr-only">Business and address</legend>
              <GroupTitle icon={Building2}>Business &amp; address</GroupTitle>
              <FormField id="profile-company" label="Company">
                <input
                  id="profile-company"
                  type="text"
                  autoComplete="organization"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  className={INPUT}
                />
              </FormField>
              <div className="min-w-0">
                <label htmlFor="profile-vat-id" className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">
                  EU VAT ID (VIES)
                </label>
                <div className="flex gap-2">
                  <input
                    id="profile-vat-id"
                    type="text"
                    value={form.vat_id}
                    onChange={(e) => setForm({ ...form, vat_id: e.target.value })}
                    placeholder="DE123456789"
                    className={`${INPUT} font-mono flex-1 min-w-0`}
                  />
                  <button
                    type="button"
                    onClick={handleVerifyVat}
                    disabled={verifyingVat}
                    className="vs-btn-secondary h-10 shrink-0 disabled:opacity-50"
                  >
                    {verifyingVat ? '...' : 'Verify'}
                  </button>
                </div>
                {vatResult && (
                  <div
                    className={`mt-1.5 text-[11px] font-mono flex items-center gap-1 ${
                      vatResult.valid ? 'text-[var(--ok)]' : 'text-[var(--err)]'
                    }`}
                  >
                    {vatResult.valid ? <Check className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                    {vatResult.valid ? `Verified: ${vatResult.company_name || 'Valid EU VAT'}` : 'Invalid VAT number'}
                  </div>
                )}
              </div>
              <FormField id="profile-address" label="Street Address">
                <input
                  id="profile-address"
                  type="text"
                  autoComplete="street-address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className={INPUT}
                />
              </FormField>
              <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-3">
                <FormField id="profile-city" label="City">
                  <input
                    id="profile-city"
                    type="text"
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className={INPUT}
                  />
                </FormField>
                <FormField id="profile-country" label="Country">
                  <input
                    id="profile-country"
                    type="text"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    placeholder="DE"
                    className={`${INPUT} font-mono uppercase`}
                  />
                </FormField>
              </div>
            </fieldset>
          </form>
        )}

        {editing ? (
          <div className="flex items-center justify-end gap-2 px-6 sm:px-7 py-3.5 border-t border-[var(--line)] bg-[var(--bg-input)] rounded-b-xl">
            <button type="button" onClick={() => setEditing(false)} className="vs-btn-secondary">
              Cancel
            </button>
            <button type="submit" form="profile-form" disabled={saving} className="vs-btn-primary disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        ) : (
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 px-6 sm:px-7 py-4 border-t border-[var(--line)] text-xs">
            <div>
              <dt className="text-[11px] text-[var(--fg-faint)]">Member Since</dt>
              <dd className="font-mono text-[var(--fg-muted)]">
                {profile.created_at ? new Date(profile.created_at).toLocaleDateString() : '-'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[var(--fg-faint)]">Last Login</dt>
              <dd className="font-mono text-[var(--fg-muted)]">
                {profile.last_login ? new Date(profile.last_login).toLocaleString() : 'Never'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[var(--fg-faint)]">Last Updated</dt>
              <dd className="font-mono text-[var(--fg-muted)]">
                {profile.updated_at ? new Date(profile.updated_at).toLocaleDateString() : '-'}
              </dd>
            </div>
          </dl>
        )}
      </div>
    </div>
  );
}
