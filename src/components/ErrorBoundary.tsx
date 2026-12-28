import { Component, type ErrorInfo, type ReactNode } from 'react';
import * as Sentry from '@sentry/react';
import { language, t } from '../i18n/pair';
import { Btn } from './site';
import {
  CHUNK_RELOAD_BOUNDARY_KEY,
  clearChunkReloadGuards,
  isChunkLoadError,
  tryChunkReload,
} from '../lib/chunkReload';

const inDashboard = () => window.location.pathname.includes('/dashboard');

interface Props {
  children: ReactNode;
  resetKey?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidUpdate(prevProps: Props) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
    Sentry.captureException(error, {
      extra: { componentStack: errorInfo.componentStack },
    });

    // Auto-reload once per cooldown window if this was a chunk loading failure from a new deployment,
    // but only if the server is reachable so we never trigger a browser ERR_CONNECTION_REFUSED screen.
    if (isChunkLoadError(error)) {
      void tryChunkReload(CHUNK_RELOAD_BOUNDARY_KEY);
    }
  }

  private handleReload = () => {
    clearChunkReloadGuards();
    window.location.reload();
  };

  private handleGoHome = () => {
    clearChunkReloadGuards();
    window.location.href = `${language() === 'de' ? '/de' : ''}${inDashboard() ? '/dashboard' : '/'}`;
  };

  public render() {
    if (this.state.hasError) {
      return (
        <section className="s-plain" role="alert">
          <div className="vs-container">
            <h1 className="s-h1">{t('This page could not be shown', 'Diese Seite konnte nicht angezeigt werden')}</h1>
            <p className="s-lead">{t('This usually happens right after an update. Reloading the page should fix it.', 'Das passiert meist direkt nach einer Aktualisierung. In der Regel hilft es, die Seite neu zu laden.')}</p>
            {this.state.error?.message && <p className="s-note mt-3 break-words">{this.state.error.message}</p>}
            <div className="s-btns">
              <Btn onClick={this.handleReload}>{t('Reload the page', 'Seite neu laden')}</Btn>
              <Btn soft onClick={this.handleGoHome}>{inDashboard() ? t('Go to your services', 'Zur Dienste-Übersicht') : t('Go to the home page', 'Zur Startseite')}</Btn>
            </div>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
