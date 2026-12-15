import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Check, Compass, KeyRound, Mail, Plus, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { logout } from '../../../lib/auth';
import { Modal } from '../../../components/Modal';
import { ALL_QUICK_NAV_ITEMS, DEFAULT_QUICK_NAV_IDS, getQuickNavIds, setQuickNavIds } from '../../../lib/quickNav';
import { CARD, CardHeading, FormField, INPUT, Notice, type Msg } from './ui';

/* ------------------------------------------------------------------ */
/* Password                                                            */
/* ------------------------------------------------------------------ */

export function PasswordCard() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [pwMsg, setPwMsg] = useState<Msg | null>(null);

  const handleChangePassword = async () => {
    setPwMsg(null);
    if (!currentPassword || !newPassword) {
      setPwMsg({ type: 'err', text: 'Please fill in both your current password and new password.' });
      return;
    }
    if (newPassword.length < 8) {
      setPwMsg({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }
    setChangingPassword(true);
    try {
      const res: any = await api.post('/storefront/profile/password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordOpen(false);
      setPwMsg({
        type: 'ok',
        text: res?.message || 'Password updated and synchronized with the OCD Panel.',
      });
    } catch (e: any) {
      setPwMsg({ type: 'err', text: e.message || 'Failed to update password' });
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className={`${CARD} @container p-6 sm:p-7 space-y-3`}>
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4">
        <CardHeading
          icon={KeyRound}
          title="Password"
          description={
            <>
              Changing it here also updates your account on <code className="font-mono">ocd.vaultscope.de</code>.
            </>
          }
        />
        <button
          type="button"
          onClick={() => {
            setPwMsg(null);
            setPasswordOpen(true);
          }}
          className="vs-btn-secondary self-start @xl:self-auto shrink-0 ml-11 @xl:ml-0"
        >
          Change password
        </button>
      </div>
      {pwMsg && !passwordOpen && <Notice msg={pwMsg} />}

      <Modal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        busy={changingPassword}
        size="sm"
        title="Change password"
        description="Also updates your externally managed account on ocd.vaultscope.de."
        footer={
          <>
            <button
              type="button"
              onClick={() => setPasswordOpen(false)}
              disabled={changingPassword}
              className="vs-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="change-password-form"
              disabled={changingPassword}
              className="vs-btn-primary disabled:opacity-50"
            >
              {changingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </>
        }
      >
        <form
          id="change-password-form"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void handleChangePassword();
          }}
        >
          {pwMsg && passwordOpen && <Notice msg={pwMsg} />}
          <FormField id="current-pw" label="Current Password">
            <input
              id="current-pw"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className={INPUT}
            />
          </FormField>
          <FormField id="new-pw" label="New Password">
            <input
              id="new-pw"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min. 8 characters"
              className={INPUT}
            />
          </FormField>
          <FormField id="confirm-pw" label="Confirm New Password">
            <input
              id="confirm-pw"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              className={INPUT}
            />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Invoice recipients                                                  */
/* ------------------------------------------------------------------ */

export function InvoiceRecipientsCard() {
  const [billingEmails, setBillingEmails] = useState<any[]>([]);
  const [newBillingEmail, setNewBillingEmail] = useState('');
  const [addingEmail, setAddingEmail] = useState(false);
  const [emailMsg, setEmailMsg] = useState<Msg | null>(null);

  useEffect(() => {
    api
      .get('/storefront/profile/billing-emails')
      .then((res: any) => {
        if (Array.isArray(res)) setBillingEmails(res);
      })
      .catch(() => {});
  }, []);

  const handleAddBillingEmail = async () => {
    if (!newBillingEmail.trim()) return;
    setAddingEmail(true);
    setEmailMsg(null);
    try {
      const added: any = await api.post('/storefront/profile/billing-emails', {
        email: newBillingEmail.trim(),
      });
      setBillingEmails((prev) => [...prev, added]);
      setNewBillingEmail('');
      setEmailMsg({ type: 'ok', text: 'Verification link dispatched.' });
    } catch (e: any) {
      setEmailMsg({ type: 'err', text: e.message || 'Failed to add billing email' });
    } finally {
      setAddingEmail(false);
    }
  };

  const handleDeleteBillingEmail = async (emailId: string) => {
    try {
      await api.delete(`/storefront/profile/billing-emails/${emailId}`);
      setBillingEmails((prev) => prev.filter((e) => e.id !== emailId));
    } catch (e: any) {
      setEmailMsg({ type: 'err', text: e.message || 'Failed to remove billing email' });
    }
  };

  const handleResendBillingEmail = async (emailId: string) => {
    try {
      await api.post(`/storefront/profile/billing-emails/${emailId}/resend`);
      setEmailMsg({ type: 'ok', text: 'Verification email resent.' });
    } catch (e: any) {
      setEmailMsg({ type: 'err', text: e.message || 'Failed to resend verification email' });
    }
  };

  const verified = billingEmails.filter((e) => e.verified).length;

  return (
    <div className={`${CARD} p-6 sm:p-7 space-y-5`}>
      <CardHeading
        icon={Mail}
        title="Invoice Recipients"
        description={
          billingEmails.length === 0
            ? 'Invoices go to your account email only. Add more addresses to receive PDF invoices and billing alerts.'
            : `${verified} of ${billingEmails.length} verified. Each address must be verified before it receives invoices.`
        }
      />

      {emailMsg && <Notice msg={emailMsg} />}

      {billingEmails.length > 0 && (
        <ul className="rounded-lg border border-[var(--line)] divide-y divide-[var(--line)]">
          {billingEmails.map((item) => (
            <li key={item.id} className="px-4 py-2.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-xs font-mono text-[var(--fg)] truncate">{item.email}</span>
                <span
                  className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full shrink-0 ${
                    item.verified ? 'bg-emerald-500/15 text-[var(--ok)]' : 'bg-amber-500/15 text-[var(--warn)]'
                  }`}
                >
                  {item.verified ? 'Verified' : 'Pending'}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {!item.verified && (
                  <button
                    type="button"
                    onClick={() => handleResendBillingEmail(item.id)}
                    className="p-1.5 rounded-md text-[var(--fg-faint)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] cursor-pointer"
                    title="Resend verification"
                    aria-label={`Resend verification to ${item.email}`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDeleteBillingEmail(item.id)}
                  className="p-1.5 rounded-md text-[var(--fg-faint)] hover:bg-rose-500/10 hover:text-[var(--err)] cursor-pointer"
                  title="Remove email"
                  aria-label={`Remove ${item.email}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleAddBillingEmail();
        }}
        className="flex flex-col sm:flex-row sm:items-center gap-2 max-w-lg"
      >
        <input
          type="email"
          aria-label="Additional invoice email address"
          value={newBillingEmail}
          onChange={(e) => setNewBillingEmail(e.target.value)}
          placeholder="accounting@company.de"
          className={`${INPUT} sm:flex-1 min-w-0`}
        />
        <button type="submit" disabled={addingEmail} className="vs-btn-secondary h-10 shrink-0 disabled:opacity-50">
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Quick navigation                                                    */
/* ------------------------------------------------------------------ */

export function QuickNavCard() {
  const [quickNavIds, setQuickNavState] = useState<string[]>(() => getQuickNavIds());

  const handleToggleQuickNav = (id: string) => {
    const exists = quickNavIds.includes(id);
    const next = exists ? quickNavIds.filter((x) => x !== id) : [...quickNavIds, id];
    setQuickNavState(next);
    setQuickNavIds(next);
  };

  const handleResetQuickNav = () => {
    setQuickNavState(DEFAULT_QUICK_NAV_IDS);
    setQuickNavIds(DEFAULT_QUICK_NAV_IDS);
  };

  return (
    <div className={`${CARD} p-6 sm:p-7 space-y-5`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <CardHeading
          icon={Compass}
          title="Quick Navigation"
          description={
            <>
              Choose which shortcuts appear on your dashboard overview.{' '}
              <span className="font-mono text-[var(--fg-faint)]">
                {quickNavIds.length}/{ALL_QUICK_NAV_ITEMS.length} selected
              </span>
            </>
          }
        />
        <button type="button" onClick={handleResetQuickNav} className="vs-btn-secondary self-start sm:self-auto shrink-0">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Defaults
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-2">
        {ALL_QUICK_NAV_ITEMS.map((item) => {
          const selected = quickNavIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleToggleQuickNav(item.id)}
              aria-pressed={selected}
              className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                selected
                  ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--fg)]'
                  : 'border-[var(--line)] text-[var(--fg-muted)] hover:border-[var(--line-strong)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)]'
              }`}
            >
              <div className="min-w-0">
                <div className="font-medium truncate">{item.label}</div>
                <div className="text-[10px] font-mono text-[var(--fg-faint)] truncate">{item.path}</div>
              </div>
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  selected ? 'bg-[var(--brand)] text-[var(--brand-fg)]' : 'border border-[var(--line-control)] text-transparent'
                }`}
              >
                <Check className="w-2.5 h-2.5" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Close account                                                       */
/* ------------------------------------------------------------------ */

export function CloseAccountCard() {
  const navigate = useNavigate();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      setDeleteError('Please enter your password to confirm.');
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete('/storefront/profile', { password: deletePassword });
      logout();
      navigate('/login');
    } catch (e: any) {
      setDeleteError(e.message || 'Failed to delete account');
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="rounded-xl bg-rose-500/[0.04] border border-rose-500/25 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <CardHeading
          icon={AlertTriangle}
          tone="err"
          title="Delete this account"
          description={
            <>
              Permanently deletes your account and personal data. Cancel all active services first. Open invoices stay
              payable: we keep only the details needed to collect them, plus the invoices we must keep by law. This cannot
              be undone.
            </>
          }
        />
        <button
          type="button"
          onClick={() => {
            setDeleteError('');
            setShowDeleteModal(true);
          }}
          className="h-8 px-3.5 rounded-lg text-xs font-medium bg-rose-500/15 border border-rose-500/25 text-[var(--err)] hover:bg-rose-500 hover:text-white transition-colors self-start sm:self-auto shrink-0 cursor-pointer"
        >
          Delete Account
        </button>
      </div>

      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        busy={deleting}
        size="sm"
        icon={<AlertTriangle className="w-5 h-5 text-[var(--err)]" />}
        title="Confirm Account Closure"
        description="Enter your password to permanently close your VaultScope account. Any open invoices remain payable after closure."
        footer={
          <>
            <button type="button" onClick={() => setShowDeleteModal(false)} disabled={deleting} className="vs-btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              form="delete-account-form"
              disabled={deleting}
              className="h-8 px-3.5 rounded-lg text-xs font-medium bg-rose-500 text-white hover:bg-rose-600 transition-colors cursor-pointer disabled:opacity-50"
            >
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </button>
          </>
        }
      >
        <form
          id="delete-account-form"
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void handleDeleteAccount();
          }}
        >
          <input
            type="password"
            autoComplete="current-password"
            aria-label="Current password to confirm account closure"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            placeholder="Current password"
            className={INPUT}
          />
          {deleteError && (
            <div role="alert" className="text-xs text-[var(--err)]">
              {deleteError}
            </div>
          )}
        </form>
      </Modal>
    </>
  );
}
