'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Lock,
  ShieldCheck,
  ArrowRight,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { adminApiFetch, getAdminSession, saveAdminSession } from '@/lib/api-client';
import { ADMIN_ROLE_METADATA, normalizeAdminRole } from '@manga/api-contract';
//import { PortalCapabilitiesSummary } from '@manga/portal-core/components/marketing/PortalCapabilitiesSummary';

function resolveDashboardForRbacRole(rbacRole?: string): string {
  const role = normalizeAdminRole(rbacRole);
  return ADMIN_ROLE_METADATA[role]?.defaultRoute || '/';
}

export default function AdminAuthPage() {
  const router = useRouter();
  const [staffEmail, setStaffEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [deliveryInfo, setDeliveryInfo] = useState<{
    provider?: string;
    live_delivered?: boolean;
    from_address?: string;
    email_id?: string;
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verifiedStaff, setVerifiedStaff] = useState<{
    publicId: string;
    rbacRole: string;
    route: string;
  } | null>(null);
  const [existingStaffSession, setExistingStaffSession] = useState<{
    publicId: string;
    rbacRole: string;
    route: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // const webBase = process.env.NEXT_PUBLIC_MARKETING_ORIGIN || 'http://manga-health-care.app';

  useEffect(() => {
    const existing = getAdminSession();
    if (existing?.access_token && existing?.user) {
      const assignedRole =
        existing.user.admin_profile?.rbac_role || existing.user.rbac_role || 'OPS_DISPATCH';
      setExistingStaffSession({
        publicId: existing.user.public_id,
        rbacRole: assignedRole,
        route: resolveDashboardForRbacRole(assignedRole),
      });
    }
  }, []);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = staffEmail.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid authorized admin email address.');
      return;
    }

    setIsSubmitting(true);

    // 1. Check invited admin account status
    const checkRes = await adminApiFetch<{
      exists: boolean;
      can_proceed: boolean;
      message?: string;
    }>('/api/v1/auth/check-account', {
      method: 'POST',
      body: JSON.stringify({
        identifier: trimmedEmail,
        role: 'ADMIN',
        flow: 'LOGIN',
      }),
    });

    if (!checkRes.ok) {
      if (checkRes.status !== 404) {
        setIsSubmitting(false);
        setErrorMessage(checkRes.errorMessage || 'Unable to verify staff account status.');
        return;
      }
      // Graceful fallback if deployed backend hasn't exposed /check-account yet
    } else if (checkRes.data && !checkRes.data.can_proceed) {
      setIsSubmitting(false);
      setErrorMessage(
        checkRes.data.message ||
          'No authorized admin account found for this email. Contact your Super Admin for an invitation.',
      );
      return;
    }

    // 2. Request OTP email
    const res = await adminApiFetch<{
      message?: string;
      dev_otp?: string;
      delivery?: {
        provider?: string;
        live_delivered?: boolean;
        from_address?: string;
        email_id?: string;
      };
    }>('/api/v1/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({
        identifier: trimmedEmail,
        role: 'ADMIN',
        flow: 'LOGIN',
        login_mode: 'ADMIN_EMAIL',
      }),
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to dispatch staff OTP.');
      return;
    }

    const liveDelivered = Boolean(res.data?.delivery?.live_delivered);
    setOtpSent(true);
    setDeliveryInfo(res.data?.delivery || null);
    setDevOtpHint(!liveDelivered && res.data?.dev_otp ? res.data.dev_otp : null);
    if (!liveDelivered && res.data?.dev_otp) {
      setOtpCode(res.data.dev_otp);
    } else {
      setOtpCode('');
    }
    setStatusMessage(
      res.data?.message || `Welcome back! 6-digit verification code sent to ${trimmedEmail}.`,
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
    const res = await adminApiFetch('/api/v1/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({
        identifier: staffEmail.trim().toLowerCase(),
        otp: otpCode.trim(),
        role: 'ADMIN',
        flow: 'LOGIN',
        login_mode: 'ADMIN_EMAIL',
      }),
    });
    setIsSubmitting(false);

    if (!res.ok || !res.data?.access_token) {
      setErrorMessage(res.errorMessage || 'Staff authentication failed. Check your OTP code.');
      return;
    }

    saveAdminSession(res.data);
    const assignedRole =
      res.data?.user?.admin_profile?.rbac_role || res.data?.user?.rbac_role || 'OPS_DISPATCH';
    const targetRoute = res.data?.next_route || resolveDashboardForRbacRole(assignedRole);

    setVerifiedStaff({
      publicId: res.data?.user?.public_id || 'ADM-0001',
      rbacRole: assignedRole,
      route: targetRoute,
    });

    setTimeout(() => {
      router.push(targetRoute);
    }, 650);
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* <div className="lg:col-span-6 order-2 lg:order-1">
        <PortalCapabilitiesSummary portal="admin" compact />
      </div> */}

      <div className="lg:col-span-6 order-1 lg:order-2 w-full max-w-lg mx-auto lg:mx-0 space-y-6">
        {/* <div className="bg-[#ffede8] rounded-2xl p-4 border border-[#ff643b]/35 flex items-start gap-3 text-xs text-[#080331]">
        <AlertTriangle className="w-4 h-4 text-[#ff643b] shrink-0 mt-0.5" />
        <div>
          <strong>Invite-Only Internal Portal:</strong> Only the bootstrapped Super Admin or staff invited by a Super Admin can sign in. All sessions are recorded in the NDPR{' '}
          <code className="font-mono bg-white px-1 rounded">audit_log</code>.
        </div>
      </div> */}

      {existingStaffSession && (
        <div className="bg-[#e1f4df] rounded-2xl p-4 border border-[#b1dbb8] flex flex-wrap items-center justify-between gap-3 text-xs text-[#0f3e17]">
          <span>
            Signed in as <strong>{existingStaffSession.publicId}</strong> ({existingStaffSession.rbacRole}).
          </span>
          <Link
            href={existingStaffSession.route}
            className="px-4 py-1.5 rounded-full bg-[#0a3922] text-white font-semibold hover:bg-[#0f3e17] transition"
          >
            Open Dashboard →
          </Link>
        </div>
      )}

      <div className="text-center space-y-2">
        {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          admin.mangahealthcare.com/auth
        </span> */}
        <h1 className="font-serif text-3xl text-[#080331] font-normal">
          Manga HealthCare Admin Portal
        </h1>
        <p className="text-xs text-[#747679]">
          Sign in with your invited email. You will be routed automatically based on your assigned role after verification.
          {/* <code className="font-mono">@mangahealthcare.com</code>  */}
        </p>
      </div>

      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.08)] space-y-5">
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-[#ffede8] border border-[#ff643b]/40 flex items-start gap-2.5 text-xs text-[#080331]">
            <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1.5">
                Staff Email <span className="text-[#ff3b3b]">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#747679] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="admin@mangahealthcare.com"
                  required
                  className="w-full text-sm border border-neutral-200 rounded-xl pl-10 pr-4 py-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#ff643b] text-white py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition disabled:opacity-50"
            >
              {isSubmitting ? 'Checking Staff Access & Sending OTP...' : 'Continue →'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            {/* <div className="p-3.5 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] space-y-1.5 text-xs text-[#0f3e17]">
              <div className="font-semibold">Welcome back!</div>
              <p>{statusMessage}</p>
              {deliveryInfo?.live_delivered && (
                <div className="text-[11px] font-mono bg-white/80 px-2.5 py-1 rounded border border-[#b1dbb8]">
                  Delivered via Resend ({deliveryInfo.from_address || 'verified domain'})
                </div>
              )}
              {devOtpHint && !deliveryInfo?.live_delivered && (
                <span className="inline-block font-mono font-bold bg-white px-2 py-0.5 rounded">
                  Sandbox OTP: {devOtpHint}
                </span>
              )}
            </div> */}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#080331]">
                  Verification OTP <span className="text-[#ff3b3b]">*</span>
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

            {verifiedStaff && (
              <div className="p-3.5 rounded-2xl bg-[#ebf0f8] border border-[#4865ff]/30 flex items-center gap-2 text-xs text-[#080331]">
                <CheckCircle2 className="w-4 h-4 text-[#31ce01] shrink-0" />
                <span>
                  Authorized as <strong>{verifiedStaff.publicId}</strong> ({verifiedStaff.rbacRole}). Opening {verifiedStaff.route}...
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
                <span>{isSubmitting ? 'Verifying...' : 'Verify'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        <div className="pt-3 border-t border-neutral-100 flex items-center justify-between text-[11px] text-[#747679]">
          <span className="inline-flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-[#0f3e17]" /> Role-Routed RBAC
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#31ce01]" /> NDPR Logged
          </span>
        </div>
      </div>

      {/* <div className="text-center text-[11px] text-[#747679] space-x-3">
        <span>Not internal staff? Go to:</span>
        <a href={webBase} className="text-[#4865ff] hover:underline">Patients</a>
        <span>•</span>
        <a href={`${webBase}/doctor`} className="text-[#4865ff] hover:underline">Doctors</a>
        <span>•</span>
        <a href={`${webBase}/partner`} className="text-[#4865ff] hover:underline">Partners</a>
      </div> */}
      </div>
    </div>
  );
}
