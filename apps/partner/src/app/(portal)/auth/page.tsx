'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Lock,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { authorizedApiFetch, saveAuthSession } from '@manga/portal-core/lib/api-client';
import { normalizePortalRoutePath } from '@manga/portal-core/lib/domains';

export default function PartnerAuthPage() {
  const router = useRouter();
  const [flow, setFlow] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');
  const [partnerIdentifier, setPartnerIdentifier] = useState('');
  const [facilityNameHint, setFacilityNameHint] = useState('');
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
    if (params.get('mode') === 'signup' || params.get('mode') === 'apply') {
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

    const trimmed = partnerIdentifier.trim();
    if (!trimmed) {
      setErrorMessage(
        flow === 'SIGNUP'
          ? 'Official facility email address is required.'
          : 'Partner Organization ID (PRT-XXXX) or official email is required.',
      );
      return;
    }

    if (flow === 'SIGNUP' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMessage('Please enter a valid official facility email address.');
      return;
    }

    setIsSubmitting(true);

    const checkRes = await authorizedApiFetch<{
      exists: boolean;
      can_proceed: boolean;
      message?: string;
    }>('/api/v1/auth/check-account', {
      method: 'POST',
      body: JSON.stringify({ identifier: trimmed, role: 'PARTNER', flow }),
    });

    if (!checkRes.ok) {
      if (checkRes.status !== 404) {
        setIsSubmitting(false);
        setErrorMessage(checkRes.errorMessage || 'Unable to verify partner account status.');
        return;
      }
      // Graceful fallback if deployed backend hasn't exposed /check-account yet
    } else if (checkRes.data && !checkRes.data.can_proceed) {
      setIsSubmitting(false);
      setErrorMessage(
        checkRes.data.message ||
          (flow === 'SIGNUP'
            ? 'A partner facility already exists with this email.'
            : 'No partner account found for this Email or Partner ID.'),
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
          role: 'PARTNER',
          flow,
          name: flow === 'SIGNUP' ? facilityNameHint.trim() || undefined : undefined,
          login_mode: trimmed.includes('@') ? 'EMAIL' : 'PARTNER_ID',
        }),
      },
    );
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to send Partner OTP.');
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
          ? `Welcome aboard! Enter the 6-digit verification code sent to ${trimmed}.`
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

    setIsSubmitting(true);
    const res = await authorizedApiFetch('/api/v1/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({
        identifier: partnerIdentifier.trim(),
        otp: otpCode.trim(),
        role: 'PARTNER',
        flow,
        facility_name: flow === 'SIGNUP' ? facilityNameHint.trim() || undefined : undefined,
        login_mode: partnerIdentifier.includes('@') ? 'EMAIL' : 'PARTNER_ID',
      }),
    });
    setIsSubmitting(false);

    if (!res.ok || !res.data?.access_token) {
      setErrorMessage(res.errorMessage || 'Invalid or expired Partner OTP.');
      return;
    }

    saveAuthSession(res.data);
    setVerifiedId(res.data?.user?.public_id || partnerIdentifier.trim().toUpperCase());

    const destination =
      flow === 'SIGNUP'
        ? '/onboarding'
        : normalizePortalRoutePath(res.data?.next_route, '/lookup');

    setTimeout(() => router.push(destination), 600);
  };

  return (
    <div className="bg-[#f8f3eb] flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-xl mx-auto">
            M
          </div>
          {/* <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            partner.mangahealthcare.com/auth
          </span> */}
          <h1 className="font-serif text-3xl text-[#080331] font-normal">
            {flow === 'SIGNUP' ? 'Partner Facility Registration' : 'Pharmacy & Lab Partner Login'}
          </h1>
          <p className="text-xs text-[#747679]">
            {flow === 'SIGNUP'
              ? 'Verify your facility email, then complete your 3-step accreditation setup.'
              : 'Sign in with your verified Partner ID (PRT-XXXX) or  facility email.'}
          </p>
        </div>

        <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.08)] space-y-5">
          <div className="grid grid-cols-2 gap-2 bg-[#f8f3eb] p-1 rounded-2xl border border-neutral-200">
            <button
              type="button"
              onClick={() => switchFlow('LOGIN')}
              className={`py-2 px-3 rounded-xl text-xs font-semibold transition ${
                flow === 'LOGIN' ? 'bg-[#0a3922] text-white shadow-xs' : 'text-[#747679]'
              }`}
            >
              Sign In (Existing)
            </button>
            <button
              type="button"
              onClick={() => switchFlow('SIGNUP')}
              className={`py-2 px-3 rounded-xl text-xs font-semibold transition ${
                flow === 'SIGNUP' ? 'bg-[#0a3922] text-white shadow-xs' : 'text-[#747679]'
              }`}
            >
              Register Facility (New)
            </button>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-[#ffede8] border border-[#ff643b]/40 space-y-1.5 text-xs text-[#080331]">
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
                    ? 'Switch to Partner Sign In →'
                    : 'Register a new Partner Facility instead →'}
                </button>
              )}
            </div>
          )}

          {!otpSent ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              {flow === 'SIGNUP' && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1.5">
                    Facility Name <span className="text-[#ff3b3b]">*</span>
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[#747679] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={facilityNameHint}
                      onChange={(e) => setFacilityNameHint(e.target.value)}
                      placeholder="e.g. MedPlus Pharmacy Victoria Island"
                      required
                      className="w-full text-sm border border-neutral-200 rounded-xl pl-10 pr-4 py-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1.5">
                  {flow === 'SIGNUP'
                    ? 'Official Facility Email'
                    : 'Partner Organization ID (PRT-XXXX) or Email'} <span className="text-[#ff3b3b]">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#747679] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={flow === 'SIGNUP' ? 'email' : 'text'}
                    value={partnerIdentifier}
                    onChange={(e) => setPartnerIdentifier(e.target.value)}
                    placeholder={flow === 'SIGNUP' ? 'pharmacy@facility.ng' : 'email or PRT-0101'}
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
                  ? 'Create Account'
                  : 'Sign-In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              {/* <div className="p-3.5 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] space-y-1.5 text-xs text-[#0f3e17]">
                <div className="font-semibold">
                  {flow === 'SIGNUP' ? 'Welcome aboard Partner!' : 'Welcome back!'}
                </div>
                <p>{statusMessage}</p>
                {devOtpHint && (
                  <span className="inline-block font-mono font-bold bg-white px-2 py-0.5 rounded">
                    Sandbox OTP: {devOtpHint}
                  </span>
                )}
              </div> */}

              <div>
                <div className="flex items-center justify-between mb-1">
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
                  className="w-full text-center tracking-[0.5em] font-mono font-bold text-lg border border-neutral-300 rounded-xl px-4 py-2.5"
                  required
                />
              </div>

              {verifiedId && (
                <div className="p-3 rounded-2xl bg-[#ebf0f8] border border-[#4865ff]/30 flex items-center gap-2 text-xs text-[#080331]">
                  <CheckCircle2 className="w-4 h-4 text-[#31ce01]" />
                  <span>
                    Partner session active: <strong>{verifiedId}</strong>
                  </span>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode('');
                    setErrorMessage(null);
                  }}
                  className="px-4 py-3.5 rounded-full border border-neutral-200 text-xs font-semibold text-[#747679]"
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
                      ? 'Verify'
                      : 'Open Dashboard'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-between text-[11px] text-[#747679]">
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-[#0f3e17]" /> NDPR Scoped Access
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#31ce01]" /> Admin Vetting Audited
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
