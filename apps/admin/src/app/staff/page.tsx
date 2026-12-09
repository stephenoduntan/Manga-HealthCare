'use client';

import React, { useEffect, useState } from 'react';
import {
  ADMIN_PERMISSION_GROUPS,
  ADMIN_ROLE_METADATA,
  ADMIN_ROLE_PERMISSIONS,
  AdminRole,
  AdminRoleEnum,
  normalizeAdminRole,
} from '@manga/api-contract';
import {
  UserPlus,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Users,
  Lock,
  Eye,
  X,
  Mail,
  Phone,
  Ban,
} from 'lucide-react';
import { adminApiFetch, getAdminSession } from '@/lib/api-client';
import { useAdminStaff } from '@/hooks/use-admin-queries';

interface AdminStaffMember {
  id: string;
  public_id: string;
  name: string;
  email: string;
  phone?: string | null;
  gender?: string | null;
  rbac_role: string;
  raw_rbac_role?: string;
  permissions: string[];
  is_active: boolean;
  created_at?: string;
}

export default function AdminStaffManagementPage() {
  const [currentRbacRole, setCurrentRbacRole] = useState<AdminRole>('SUPPORT_AGENT');
  const { data: queriedStaff, isLoading, refetch: loadStaff } = useAdminStaff();
  const [staffOverrides, setStaffOverrides] = useState<AdminStaffMember[] | null>(null);
  const staffList: AdminStaffMember[] =
    staffOverrides ?? (Array.isArray(queriedStaff) ? (queriedStaff as AdminStaffMember[]) : []);

  // Invite form state
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<AdminRole>('CLINICAL_DIRECTOR');
  const [invitePermissions, setInvitePermissions] = useState<string[]>(
    ADMIN_ROLE_PERMISSIONS.CLINICAL_DIRECTOR,
  );
  const [isInviting, setIsInviting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Selected member details drawer state
  const [selectedMember, setSelectedMember] = useState<AdminStaffMember | null>(null);
  const [editRole, setEditRole] = useState<AdminRole>('OPS_MANAGER');
  const [editPermissions, setEditPermissions] = useState<string[]>([]);
  const [isSavingMember, setIsSavingMember] = useState(false);

  useEffect(() => {
    const session = getAdminSession();
    const role = session?.user?.admin_profile?.rbac_role || session?.user?.rbac_role;
    setCurrentRbacRole(normalizeAdminRole(role));
  }, []);

  const handleRoleChange = (nextRole: AdminRole) => {
    setInviteRole(nextRole);
    setInvitePermissions(ADMIN_ROLE_PERMISSIONS[nextRole] || []);
  };

  const togglePermission = (permKey: string) => {
    setInvitePermissions((prev) =>
      prev.includes(permKey) ? prev.filter((p) => p !== permKey) : [...prev, permKey],
    );
  };

  const openMemberDetails = (member: AdminStaffMember) => {
    const normRole = normalizeAdminRole(member.rbac_role);
    setSelectedMember(member);
    setEditRole(normRole);
    setEditPermissions(
      Array.isArray(member.permissions) && member.permissions.length > 0
        ? member.permissions
        : ADMIN_ROLE_PERMISSIONS[normRole] || [],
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
    setSuccessMessage(null);
    const res = await adminApiFetch(`/api/v1/admin/staff/${encodeURIComponent(member.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !member.is_active }),
    });
    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Unable to update staff status.');
      return;
    }
    const nextActive = !member.is_active;
    setStaffOverrides(
      staffList.map((m) => (m.id === member.id ? { ...m, is_active: nextActive } : m)),
    );
    if (selectedMember?.id === member.id) {
      setSelectedMember({ ...selectedMember, is_active: nextActive });
    }
    setSuccessMessage(
      `${member.name} (${member.public_id}) is now ${nextActive ? 'Active' : 'Suspended'}.`,
    );
    void loadStaff();
  };

  const handleSaveMemberRbac = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;
    setIsSavingMember(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const res = await adminApiFetch(`/api/v1/admin/staff/${encodeURIComponent(selectedMember.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        rbac_role: editRole,
        permissions: editPermissions,
      }),
    });
    setIsSavingMember(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to update staff role and permissions.');
      return;
    }

    setStaffOverrides(null);
    setSelectedMember({
      ...selectedMember,
      rbac_role: editRole,
      permissions: editPermissions,
    });
    setSuccessMessage(`Updated RBAC role (${editRole}) and permissions for ${selectedMember.name}.`);
    void loadStaff();
  };

  const isSuperAdmin = currentRbacRole === 'SUPER_ADMIN';

  return (
    <div className="w-full space-y-6 pb-8">
      <div>
        {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          Team &amp; Granular RBAC Governance
        </span> */}
        <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
          Team Management
        </h1>
        <p className="text-xs sm:text-sm text-[#747679] mt-1">
          6-role NDPR &amp; MDCN governance hierarchy across all 11 Admin portal modules. Click any staff member to inspect credentials or update access.
        </p>
      </div>

      {!isSuperAdmin && (
        <div className="p-4 rounded-xl bg-[#ffede8] border border-[#ff643b]/40 flex items-start gap-3 text-xs text-[#080331]">
          <Lock className="w-4 h-4 text-[#ff643b] shrink-0 mt-0.5" />
          <span>
            You are signed in as <strong>{ADMIN_ROLE_METADATA[currentRbacRole]?.displayName || currentRbacRole}</strong>. Inviting or modifying Admin staff roles is restricted to <strong>SUPER_ADMIN</strong>.
          </span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-[#ffede8] border border-[#ff643b]/40 flex items-center gap-2.5 text-xs text-[#080331]">
          <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-xl bg-[#e1f4df] border border-[#b1dbb8] flex items-center gap-2.5 text-xs text-[#0f3e17] font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#31ce01] shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Invite Admin Form */}
      {isSuperAdmin && (
        <form
          onSubmit={handleInviteSubmit}
          className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-6"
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
                placeholder="e.g. Dr. Adaobi Nwosu"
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
                onChange={(e) => handleRoleChange(e.target.value as AdminRole)}
                className="w-full text-sm font-mono border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
              >
                {AdminRoleEnum.options.map((roleKey) => (
                  <option key={roleKey} value={roleKey}>
                    {roleKey} — {ADMIN_ROLE_METADATA[roleKey].shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#f8f3eb]/60 border border-[#efeeeb] text-xs text-[#747679]">
            <strong className="text-[#080331] block mb-0.5">
              {ADMIN_ROLE_METADATA[inviteRole]?.displayName}:
            </strong>
            <span>{ADMIN_ROLE_METADATA[inviteRole]?.description}</span>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331]">
                Granular Permissions ({invitePermissions.length} selected)
              </label>
              <button
                type="button"
                onClick={() => setInvitePermissions(ADMIN_ROLE_PERMISSIONS[inviteRole] || [])}
                className="text-xs font-semibold text-[#4865ff] hover:underline"
              >
                Reset to {inviteRole} defaults
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ADMIN_PERMISSION_GROUPS.map((group) => (
                <div
                  key={group.section}
                  className="p-3.5 rounded-xl border border-neutral-200 bg-[#f8f3eb]/25 space-y-2"
                >
                  <strong className="text-xs text-[#080331] block border-b border-neutral-200/70 pb-1.5">
                    {group.section}
                  </strong>
                  <div className="space-y-1.5">
                    {group.items.map((perm) => {
                      const checked = invitePermissions.includes(perm.key);
                      return (
                        <label
                          key={perm.key}
                          className="flex items-start gap-2 text-[11px] cursor-pointer text-[#222326]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePermission(perm.key)}
                            className="mt-0.5 w-3.5 h-3.5 accent-[#0a3922]"
                          />
                          <span className={checked ? 'font-medium text-[#0f3e17]' : 'text-[#747679]'}>
                            {perm.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isInviting}
              className="bg-[#ff643b] text-white px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 disabled:opacity-50"
            >
              {isInviting ? 'Creating Account & Emailing Invite...' : 'Send Invitation'}
            </button>
          </div>
        </form>
      )}

      {/* Existing Staff List */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#4865ff]" />
            <h2 className="font-serif text-2xl text-[#080331]">Invited &amp; Active Admin Team</h2>
          </div>
          <span className="text-xs font-mono bg-[#ebf0f8] text-[#4865ff] px-3 py-1 rounded-full font-semibold">
            {isLoading ? 'Loading...' : `${staffList.length} Staff Account(s)`}
          </span>
        </div>

        <div className="border border-neutral-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#ebf0f8] text-[#080331] uppercase text-[11px] font-semibold">
              <tr>
                <th className="p-3.5">Staff ID &amp; Name</th>
                <th className="p-3.5">Email &amp; Phone</th>
                <th className="p-3.5">RBAC Role</th>
                <th className="p-3.5">Permissions Scope</th>
                <th className="p-3.5 text-right">Details &amp; Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {staffList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-xs text-[#747679]">
                    {isLoading ? 'Loading admin team accounts...' : 'No admin team accounts found.'}
                  </td>
                </tr>
              ) : (
                staffList.map((member) => {
                  const normRole = normalizeAdminRole(member.rbac_role);
                  return (
                    <tr
                      key={member.id}
                      onClick={() => openMemberDetails(member)}
                      className="hover:bg-[#f8f3eb]/40 cursor-pointer transition"
                    >
                      <td className="p-3.5">
                        <strong className="text-[#080331] block">{member.name}</strong>
                        <span className="font-mono text-[11px] text-[#747679]">
                          {member.public_id}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="font-mono block text-[#080331]">{member.email}</span>
                        {member.phone && (
                          <span className="font-mono text-[11px] text-[#747679]">{member.phone}</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span className="font-mono text-[11px] font-semibold bg-[#e1f4df] text-[#0f3e17] px-2.5 py-0.5 rounded-full inline-block">
                          {normRole}
                        </span>
                        <span className="block text-[10px] text-[#747679] mt-0.5">
                          {ADMIN_ROLE_METADATA[normRole]?.displayName}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="text-[11px] font-semibold text-[#080331] block">
                          {(member.permissions || []).length} permission key(s)
                        </span>
                        <span className="text-[10px] text-[#747679] line-clamp-1">
                          {(member.permissions || []).slice(0, 3).join(', ')}
                          {(member.permissions || []).length > 3 ? '...' : ''}
                        </span>
                      </td>
                      <td
                        className="p-3.5 text-right space-x-2 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openMemberDetails(member)}
                          className="px-3 py-1 rounded-full bg-white border border-neutral-200 text-[#080331] text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#f8f3eb]"
                        >
                          <Eye className="w-3 h-3 text-[#4865ff]" />
                          <span>Details</span>
                        </button>

                        {isSuperAdmin && member.public_id !== 'ADM-0001' ? (
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(member)}
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                              member.is_active
                                ? 'bg-[#e1f4df] text-[#0f3e17]'
                                : 'bg-[#ffede8] text-[#c93b18]'
                            }`}
                          >
                            {member.is_active ? 'Active' : 'Suspended'}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f3e17]">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#31ce01]" />
                            {member.is_active ? 'Active' : 'Disabled'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Team Member Details & RBAC Management Drawer */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-start justify-between border-b border-neutral-100 pb-4">
              <div>
                {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-2.5 py-0.5 rounded-full">
                  Team Member Access Dossier
                </span> */}
                <h2 className="font-serif text-2xl text-[#080331] mt-1">{selectedMember.name}</h2>
                <p className="text-xs font-mono text-[#747679]">
                  {selectedMember.public_id} • {normalizeAdminRole(selectedMember.rbac_role)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="p-2 rounded-full hover:bg-neutral-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Identity & Status Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#f8f3eb]/60 border border-[#efeeeb] space-y-1">
                <span className="text-[10px] uppercase font-semibold text-[#747679] flex items-center gap-1">
                  <Mail className="w-3 h-3" /> Official Email
                </span>
                <strong className="font-mono text-[#080331] block">{selectedMember.email}</strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#f8f3eb]/60 border border-[#efeeeb] space-y-1">
                <span className="text-[10px] uppercase font-semibold text-[#747679] flex items-center gap-1">
                  <Phone className="w-3 h-3" /> Phone &amp; Status
                </span>
                <strong className="font-mono text-[#080331] block">
                  {selectedMember.phone || 'Not recorded'} •{' '}
                  <span className={selectedMember.is_active ? 'text-[#0f3e17]' : 'text-[#ff643b]'}>
                    {selectedMember.is_active ? 'ACTIVE' : 'SUSPENDED'}
                  </span>
                </strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#f8f3eb]/60 border border-[#efeeeb] space-y-1">
                <span className="text-[10px] uppercase font-semibold text-[#747679] flex items-center gap-1">
                  <Users className="w-3 h-3" /> Gender
                </span>
                <strong className="text-[#080331] block">
                  {selectedMember.gender || 'Not specified'}
                </strong>
              </div>
            </div>

            {/* Governance Actions for Lower-Level Access / Role Assignment */}
            <form onSubmit={handleSaveMemberRbac} className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-neutral-100">
                <strong className="text-sm text-[#080331]">
                  Assigned Role &amp; Section Permissions
                </strong>
                {isSuperAdmin && selectedMember.public_id !== 'ADM-0001' && (
                  <button
                    type="button"
                    onClick={() => void handleToggleActive(selectedMember)}
                    className={`px-4 py-1.5 rounded-full font-semibold inline-flex items-center gap-1.5 ${
                      selectedMember.is_active
                        ? 'bg-[#ffede8] text-[#c93b18]'
                        : 'bg-[#e1f4df] text-[#0f3e17]'
                    }`}
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>
                      {selectedMember.is_active ? 'Suspend Staff Access' : 'Reactivate Staff Access'}
                    </span>
                  </button>
                )}
              </div>

              <div>
                <label className="block font-semibold text-[#080331] mb-1">Admin Role</label>
                <select
                  value={editRole}
                  disabled={!isSuperAdmin || selectedMember.public_id === 'ADM-0001'}
                  onChange={(e) => {
                    const next = e.target.value as AdminRole;
                    setEditRole(next);
                    setEditPermissions(ADMIN_ROLE_PERMISSIONS[next] || []);
                  }}
                  className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-white font-mono disabled:opacity-60"
                >
                  {AdminRoleEnum.options.map((r) => (
                    <option key={r} value={r}>
                      {r} — {ADMIN_ROLE_METADATA[r].displayName}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#747679] mt-1">
                  {ADMIN_ROLE_METADATA[editRole]?.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-1">
                {ADMIN_PERMISSION_GROUPS.map((group) => (
                  <div
                    key={group.section}
                    className="p-3 rounded-xl border border-neutral-200 bg-[#f8f3eb]/25 space-y-1.5"
                  >
                    <strong className="text-[11px] text-[#080331] block">{group.section}</strong>
                    {group.items.map((perm) => {
                      const checked =
                        editRole === 'SUPER_ADMIN' || editPermissions.includes(perm.key);
                      return (
                        <label
                          key={perm.key}
                          className="flex items-start gap-2 text-[11px] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            disabled={!isSuperAdmin || editRole === 'SUPER_ADMIN'}
                            checked={checked}
                            onChange={() =>
                              setEditPermissions((prev) =>
                                prev.includes(perm.key)
                                  ? prev.filter((p) => p !== perm.key)
                                  : [...prev, perm.key],
                              )
                            }
                            className="mt-0.5 w-3.5 h-3.5 accent-[#0a3922]"
                          />
                          <span className={checked ? 'text-[#0f3e17] font-medium' : 'text-[#747679]'}>
                            {perm.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ))}
              </div>

              {isSuperAdmin && selectedMember.public_id !== 'ADM-0001' && (
                <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
                  <button
                    type="button"
                    onClick={() => setSelectedMember(null)}
                    className="px-4 py-2 rounded-full border border-neutral-200 font-semibold"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingMember}
                    className="bg-[#0a3922] text-white px-5 py-2.5 rounded-full font-semibold hover:bg-[#0f3e17] disabled:opacity-50"
                  >
                    {isSavingMember ? 'Updating Access...' : 'Save Role & Permissions'}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
