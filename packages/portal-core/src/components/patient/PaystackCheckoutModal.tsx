'use client';

import React, { useEffect, useRef, useState } from 'react';
import { authorizedApiFetch } from '@manga/portal-core/lib/api-client';

declare global {
  interface Window {
    PaystackPop?: new () => {
      resumeTransaction: (
        accessCode: string,
        callbacks?: {
          onSuccess?: (transaction: { reference?: string }) => void;
          onCancel?: () => void;
          onLoad?: () => void;
          onError?: (err: { message?: string }) => void;
        },
      ) => void;
    };
  }
}

let paystackScriptPromise: Promise<boolean> | null = null;

function loadPaystackInlineV2(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.PaystackPop) return Promise.resolve(true);
  if (paystackScriptPromise) return paystackScriptPromise;

  paystackScriptPromise = new Promise<boolean>((resolve) => {
    const finish = (ok: boolean) => {
      if (!ok) {
        paystackScriptPromise = null;
      }
      resolve(ok);
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://js.paystack.co/v2/inline.js"]',
    );
    if (existing) {
      if (window.PaystackPop) {
        finish(true);
        return;
      }
      existing.addEventListener('load', () => finish(Boolean(window.PaystackPop)), { once: true });
      existing.addEventListener('error', () => finish(false), { once: true });
      setTimeout(() => finish(Boolean(window.PaystackPop)), 4500);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v2/inline.js';
    script.async = true;
    script.onload = () => finish(Boolean(window.PaystackPop));
    script.onerror = () => finish(false);
    document.head.appendChild(script);
  });

  return paystackScriptPromise;
}

function extractPaystackAccessCode(paymentInit?: {
  access_code?: string;
  authorization_url?: string;
  checkout_url?: string;
} | null): string | null {
  const direct = paymentInit?.access_code?.trim();
  if (direct && !direct.startsWith('mock_ps_') && !direct.startsWith('fallback_ps_')) {
    return direct;
  }

  const candidateUrl = (paymentInit?.authorization_url || paymentInit?.checkout_url || '').trim();
  if (!candidateUrl) return null;

  try {
    const parsed = new URL(candidateUrl);
    if (parsed.hostname.toLowerCase().endsWith('paystack.com')) {
      const slug = parsed.pathname.split('/').filter(Boolean)[0] || '';
      if (slug && !slug.startsWith('manga_paystack_')) {
        return slug;
      }
    }
  } catch {
    // ignore malformed URL
  }
  return null;
}

export interface PaystackCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentInit: {
    provider?: string;
    reference: string;
    live?: boolean;
    access_code?: string;
    authorization_url?: string;
    checkout_url?: string;
    customer_email?: string;
    amount_naira?: number;
  } | null;
  bookingId: string;
  bookingType: string;
  paymentMethodLabel?: string;
  onVerifiedSuccess: (result: {
    bookingId: string;
    bookingType: string;
    reference: string;
  }) => void;
  onVerificationError: (message: string) => void;
}

/**
 * Headless Paystack Inline V2 controller. Launches Paystack's official default gateway
 * modal directly with zero custom wrapper UI overlays, falling back to a bare Paystack
 * iframe overlay only if the Paystack script tag is blocked.
 */
