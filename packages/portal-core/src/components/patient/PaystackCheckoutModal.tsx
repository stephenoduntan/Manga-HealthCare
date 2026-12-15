'use client';

import { useEffect, useRef } from 'react';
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
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://js.paystack.co/v2/inline.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.PaystackPop)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      setTimeout(() => resolve(Boolean(window.PaystackPop)), 4000);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v2/inline.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.PaystackPop));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return paystackScriptPromise;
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
 * modal directly with zero custom wrapper UI overlays.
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

  useEffect(() => {
    if (!isOpen) {
      launchedRef.current = null;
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
        onVerifiedSuccess({
          bookingId,
          bookingType,
          reference: refToVerify,
        });
      } else {
        onVerificationError(
          verifyRes.errorMessage ||
            'Payment verification has not completed yet. Complete payment or retry.',
        );
        onClose();
      }
    };

    const launchNativePaystack = async () => {
      if (!paymentInit.live) {
        await verifyReferenceOnBackend(paymentInit.reference);
        return;
      }

      if (paymentInit.access_code) {
        const loaded = await loadPaystackInlineV2();
        if (!cancelled && loaded && window.PaystackPop) {
          try {
            const popup = new window.PaystackPop();
            popup.resumeTransaction(paymentInit.access_code, {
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
            // Fall through to hosted authorization URL if browser blocks popup constructor
          }
        }
      }

      const redirectUrl = paymentInit.authorization_url || paymentInit.checkout_url;
      if (redirectUrl && typeof window !== 'undefined') {
        window.sessionStorage.setItem('manga_pending_booking_id', bookingId);
        window.location.href = redirectUrl;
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

  return null;
}
