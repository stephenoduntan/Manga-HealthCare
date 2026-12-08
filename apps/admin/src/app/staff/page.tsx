'use client';

import React, { useEffect, useState } from 'react';
import {
  UserPlus,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Users,
  Lock,
} from 'lucide-react';
import { adminApiFetch, getAdminSession } from '@/lib/api-client';
import { useAdminStaff } from '@/hooks/use-admin-queries';

interface AdminStaffMember {
  id: string;
  public_id: string;
  name: string;
  email: string;
  rbac_role: string;
  permissions: string[];
  is_active: boolean;
}

const ALL_PERMISSIONS = [
  { id: 'live_ops', label: 'Live Queue & Locum Dispatch' },
  { id: 'verify_providers', label: 'Doctor & Partner Verification' },
  { id: 'compliance', label: 'Emergency Redirect & NDPR Audit' },
  { id: 'disputes', label: 'Booking Disputes & Refunds' },
  { id: 'analytics', label: 'Revenue & Payout Analytics' },
  { id: 'manage_admins', label: 'Invite & Manage Admin Team' },
];

const ROLE_DEFAULTS: Record<string, string[]> = {
  SUPER_ADMIN: ['manage_admins', 'live_ops', 'verify_providers', 'compliance', 'disputes', 'analytics'],
  CLINICAL_VERIFIER: ['verify_providers', 'live_ops'],
  OPS_DISPATCH: ['live_ops', 'analytics'],
  SUPPORT_AGENT: ['disputes', 'live_ops'],
  COMPLIANCE_AUDITOR: ['compliance', 'analytics'],
};