export function PaystackCheckoutModal({
  isOpen,
  onClose,
  paymentInit,
  bookingId,
  bookingType,
  onVerifiedSuccess,
  onVerificationError,
}: PaystackCheckoutModalProps) {
  const launchedRef = useRef<string | null>(null);
  const [iframeFallbackUrl, setIframeFallbackUrl] = useState<string | null>(null);

  useEffect(() => {
    void loadPaystackInlineV2();
  }, []);

  useEffect(() => {
    if (!isOpen) {
      launchedRef.current = null;
      setIframeFallbackUrl(null);
      return;
    }
    if (!paymentInit?.reference) return;
    if (launchedRef.current === paymentInit.reference) return;
    launchedRef.current = paymentInit.reference;

    let cancelled = false;

    const verifyReferenceOnBackend = async (refToVerify: string) => {
      const verifyRes = await authorizedApiFetch(
        `/api/v1/payments/verify/${encodeURIComponent(refToVerify)}`,
      );
      if (cancelled) return;
      if (
        verifyRes.ok &&
        (verifyRes.data?.verified ||
          verifyRes.data?.status === 'SUCCESS' ||
          verifyRes.data?.success)
      ) {
        setIframeFallbackUrl(null);
        onVerifiedSuccess({
          bookingId,
          bookingType,
          reference: refToVerify,
        });
      } else {
        setIframeFallbackUrl(null);
        onVerificationError(
          verifyRes.errorMessage ||
            'Payment verification has not completed yet. Complete payment or retry.',
        );
        onClose();
      }
    };

    const launchNativePaystack = async () => {
      const effectiveAccessCode = extractPaystackAccessCode(paymentInit);

      if (!paymentInit.live && !effectiveAccessCode) {
        await verifyReferenceOnBackend(paymentInit.reference);
        return;
      }

      if (effectiveAccessCode) {
        const loaded = await loadPaystackInlineV2();
        if (!cancelled && loaded && window.PaystackPop) {
          try {
            const popup = new window.PaystackPop();
            popup.resumeTransaction(effectiveAccessCode, {
              onSuccess: (tx) => {
                void verifyReferenceOnBackend(tx?.reference || paymentInit.reference);
              },
              onCancel: () => {
                if (!cancelled) onClose();
              },
              onError: (err) => {
                if (!cancelled) {
                  onVerificationError(err?.message || 'Unable to complete Paystack transaction.');
                  onClose();
                }
              },
            });
            return;
          } catch {
            // Fall through cleanly to bare native iframe fallback below
          }
        }
      }

      const hostedUrl = (paymentInit.authorization_url || paymentInit.checkout_url || '').trim();
      if (hostedUrl) {
        if (paymentInit.provider === 'FLUTTERWAVE') {
          window.location.href = hostedUrl;
          return;
        }
        setIframeFallbackUrl(hostedUrl);
        return;
      }

      onVerificationError('Paystack checkout session could not be initialized.');
      onClose();
    };

    void launchNativePaystack();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, paymentInit?.reference, paymentInit?.access_code, paymentInit?.live]);

  useEffect(() => {
    if (!iframeFallbackUrl || !paymentInit?.reference) return;
    const refToVerify = paymentInit.reference;

    const handlePaystackMessage = (event: MessageEvent) => {
      if (!String(event.origin || '').toLowerCase().includes('paystack.com')) return;
      const raw = typeof event.data === 'string' ? event.data : JSON.stringify(event.data || {});
      const lower = raw.toLowerCase();
      if (lower.includes('close') || lower.includes('cancel')) {
        setIframeFallbackUrl(null);
        onClose();
      } else if (lower.includes('success')) {
        void (async () => {
          const verifyRes = await authorizedApiFetch(
            `/api/v1/payments/verify/${encodeURIComponent(refToVerify)}`,
          );
          setIframeFallbackUrl(null);
          if (
            verifyRes.ok &&
            (verifyRes.data?.verified ||
              verifyRes.data?.status === 'SUCCESS' ||
              verifyRes.data?.success)
          ) {
            onVerifiedSuccess({
              bookingId,
              bookingType,
              reference: refToVerify,
            });
          } else {
            onVerificationError(
              verifyRes.errorMessage || 'Payment verification failed. Please retry checkout.',
            );
            onClose();
          }
        })();
      }
    };

    window.addEventListener('message', handlePaystackMessage);
    return () => window.removeEventListener('message', handlePaystackMessage);
  }, [iframeFallbackUrl, paymentInit?.reference, bookingId, bookingType, onClose, onVerifiedSuccess, onVerificationError]);

  if (!isOpen || !iframeFallbackUrl) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Paystack Checkout"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div className="relative w-full max-w-[460px] h-[min(680px,92vh)]">
        <button
          type="button"
          onClick={() => {
            setIframeFallbackUrl(null);
            onClose();
          }}
          aria-label="Close Paystack Checkout"
          className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-white text-[#080331] shadow-lg flex items-center justify-center text-sm font-bold hover:bg-neutral-100"
        >
          ×
        </button>
        <iframe
          src={iframeFallbackUrl}
          title="Paystack Checkout"
          allow="payment *"
          className="w-full h-full rounded-xl border-0 bg-white shadow-2xl"
        />
      </div>
    </div>
  );
}
