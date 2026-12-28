'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { authorizedApiFetch, saveAuthSession } from '@manga/portal-core/lib/api-client';
import { normalizePortalRoutePath } from '@manga/portal-core/lib/domains';

export default function PatientAuthPage() {
  const router = useRouter();
  const [flow, setFlow] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');
  const [identifier, setIdentifier] = useState('');
  const [fullName, setFullName] = useState('');
  const [intent, setIntent] = useState<'instant' | 'schedule' | null>(null);
  const [selectedSpecialtySlug, setSelectedSpecialtySlug] = useState<string | null>(null);
  const [followUpAddonParam, setFollowUpAddonParam] = useState<boolean>(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [suggestSwitchFlow, setSuggestSwitchFlow] = useState<'LOGIN' | 'SIGNUP' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifiedPatientId, setVerifiedPatientId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qIntent = params.get('intent');
    const qMode = params.get('flow') || params.get('mode');
    const qSpec = params.get('specialty');
    const qAddon = params.get('followup_addon');
    if (qIntent === 'instant' || qIntent === 'schedule') {
      setIntent(qIntent);
    }
    if (qSpec) {
      setSelectedSpecialtySlug(qSpec);
    }
    if (qAddon === '1') {
      setFollowUpAddonParam(true);
    }
    if (qMode === 'signup' || qIntent === 'instant') {
      setFlow('SIGNUP');
    }
  }, []);

  const switchFlow = (nextFlow: 'LOGIN' | 'SIGNUP') => {
    setFlow(nextFlow);
    setOtpSent(false);
    setOtpCode('');
    setDevOtpHint(null);
    setErrorMessage(null);
    setStatusMessage(null);
    setSuggestSwitchFlow(null);
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSuggestSwitchFlow(null);

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setErrorMessage(
        flow === 'SIGNUP'
          ? 'Please enter your email address.'
          : 'Please enter your email address or Patient ID (PAT-XXXX).',
      );
      return;
    }

    if (flow === 'SIGNUP') {
      if (!fullName.trim()) {
        setErrorMessage('Full Legal Name is required to create your patient account.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedId)) {
        setErrorMessage('Please enter a valid email address for registration.');
        return;
      }
    }

    setIsSubmitting(true);

    // 1. Check account existence before OTP dispatch
    const checkRes = await authorizedApiFetch<{
      exists: boolean;
      can_proceed: boolean;
      message?: string;
    }>('/api/v1/auth/check-account', {
      method: 'POST',
      body: JSON.stringify({
        identifier: trimmedId,
        role: 'PATIENT',
        flow,
      }),
    });

    if (!checkRes.ok) {
      if (checkRes.status !== 404) {
        setIsSubmitting(false);
        setErrorMessage(checkRes.errorMessage || 'Unable to verify account status right now.');
        return;
      }
      // Graceful fallback if deployed backend hasn't exposed /check-account yet
    } else if (checkRes.data && !checkRes.data.can_proceed) {
      setIsSubmitting(false);
      setErrorMessage(
        checkRes.data.message ||
          (flow === 'SIGNUP'
            ? 'An account with this email already exists.'
            : 'No account found with this email or Patient ID.'),
      );
      setSuggestSwitchFlow(flow === 'SIGNUP' ? 'LOGIN' : 'SIGNUP');
      return;
    }

    // 2. Dispatch Welcome aboard / Welcome back OTP
    const res = await authorizedApiFetch<{
      message?: string;
      dev_otp?: string;
      delivery?: { live_delivered?: boolean; provider?: string };
    }>('/api/v1/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({
        identifier: trimmedId,
        role: 'PATIENT',
        flow,
        name: flow === 'SIGNUP' ? fullName.trim() : undefined,
        login_mode: trimmedId.includes('@') ? 'EMAIL' : 'PATIENT_ID',
      }),
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to send verification code.');
      if (res.status === 409) {
        setSuggestSwitchFlow('LOGIN');
      } else if (res.status === 404) {
        setSuggestSwitchFlow('SIGNUP');
      }
      return;
    }

    setOtpSent(true);
    setDevOtpHint(res.data?.dev_otp || null);
    if (res.data?.dev_otp) setOtpCode(res.data.dev_otp);
    setStatusMessage(
      res.data?.message ||
        (flow === 'SIGNUP'
          ? `Welcome aboard! Enter the 6-digit verification code sent to ${trimmedId}.`
          : `Welcome back! Enter the 6-digit sign-in code sent for ${trimmedId}.`),
    );
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedOtp = otpCode.trim();
    if (!/^\d{6}$/.test(trimmedOtp)) {
      setErrorMessage('Please enter the 6-digit numeric OTP code.');
      return;
    }

    setIsSubmitting(true);
    const res = await authorizedApiFetch('/api/v1/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({
        identifier: identifier.trim(),
        otp: trimmedOtp,
        role: 'PATIENT',
        flow,
        login_mode: identifier.includes('@') ? 'EMAIL' : 'PATIENT_ID',
        name: flow === 'SIGNUP' ? fullName.trim() : undefined,
        is_new_user: flow === 'SIGNUP',
        intent: intent || undefined,
      }),
    });
    setIsSubmitting(false);

    if (!res.ok || !res.data?.access_token) {
      setErrorMessage(res.errorMessage || 'Invalid or expired OTP code.');
      return;
    }

    saveAuthSession(res.data);
    const assignedId = res.data?.user?.public_id || 'PAT-NEW';
    setVerifiedPatientId(assignedId);
    setStatusMessage(
      flow === 'SIGNUP'
        ? `Email verified! Welcome aboard (${assignedId}). Opening your Patient Dashboard & Tour Guide...`
        : `Welcome back (${assignedId})! Opening your Patient Dashboard...`,
    );

    const bookingQs = new URLSearchParams({ new: '1' });
    if (intent) bookingQs.set('intent', intent);
    if (selectedSpecialtySlug) bookingQs.set('specialty', selectedSpecialtySlug);
    if (followUpAddonParam) bookingQs.set('followup_addon', '1');
    const hasBookingIntent = Boolean(intent || selectedSpecialtySlug || followUpAddonParam);

    const target = hasBookingIntent
      ? `/book?${bookingQs.toString()}`
      : flow === 'SIGNUP'
      ? '/home?tour=1'
      : normalizePortalRoutePath(res.data?.next_route, '/home');

    setTimeout(() => {
      router.push(target);
    }, 600);
  };

  return (
    <div className="w-full max-w-xl mx-auto py-4 space-y-6">
      <div className="text-center space-y-2">
        {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          mangahealthcare.com/auth
        </span> */}
        <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal">
          {flow === 'SIGNUP' ? 'Create your patient account' : 'Patient sign in'}
        </h1>
        <p className="text-xs sm:text-sm text-[#747679]">
          {flow === 'SIGNUP'
            ? 'Verify your email to unlock safety triage and clinical care.'
            : 'Sign in with your registered email or patient ID (PAT-XXXX)'}
        </p>
      </div>

      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.08)] space-y-6">
        {/* Login vs Signup Switcher */}
        <div className="grid grid-cols-2 gap-2 bg-[#f8f3eb] p-1 rounded-2xl border border-neutral-200">
          <button
            type="button"
            onClick={() => switchFlow('LOGIN')}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition ${
              flow === 'LOGIN' ? 'bg-[#0a3922] text-white shadow-xs' : 'text-[#747679]'
            }`}
          >
            Sign In (Returning)
          </button>
          <button
            type="button"
            onClick={() => switchFlow('SIGNUP')}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition ${
              flow === 'SIGNUP' ? 'bg-[#0a3922] text-white shadow-xs' : 'text-[#747679]'
            }`}
          >
            Create Account (New)
          </button>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-[#ffede8] border border-[#ff643b]/40 space-y-2 text-xs text-[#080331]">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
            {suggestSwitchFlow && (
              <button
                type="button"
                onClick={() => switchFlow(suggestSwitchFlow)}
                className="text-xs font-semibold text-[#4865ff] underline ml-6"
              >
                {suggestSwitchFlow === 'LOGIN'
                  ? 'Switch to Sign In with this email →'
                  : 'Create a new Patient account instead →'}
              </button>
            )}
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            {flow === 'SIGNUP' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1.5">
                  Full Legal Name <span className="text-[#ff3b3b]">*</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Amaka Fatima Adeleke"
                  required
                  className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1.5">
                {flow === 'SIGNUP' ? 'Email Address' : 'Email Address or Patient ID (PAT-XXXX)'} <span className="text-[#ff3b3b]">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#747679] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={flow === 'SIGNUP' ? 'email' : 'text'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={flow === 'SIGNUP' ? 'you@example.com' : 'you@example.com or PAT-48291'}
                  required
                  className="w-full text-sm font-medium border border-neutral-200 rounded-xl pl-10 pr-4 py-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#ff643b] text-white py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition shadow-[0_8px_20px_rgba(255,100,59,0.25)] disabled:opacity-50"
            >
              {isSubmitting
                ? 'Signing in...'
                : flow === 'SIGNUP'
                ? 'Continue & Verify Email'
                : 'Sign-In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            {/* <div className="p-4 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] space-y-2 text-xs text-[#0f3e17]">
              <div className="font-semibold">
                {flow === 'SIGNUP' ? 'Welcome aboard!' : 'Welcome back!'}
              </div>
              <p>{statusMessage}</p>
              {devOtpHint && (
                <span className="inline-block font-mono font-bold bg-white px-2.5 py-1 rounded">
                  Sandbox OTP: {devOtpHint}
                </span>
              )}
            </div> */}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#080331]">
                  6-Digit Verification OTP <span className="text-[#ff3b3b]">*</span>
                </label>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleRequestOtp}
                  className="text-[11px] font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Resend Code
                </button>
              </div>
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="000000"
                className="w-full text-center tracking-[0.6em] font-mono font-bold text-xl border border-[#0f3e17]/30 rounded-xl px-4 py-3 bg-white focus:outline-none focus:border-[#0f3e17]"
                required
              />
            </div>

            {verifiedPatientId && (
              <div className="p-4 rounded-lg bg-[#ebf0f8] border border-[#4865ff]/30 flex items-center gap-3 text-xs text-[#080331]">
                <CheckCircle2 className="w-4 h-4 text-[#31ce01] shrink-0" />
                <span>
                  Authenticated as <strong>{verifiedPatientId}</strong>. Entering Patient Dashboard...
                </span>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setOtpSent(false);
                  setOtpCode('');
                  setErrorMessage(null);
                }}
                className="px-5 py-3.5 rounded-full border border-neutral-200 text-xs font-semibold text-[#747679]"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-[#ff643b] text-white py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{isSubmitting ? 'Verifying Code...' : 'Verify'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-neutral-100 flex items-center justify-between text-[11px] text-[#747679]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#31ce01]" /> NDPR Protected Identity
          </span>
          <span>6-digit OTP expires in 10 mins</span>
        </div>
      </div>
    </div>
  );
}
