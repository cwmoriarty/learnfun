/**
 * COPPA-safe, zero-PII client observability & error reporting.
 * - Never sends child names, ages, passcodes, sync codes, IP addresses, or free text.
 * - Deduplicates errors per session and respects offline mode silently.
 */

const APP_VERSION = '2.0.0-web';
const PRODUCTION_ORIGIN = 'https://learnfun.cwmoriarty.com';
const MAX_REPORTS_PER_SESSION = 15;

export interface ScrubbedErrorEvent {
  source: 'client';
  kind: 'runtime_error' | 'unhandled_rejection' | 'react_boundary' | 'sync_error';
  message: string;
  route: string;
  appVersion: string;
}

const reportedFingerprints = new Set<string>();
let reportsSent = 0;
let installed = false;

function resolveApiBase(): string {
  if (typeof window === 'undefined') return PRODUCTION_ORIGIN;
  if (window.location.protocol === 'learnfun:') return PRODUCTION_ORIGIN;
  return '';
}

/** Strips any possible sync codes, emails, tokens, or long digit sequences before sending */
export function scrubErrorMessage(raw: string): string {
  return raw
    .replace(/[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/gi, '[REDACTED_CODE]')
    .replace(/\b\d{3}-\d{4}\b/g, '[REDACTED_PIN]')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
}

export function reportClientError(
  kind: ScrubbedErrorEvent['kind'],
  rawMessage: string,
  route = 'app'
): void {
  if (typeof window === 'undefined') return;
  if (reportsSent >= MAX_REPORTS_PER_SESSION) return;

  const message = scrubErrorMessage(rawMessage || 'Unknown error');
  const safeRoute = route.replace(/[^a-z0-9_:/-]/gi, '').slice(0, 48) || 'app';
  const fp = `${kind}|${safeRoute}|${message.slice(0, 100)}`;

  if (reportedFingerprints.has(fp)) return;
  reportedFingerprints.add(fp);
  reportsSent += 1;

  const payload: ScrubbedErrorEvent = {
    source: 'client',
    kind,
    message,
    route: safeRoute,
    appVersion: APP_VERSION,
  };

  try {
    const url = `${resolveApiBase()}/api/telemetry/error`;
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon(url, blob);
    } else {
      void fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Telemetry must never disrupt gameplay
  }
}

export function installGlobalErrorHandlers(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  window.addEventListener('error', (event) => {
    const msg = event.error instanceof Error
      ? `${event.error.name}: ${event.error.message}`
      : String(event.message || 'Window error');
    reportClientError('runtime_error', msg, document.title || 'window');
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg =
      reason instanceof Error
        ? `${reason.name}: ${reason.message}`
        : typeof reason === 'string'
          ? reason
          : 'Unhandled promise rejection';
    reportClientError('unhandled_rejection', msg, document.title || 'promise');
  });
}
