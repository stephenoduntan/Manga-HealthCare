'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { authorizedApiFetch, saveAuthSession } from '@manga/portal-core/lib/api-client';
import { normalizePortalRoutePath } from '@manga/portal-core/lib/domains';

export default function DoctorAuthPage() {
  const router = useRouter();
  const [flow, setFlow] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');
  const [identifier, setIdentifier] = useState('');
  const [fullName, setFullName] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [suggestSwitchFlow, setSuggestSwitchFlow] = useState<'LOGIN' | 'SIGNUP' | null>(null);
  const [verifiedId, setVerifiedId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'apply' || params.get('mode') === 'signup') {
      setFlow('SIGNUP');
    }
  }, []);

  const switchFlow = (nextFlow: 'LOGIN' | 'SIGNUP') => {
    setFlow(nextFlow);
    setOtpSent(false);
    setOtpCode('');
    setDevOtpHint(null);
    setStatusMessage(null);
    setErrorMessage(null);
    setSuggestSwitchFlow(null);
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSuggestSwitchFlow(null);

    const trimmed = identifier.trim();
    if (!trimmed) {
      setErrorMessage(
        flow === 'SIGNUP'
          ? 'Please enter your official clinical email address.'
          : 'Please enter your Email, Doctor ID (DOC-XXXX), or Locum ID (LOC-XXXX).',
      );
      return;
    }

    if (flow === 'SIGNUP') {
      if (!fullName.trim()) {
        setErrorMessage('Full Registered Medical Name is required.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        setErrorMessage('Please enter a valid clinical email address.');
        return;
      }
    }

    const role = trimmed.toUpperCase().startsWith('LOC-') ? 'LOCUM' : 'DOCTOR';
    setIsSubmitting(true);

    const checkRes = await authorizedApiFetch<{
      exists: boolean;
      can_proceed: boolean;
      message?: string;
    }>('/api/v1/auth/check-account', {
      method: 'POST',
      body: JSON.stringify({ identifier: trimmed, role, flow }),
    });

    if (!checkRes.ok) {
      if (checkRes.status !== 404) {
        setIsSubmitting(false);
        setErrorMessage(checkRes.errorMessage || 'Unable to check clinician account status.');
        return;
      }
      // Graceful fallback if deployed backend hasn't exposed /check-account yet
    } else if (checkRes.data && !checkRes.data.can_proceed) {
      setIsSubmitting(false);
      setErrorMessage(
        checkRes.data.message ||
          (flow === 'SIGNUP'
            ? 'An account with this clinical email already exists.'
            : 'No clinician account found for this Email or ID.'),
      );
      setSuggestSwitchFlow(flow === 'SIGNUP' ? 'LOGIN' : 'SIGNUP');
      return;
    }

    const res = await authorizedApiFetch<{ message?: string; dev_otp?: string }>(
      '/api/v1/auth/otp/request',
      {
        method: 'POST',
        body: JSON.stringify({
          identifier: trimmed,
          role,
          flow,
          name: flow === 'SIGNUP' ? fullName.trim() : undefined,
          login_mode: trimmed.includes('@')
            ? 'EMAIL'
            : trimmed.toUpperCase().startsWith('LOC-')
            ? 'LOCUM_ID'
            : 'DOCTOR_ID',
        }),
      },
    );
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to dispatch clinician OTP.');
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
          ? `Welcome aboard! Enter the 6-digit code sent to ${trimmed} to verify your email.`
          : `Welcome back! Enter the 6-digit verification code sent for ${trimmed}.`),
    );
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMessage('Please enter a valid 6-digit numeric OTP code.');
      return;
    }

    const trimmed = identifier.trim();
    const role = trimmed.toUpperCase().startsWith('LOC-') ? 'LOCUM' : 'DOCTOR';
    setIsSubmitting(true);

    const res = await authorizedApiFetch('/api/v1/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({
        identifier: trimmed,
        otp: otpCode.trim(),
        role,
        flow,
        name: flow === 'SIGNUP' ? fullName.trim() : undefined,
        is_new_user: flow === 'SIGNUP',
        is_locum: role === 'LOCUM',
      }),
    });
    setIsSubmitting(false);

    if (!res.ok || !res.data?.access_token) {
      setErrorMessage(res.errorMessage || 'Invalid or expired clinician OTP.');
      return;
    }

    saveAuthSession(res.data);
    setVerifiedId(res.data?.user?.public_id || trimmed.toUpperCase());

    const destination =
      flow === 'SIGNUP'
        ? '/onboarding'
        : normalizePortalRoutePath(res.data?.next_route, '/dashboard');

    setTimeout(() => {
      router.push(destination);
    }, 600);
  };

  return (
    <div className="w-full max-w-xl mx-auto py-4 space-y-6">
      <div className="text-center space-y-2">
        {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          doctor.mangahealthcare.com/auth
        </span> */}
        <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal">
          {flow === 'SIGNUP' ? 'Clinician registration & MDCN application' : 'Clinician sign in'}
        </h1>
        <p className="text-xs sm:text-sm text-[#747679]">
          {flow === 'SIGNUP'
            ? 'Verify your clinical email via OTP, then complete your 5-step clinical credentialing.'
            : 'Sign in with your Email or Doctor ID (DOC-XXXX)'}
        </p>
      </div>

      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.08)] space-y-6">
        <div className="grid grid-cols-2 gap-2 bg-[#f8f3eb] p-1 rounded-2xl border border-neutral-200">
          <button
            type="button"
            onClick={() => switchFlow('LOGIN')}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition ${
              flow === 'LOGIN' ? 'bg-[#0a3922] text-white shadow-xs' : 'text-[#747679]'
            }`}
          >
            Sign In (Existing)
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
                  ? 'Switch to Clinician Sign In →'
                  : 'Apply as a new Clinician instead →'}
              </button>
            )}
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            {flow === 'SIGNUP' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1.5">
                  Full Registered Medical Name <span className="text-[#ff3b3b]">*</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Dr. Chidi Sani Olusola"
                  required
                  className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1.5">
                {flow === 'SIGNUP'
                  ? ' Email '
                  : 'Email or Doctor ID (DOC-XXXX) '} <span className="text-[#ff3b3b]">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#747679] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={flow === 'SIGNUP' ? 'email' : 'text'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={flow === 'SIGNUP' ? 'dr.name@clinic.ng' : 'email or DOC-1001'}
                  required
                  className="w-full text-sm font-medium border border-neutral-200 rounded-xl pl-10 pr-4 py-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#ff643b] text-white py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition disabled:opacity-50"
            >
              {isSubmitting
                ? 'Signing In...'
                : flow === 'SIGNUP'
                ? 'Verify Email & Start Registration'
                : 'Sign-In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            {/* <div className="p-4 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] space-y-2 text-xs text-[#0f3e17]">
              <div className="font-semibold">
                {flow === 'SIGNUP' ? 'Welcome aboard, Doctor!' : 'Welcome back, Doctor!'}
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
                  6-Digit Verification Code <span className="text-[#ff3b3b]">*</span>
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
                className="w-full text-center tracking-[0.6em] font-mono font-bold text-xl border border-[#0f3e17]/30 rounded-xl px-4 py-3 bg-white"
                required
              />
            </div>

            {verifiedId && (
              <div className="p-3.5 rounded-2xl bg-[#ebf0f8] border border-[#4865ff]/30 flex items-center gap-2 text-xs text-[#080331]">
                <CheckCircle2 className="w-4 h-4 text-[#31ce01]" />
                <span>
                  Verified session <strong>{verifiedId}</strong>.{' '}
                  {flow === 'SIGNUP' ? 'Starting profile setup...' : 'Opening dashboard...'}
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
                <span>
                  {isSubmitting
                    ? 'Verifying...'
                    : flow === 'SIGNUP'
                    ? 'Verify & Start Profile Setup'
                    : 'Verify & Enter Workspace'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-neutral-100 flex items-center justify-between text-xs text-[#747679]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#31ce01]" /> MDCN Vetting Required Before Going Live
          </span>
        </div>
      </div>
    </div>
  );
}
