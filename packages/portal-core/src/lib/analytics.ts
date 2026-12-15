'use client';

export type MarketingEventName =
  | 'cta_click'
  | 'cross_portal_nav'
  | 'pricing_interaction'
  | 'faq_toggle'
  | 'mockup_tab_change'
  | 'begin_onboarding';

const FORBIDDEN_KEY_RE =
  /email|phone|name|patient|public_id|pat-|doc-|loc-|prt-|symptom|complaint|diagnosis|allergy|medication|token|otp/i;
const PUBLIC_ID_VALUE_RE = /\b(?:PAT|DOC|LOC|PRT|ADM)-[A-Z0-9]+\b/i;

export function scrubAnalyticsProps(
  raw?: Record<string, unknown>,
): Record<string, string | number | boolean> {
  const safe: Record<string, string | number | boolean> = {};
  if (!raw || typeof raw !== 'object') return safe;

  for (const [key, value] of Object.entries(raw)) {
    if (FORBIDDEN_KEY_RE.test(key)) continue;
    if (typeof value === 'boolean' || typeof value === 'number') {
      if (Number.isFinite(value) || typeof value === 'boolean') {
        safe[key] = value;
      }
      continue;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed || trimmed.includes('@') || PUBLIC_ID_VALUE_RE.test(trimmed)) {
        continue;
      }
      safe[key] = trimmed.slice(0, 120);
    }
  }
  return safe;
}

/**
 * Privacy-safe marketing funnel tracker ready for PostHog and GA4.
 * Strictly strips any PII/PHI before dispatching analytics events under NDPA/NDPR rules.
 */
export function trackMarketingEvent(
  event: MarketingEventName,
  props?: Record<string, unknown>,
): void {
  if (typeof window === 'undefined') return;
  const safeProps = scrubAnalyticsProps(props);

  try {
    const win = window as unknown as {
      posthog?: { capture?: (evt: string, p?: Record<string, unknown>) => void };
      gtag?: (cmd: string, evt: string, p?: Record<string, unknown>) => void;
    };
    win.posthog?.capture?.(event, safeProps);
    win.gtag?.('event', event, safeProps);
    window.dispatchEvent(
      new CustomEvent('manga:analytics', {
        detail: { event, props: safeProps, ts: Date.now() },
      }),
    );
  } catch {
    // Analytics must never interrupt user navigation
  }
}
