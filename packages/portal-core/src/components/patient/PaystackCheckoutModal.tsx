'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Loader2, Lock, ShieldCheck, X } from 'lucide-react';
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

export function PaystackCheckoutModal({
  isOpen,
  onClose,
  paymentInit,
  bookingId,
  bookingType,
  paymentMethodLabel = 'CARD',
  onVerifiedSuccess,
  onVerificationError,
}: PaystackCheckoutModalProps) {
  const [stage, setStage] = useState<
    'LOADING_WIDGET' | 'WIDGET_ACTIVE' | 'IFRAME_FALLBACK' | 'SANDBOX' | 'VERIFYING'
  >('LOADING_WIDGET');
  const [statusError, setStatusError] = useState<string | null>(null);

  const verifyReferenceOnBackend = async (refToVerify: string) => {
    setStage('VERIFYING');
    setStatusError(null);
    const verifyRes = await authorizedApiFetch(
      `/api/v1/payments/verify/${encodeURIComponent(refToVerify)}`,
    );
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
      return;
    }
    const errMsg =
      verifyRes.errorMessage ||
      'Payment verification has not completed yet. Complete payment or try verifying again.';
    setStatusError(errMsg);
    onVerificationError(errMsg);
    setStage(paymentInit?.live ? 'IFRAME_FALLBACK' : 'SANDBOX');
  };

  useEffect(() => {
    if (!isOpen || !paymentInit) return;
    setStatusError(null);

    if (!paymentInit.live) {
      setStage('SANDBOX');
      return;
    }

    if (!paymentInit.access_code) {
      setStage('IFRAME_FALLBACK');
      return;
    }

    let cancelled = false;
    setStage('LOADING_WIDGET');

    void loadPaystackInlineV2().then((loaded) => {
      if (cancelled) return;
      if (loaded && window.PaystackPop && paymentInit.access_code) {
        try {
          setStage('WIDGET_ACTIVE');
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
                setStatusError(err?.message || 'Unable to render Paystack popup.');
                setStage('IFRAME_FALLBACK');
              }
            },
          });
          return;
        } catch {
          setStage('IFRAME_FALLBACK');
          return;
        }
      }
      setStage('IFRAME_FALLBACK');
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, paymentInit?.reference, paymentInit?.access_code, paymentInit?.live]);

  if (!isOpen || !paymentInit) return null;

  const checkoutUrl = paymentInit.authorization_url || paymentInit.checkout_url;
  const formattedAmount = (paymentInit.amount_naira ?? 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paystack-modal-title"
    >
      <div
        className={`bg-white rounded-2xl w-full border border-[#efeeeb] shadow-2xl overflow-hidden ${
          stage === 'IFRAME_FALLBACK' ? 'max-w-xl' : 'max-w-md'
        }`}
      >
        <div className="px-6 py-4 bg-[#080331] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#31ce01]" />
            <div>
              <h2 id="paystack-modal-title" className="font-serif text-lg font-normal">
                Paystack Secure Checkout
              </h2>
              <p className="text-[11px] text-white/75 font-mono">Ref: {paymentInit.reference}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="p-1.5 rounded-full text-white/75 hover:bg-white/10 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {statusError && (
            <div className="p-3 rounded-xl bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#c93b18]">
              {statusError}
            </div>
          )}

          {stage === 'LOADING_WIDGET' || stage === 'VERIFYING' ? (
            <div className="py-8 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#0a3922] animate-spin mx-auto" />
              <p className="text-sm font-medium text-[#080331]">
                {stage === 'VERIFYING'
                  ? 'Verifying payment with Paystack...'
                  : 'Opening Paystack Checkout Modal...'}
              </p>
              <p className="text-xs text-[#747679]">
                Please wait — do not refresh this tab while settlement confirms.
              </p>
            </div>
          ) : stage === 'WIDGET_ACTIVE' ? (
            <div className="py-5 space-y-4 text-center">
              <CreditCard className="w-8 h-8 text-[#4865ff] mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#080331]">
                  Paystack Popup Checkout Active
                </p>
                <p className="text-xs text-[#747679]">
                  Complete the ₦{formattedAmount} payment in the Paystack overlay window. Once approved, we will verify and unlock your booking automatically.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => void verifyReferenceOnBackend(paymentInit.reference)}
                  className="px-4 py-2 rounded-full bg-[#0a3922] text-white text-xs font-semibold"
                >
                  I Completed Payment — Verify Now
                </button>
                <button
                  type="button"
                  onClick={() => setStage('IFRAME_FALLBACK')}
                  className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-semibold text-[#080331]"
                >
                  Open Embedded View
                </button>
              </div>
            </div>
          ) : stage === 'IFRAME_FALLBACK' && checkoutUrl ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-neutral-200 overflow-hidden bg-[#f8f3eb]/20">
                <iframe
                  src={checkoutUrl}
                  title="Paystack Hosted Checkout"
                  className="w-full h-[460px] border-0"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-semibold text-[#747679]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void verifyReferenceOnBackend(paymentInit.reference)}
                  className="px-5 py-2.5 rounded-full bg-[#0a3922] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#31ce01]" />
                  <span>I&apos;ve Completed Payment — Verify</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-[#f8f3eb] border border-[#efeeeb] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#747679]">Amount Due</span>
                  <strong className="font-mono text-base text-[#080331]">₦{formattedAmount}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#747679]">Channel</span>
                  <strong className="text-[#080331]">{paymentMethodLabel}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#747679]">Receipt Email</span>
                  <span className="text-[#080331]">{paymentInit.customer_email || 'Registered Email'}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#ebf0f8] border border-[#4865ff]/25 text-xs text-[#080331] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" />
                <span>
                  Paystack Test/Sandbox mode active on this environment. Authorize below to settle and confirm your consultation.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-full border border-neutral-200 text-xs font-semibold text-[#747679]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void verifyReferenceOnBackend(paymentInit.reference)}
                  className="px-5 py-2.5 rounded-full bg-[#0a3922] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 text-[#31ce01]" />
                  <span>Authorize ₦{formattedAmount} Payment</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