export default function AdminStaffManagementPage() {
  const [currentRbacRole, setCurrentRbacRole] = useState<string>('OPS_DISPATCH');
  const { data: queriedStaff, isLoading, refetch: loadStaff } = useAdminStaff();
  const [staffOverrides, setStaffOverrides] = useState<AdminStaffMember[] | null>(null);
  const staffList: AdminStaffMember[] =
    staffOverrides ?? (Array.isArray(queriedStaff) ? (queriedStaff as AdminStaffMember[]) : []);

  // Invite form state
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<string>('CLINICAL_VERIFIER');
  const [invitePermissions, setInvitePermissions] = useState<string[]>(
    ROLE_DEFAULTS.CLINICAL_VERIFIER || ['verify_providers', 'live_ops'],
  );
  const [isInviting, setIsInviting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const session = getAdminSession();
    const role = session?.user?.admin_profile?.rbac_role || session?.user?.rbac_role || 'OPS_DISPATCH';
    setCurrentRbacRole(role);
  }, []);

  const handleRoleChange = (nextRole: string) => {
    setInviteRole(nextRole);
    setInvitePermissions(ROLE_DEFAULTS[nextRole] || ['live_ops']);
  };

  const togglePermission = (permId: string) => {
    setInvitePermissions((prev) =>
      prev.includes(permId) ? prev.filter((p) => p !== permId) : [...prev, permId],
    );
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!inviteName.trim() || !inviteEmail.trim()) {
      setErrorMessage('Staff Full Name and official @mangahealthcare.com email are required.');
      return;
    }

    setIsInviting(true);
    const res = await adminApiFetch<{ staff?: AdminStaffMember; message?: string }>(
      '/api/v1/admin/staff/invite',
      {
        method: 'POST',
        body: JSON.stringify({
          name: inviteName.trim(),
          email: inviteEmail.trim().toLowerCase(),
          rbac_role: inviteRole,
          permissions: invitePermissions,
        }),
      },
    );
    setIsInviting(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to invite admin staff member.');
      return;
    }

    if (res.data?.staff) {
      setStaffOverrides(null);
      void loadStaff();
    }
    setSuccessMessage(res.data?.message || `Invitation emailed to ${inviteEmail.trim()}.`);
    setInviteName('');
    setInviteEmail('');
  };

  const handleToggleActive = async (member: AdminStaffMember) => {
    setErrorMessage(null);
    const res = await adminApiFetch(`/api/v1/admin/staff/${encodeURIComponent(member.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !member.is_active }),
    });
    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Unable to update staff status.');
      return;
    }
    setStaffOverrides(
      staffList.map((m) => (m.id === member.id ? { ...m, is_active: !member.is_active } : m)),
    );
    void loadStaff();
  };

  const isSuperAdmin = currentRbacRole === 'SUPER_ADMIN';

  return (
    <div className="w-full space-y-8">
      <div>
        {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          Super Admin Governance • /admin/staff
        </span> */}
        <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
          Admin Team Invitations &amp; RBAC Permissions
        </h1>
        <p className="text-xs sm:text-sm text-[#747679] mt-1">
          Only the Super Admin can invite new internal staff via Resend email and configure role-based access permissions.
        </p>
      </div>

      {!isSuperAdmin && (
        <div className="p-4 rounded-2xl bg-[#ffede8] border border-[#ff643b]/40 flex items-start gap-3 text-xs text-[#080331]">
          <Lock className="w-4 h-4 text-[#ff643b] shrink-0 mt-0.5" />
          <span>
            You are signed in as <strong>{currentRbacRole}</strong>. Inviting or modifying Admin staff is restricted to <strong>SUPER_ADMIN</strong>.
          </span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-[#ffede8] border border-[#ff643b]/40 flex items-center gap-2.5 text-xs text-[#080331]">
          <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] flex items-center gap-2.5 text-xs text-[#0f3e17] font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#31ce01] shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Invite Admin Form */}
      {isSuperAdmin && (
        <form
          onSubmit={handleInviteSubmit}
          className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-6"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100">
            <UserPlus className="w-5 h-5 text-[#0a3922]" />
            <h2 className="font-serif text-2xl text-[#080331]">Invite Admin User via Email</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                Staff Full Name *
              </label>
              <input
                type="text"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Dr. Adaobi Compliance"
                required
                className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                Staff Email <span className="text-[#ff3b3b]">*</span>
              </label>
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="staff@mangahealthcare.com"
                required
                className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                RBAC Role <span className="text-[#ff3b3b]">*</span>
              </label>
              <select
                value={inviteRole}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="w-full text-sm font-mono border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
              >
                <option value="CLINICAL VERIFIER">CLINICAL VERIFIER (/verifications)</option>
                <option value="OPS DISPATCH">OPS DISPATCH (/live-ops)</option>
                <option value="SUPPORT AGENT">SUPPORT AGENT (/disputes)</option>
                <option value="COMPLIANCE AUDITOR">COMPLIANCE AUDITOR (/compliance)</option>
                <option value="SUPER ADMIN">SUPER ADMIN (/live-ops)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331]">
              Configured Permissions
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ALL_PERMISSIONS.map((perm) => {
                const checked = invitePermissions.includes(perm.id);
                return (
                  <label
                    key={perm.id}
                    className={`p-3 rounded-2xl border text-xs flex items-center gap-2.5 cursor-pointer transition ${
                      checked ? 'bg-[#e1f4df]/50 border-[#b1dbb8] text-[#0f3e17] font-semibold' : 'bg-white border-neutral-200 text-[#747679]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePermission(perm.id)}
                      className="w-4 h-4 accent-[#0a3922]"
                    />
                    <span>{perm.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isInviting}
              className="bg-[#ff643b] text-white px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 disabled:opacity-50"
            >
              {isInviting ? 'Creating Account & Emailing Invite...' : 'Send Email Invitation'}
            </button>
          </div>
        </form>
      )}

      {/* Existing Staff List */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#4865ff]" />
            <h2 className="font-serif text-2xl text-[#080331]">Invited &amp; Active Admin Users</h2>
          </div>
          <span className="text-xs font-mono bg-[#ebf0f8] text-[#4865ff] px-3 py-1 rounded-full font-semibold">
            {isLoading ? 'Loading...' : `${staffList.length} Staff Account(s)`}
          </span>
        </div>

        <div className="border border-neutral-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#ebf0f8] text-[#080331] uppercase text-[11px] font-semibold">
              <tr>
                <th className="p-3.5">Staff ID &amp; Name</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">RBAC Role</th>
                <th className="p-3.5">Permissions</th>
                <th className="p-3.5 text-right">Access Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {staffList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-xs text-[#747679]">
                    {isLoading
                      ? 'Loading admin team accounts...'
                      : 'No admin team accounts found.'}
                  </td>
                </tr>
              ) : (
                staffList.map((member) => (
                <tr key={member.id} className="hover:bg-[#f8f3eb]/40">
                  <td className="p-3.5">
                    <strong className="text-[#080331] block">{member.name}</strong>
                    <span className="font-mono text-[11px] text-[#747679]">{member.public_id}</span>
                  </td>
                  <td className="p-3.5 font-mono">{member.email}</td>
                  <td className="p-3.5">
                    <span className="font-mono text-[11px] font-semibold bg-[#e1f4df] text-[#0f3e17] px-2.5 py-0.5 rounded-full">
                      {member.rbac_role}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <div className="flex flex-wrap gap-1">
                      {(member.permissions || []).map((p) => (
                        <span key={p} className="text-[10px] bg-[#f8f3eb] border border-neutral-200 px-2 py-0.5 rounded">
                          {p}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-3.5 text-right">
                    {isSuperAdmin && member.public_id !== 'ADM-0001' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleActive(member)}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                          member.is_active
                            ? 'bg-[#e1f4df] text-[#0f3e17]'
                            : 'bg-neutral-200 text-neutral-600'
                        }`}
                      >
                        {member.is_active ? 'Active' : 'Disabled'}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f3e17]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#31ce01]" />
                        {member.is_active ? 'Active' : 'Disabled'}
                      </span>
                    )}
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
