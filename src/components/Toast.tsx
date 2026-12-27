import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { t } from '../i18n/pair';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
  showToast: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    setToasts(prev => {
      // Prevent consecutive identical toast spam
      if (prev.length > 0 && prev[prev.length - 1].message === message && prev[prev.length - 1].type === type) {
        return prev;
      }
      const id = `toast-${Date.now()}-${Math.random()}`;
      setTimeout(() => {
        setToasts(curr => curr.filter(toast => toast.id !== id));
      }, 5000);
      return [...prev.slice(-3), { id, message, type }];
    });
  }, []);

  const success = useCallback((message: string) => showToast(message, 'success'), [showToast]);
  const error = useCallback((message: string) => showToast(message, 'error'), [showToast]);
  const info = useCallback((message: string) => showToast(message, 'info'), [showToast]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const value = useMemo(
    () => ({ toast: showToast, showToast, success, error, info }),
    [showToast, success, error, info]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-label={t('Notifications', 'Meldungen')}
        aria-live="polite"
        className="s-toasts"
      >
        {toasts.map(({ id, message, type }) => (
          <div key={id} role={type === 'error' ? 'alert' : 'status'} className="s-toast" data-type={type}>
            {type === 'success' && <CheckCircle2 aria-hidden="true" />}
            {type === 'error' && <AlertCircle aria-hidden="true" />}
            {type === 'info' && <Info aria-hidden="true" />}
            <span>{message}</span>
            <button type="button" aria-label={t('Dismiss notification', 'Meldung schließen')} onClick={() => removeToast(id)}>
              <X aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
