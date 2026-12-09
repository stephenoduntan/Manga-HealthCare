'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { WarmSkeleton, EmptyStateCard } from '@manga/design-system';
import {
  ADMIN_ROLE_METADATA,
  normalizeAdminRole,
} from '@manga/api-contract';
import {
  User,
  Lock,
  CheckCircle2,
  AlertCircle,
  Settings,
  ArrowRight,
  Phone,
} from 'lucide-react';
import {
  useAdminMyProfile,
  useUpdateAdminMyProfile,
} from '@/hooks/use-admin-queries';
import { getAdminSession, saveAdminSession } from '@/lib/api-client';

const GENDER_OPTIONS = [
  { value: '', label: 'Select gender...' },
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'NON_BINARY', label: 'Non-binary' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
] as const;

export default function AdminProfileDetailsPage() {
  const { data: profile, isLoading, error, refetch } = useAdminMyProfile();
  const updateProfile = useUpdateAdminMyProfile();

  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  useEffect(() => {
    if (!profile) return;
    setPhone(profile.phone || '');
    setGender(profile.gender || '');
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    try {
      const res: any = await updateProfile.mutateAsync({
        phone: phone.trim(),
        gender: gender || null,
      });

      const session = getAdminSession();
      if (session?.user && res?.profile) {
        saveAdminSession({
          ...session,
          user: {
            ...session.user,
          },
        });
      }

      setFeedback({
        type: 'success',
        message: res?.message || 'Phone number and gender updated successfully.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to update personal details.',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <WarmSkeleton variant="cards" count={2} />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <EmptyStateCard
        title="Unable to load Admin Profile Details"
        description={(error as Error)?.message || 'Profile information unavailable.'}
        actionLabel="Retry"
        onAction={() => void refetch()}
      />
    );
  }

  const normalizedRole = normalizeAdminRole(profile.rbac_role);
  const roleMeta = ADMIN_ROLE_METADATA[normalizedRole];

  return (
    <div className="space-y-6 pb-8">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Personal Identity • {profile.public_id}
          </span>
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Admin Profile Details
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            View your verified staff identity and assigned RBAC role. For security &amp; NDPR audit integrity, only your phone number and gender can be updated after account creation.
          </p>
        </div>

        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#f8f3eb] border border-[#efeeeb] text-xs font-semibold text-[#080331] hover:bg-neutral-200 transition shrink-0"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>Account Settings</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="font-medium">{feedback.message}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-6"
      >
        {/* Read-Only Identity Fields */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
            <Lock className="w-4 h-4 text-[#747679]" />
            <h2 className="font-serif text-xl text-[#080331] font-normal">
              Verified Identity &amp; Role (Locked)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#747679] mb-1">Full Name</label>
              <input
                type="text"
                value={profile.name || ''}
                disabled
                readOnly
                className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-neutral-100 text-[#080331] font-semibold cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#747679] mb-1">Staff Public ID</label>
              <input
                type="text"
                value={profile.public_id || ''}
                disabled
                readOnly
                className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-neutral-100 font-mono font-bold text-[#080331] cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#747679] mb-1">
                Official Email Address
              </label>
              <input
                type="email"
                value={profile.email || ''}
                disabled
                readOnly
                className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-neutral-100 font-mono text-[#080331] cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#747679] mb-1">
                Assigned RBAC Role
              </label>
              <input
                type="text"
                value={`${normalizedRole} — ${roleMeta?.displayName || ''}`}
                disabled
                readOnly
                className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-neutral-100 font-semibold text-[#0f3e17] cursor-not-allowed"
              />
            </div>
          </div>

          {roleMeta?.description && (
            <p className="text-[11px] text-[#747679] bg-[#f8f3eb]/60 px-3.5 py-2.5 rounded-xl border border-[#efeeeb]">
              <strong className="text-[#080331]">Role Mandate:</strong> {roleMeta.description}
            </p>
          )}
        </div>

        {/* Editable Fields: Phone Number & Gender Only */}
        <div className="space-y-4 pt-2 border-t border-neutral-100">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-[#0a3922]" />
            <h2 className="font-serif text-xl text-[#080331] font-normal">
              Editable Contact Details
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#080331] mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#0a3922]" />
                <span>Phone Number *</span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+2348000000000"
                className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff] font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#080331] mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white focus:outline-none focus:border-[#4865ff]"
              >
                {GENDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={updateProfile.isPending}
            className="bg-[#0a3922] text-white px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition disabled:opacity-50"
          >
            {updateProfile.isPending ? 'Saving...' : 'Save Personal Details'}
          </button>
        </div>
      </form>
    </div>
  );
}
