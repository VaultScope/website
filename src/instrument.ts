import { useEffect } from 'react';
import * as Sentry from '@sentry/react';
import {
  createRoutesFromChildren,
  matchRoutes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';

const dsn = import.meta.env.VITE_SENTRY_DSN?.trim();
const isTest = import.meta.env.MODE === 'test';
const environment =
  import.meta.env.VITE_SENTRY_ENVIRONMENT?.trim() ||
  (import.meta.env.DEV ? 'development' : 'production');

const SENSITIVE_ROUTE_RE =
  /^(?:\/de)?\/(?:dashboard|login|register|verify-email|reset-password)(?:\/|$)/i;

function isSensitivePathname(): boolean {
  if (typeof window === 'undefined') return false;
  return SENSITIVE_ROUTE_RE.test(window.location.pathname || '/');
}

function scrubSensitiveUrl(raw: string): string {
  return scrubSensitiveString(raw.replace(/#.*$/g, ''));
}

function scrubSensitiveString(raw: string): string {
  return raw
    .replace(
      /(^|[?&])((?:impersonate_code|ticket|token|code)=)[^&#\s]+/gi,
      '$1$2[REDACTED]',
    )
    .replace(/vs_(?:live|app|renew)_[A-Za-z0-9_-]+/g, '[REDACTED_API_KEY]')
    .replace(
      /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g,
      '[REDACTED_JWT]',
    );
}

function scrubSensitiveValue(val: unknown, depth = 0): unknown {
  if (depth > 5 || val == null) return val;
  if (typeof val === 'string') return scrubSensitiveString(val);
  if (Array.isArray(val)) return val.map((item) => scrubSensitiveValue(item, depth + 1));
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (
        /^(authorization|cookie|set-cookie|x-csrf-token|password|token|secret|api_key)$/i.test(
          k,
        )
      ) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = scrubSensitiveValue(v, depth + 1);
      }
    }
    return out;
  }
  return val;
}

if (typeof window !== 'undefined' && dsn && !isTest) {
  const integrations = [
    Sentry.reactRouterBrowserTracingIntegration({
      useEffect,
      useLocation,
      useNavigationType,
      createRoutesFromChildren,
      matchRoutes,
    }),
    Sentry.consoleLoggingIntegration({ levels: ['warn', 'error'] }),
  ];

  Sentry.init({
    dsn,
    environment,
    release: import.meta.env.VITE_SENTRY_RELEASE?.trim() || undefined,
    integrations,
    tracesSampleRate: import.meta.env.DEV ? 1.0 : 0.1,
    tracePropagationTargets: [
      /^\/api\/(?!listmonk\/)/,
      /^https:\/\/api\.vaultscope\.de\/api/,
    ],
    replaysSessionSampleRate: isSensitivePathname() ? 0 : 0.1,
    replaysOnErrorSampleRate: isSensitivePathname() ? 0 : 1.0,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },
    beforeSend(event) {
      if (event.request?.url) {
        event.request.url = scrubSensitiveUrl(event.request.url);
      }
      if (typeof event.request?.query_string === 'string') {
        event.request.query_string = scrubSensitiveString(event.request.query_string);
      }
      if (event.request?.headers) {
        event.request.headers = scrubSensitiveValue(
          event.request.headers,
        ) as Record<string, string>;
      }
      if (event.breadcrumbs) {
        event.breadcrumbs = event.breadcrumbs.map((b) => ({
          ...b,
          message: b.message ? scrubSensitiveString(b.message) : b.message,
          data: b.data
            ? (scrubSensitiveValue(b.data) as Record<string, unknown>)
            : b.data,
        }));
      }
      return scrubSensitiveValue(event) as typeof event;
    },
    beforeBreadcrumb(breadcrumb) {
      return {
        ...breadcrumb,
        message: breadcrumb.message
          ? scrubSensitiveString(breadcrumb.message)
          : breadcrumb.message,
        data: breadcrumb.data
          ? (scrubSensitiveValue(breadcrumb.data) as Record<string, unknown>)
          : breadcrumb.data,
      };
    },
  });

  // Recording how an error came about is a large part of Sentry, and may wait until the page stands.
  if (!isSensitivePathname()) {
    const record = () =>
      void import('./replay')
        .then(({ replayIntegration }) => {
          Sentry.addIntegration(
            replayIntegration({
              maskAllText: true,
              blockAllMedia: true,
              maskAllInputs: true,
              beforeAddRecordingEvent: (event) => (isSensitivePathname() ? null : event),
            }),
          );
        })
        .catch(() => {});
    window.addEventListener('load', () => window.setTimeout(record, 2000), { once: true });
  }
}
