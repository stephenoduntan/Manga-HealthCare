'use client';

import React, { useMemo, useState } from 'react';
import {
  NIGERIA_LOCATIONS,
  WarmSkeleton,
  EmptyStateCard,
} from '@manga/design-system';
import {
  Users,
  Search,
  UserPlus,
  ShieldCheck,
  Ban,
  CheckCircle2,
  X,
  Stethoscope,
  Building2,
  User,
} from 'lucide-react';
import {
  useAdminUsers,
  useAdminOnboardUser,
  useAdminUpdateUserStatus,
} from '@/hooks/use-admin-queries';

const ROLE_TABS = [
  { key: 'ALL', label: 'All Accounts' },
  { key: 'PATIENT', label: 'Patients' },
  { key: 'CLINICIANS', label: 'Doctors & Locums' },
  { key: 'PARTNER', label: 'Partners' },
  { key: 'ADMIN', label: 'Admin Staff' },
] as const;

const STATUS_FILTERS = ['ALL', 'ACTIVE', 'PENDING', 'SUSPENDED'] as const;

export default function AdminUsersDirectoryPage() {
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  // Onboard drawer form state
  const [onboardRole, setOnboardRole] = useState<
    'PATIENT' | 'DOCTOR' | 'THERAPIST' | 'LOCUM' | 'PARTNER'
  >('PATIENT');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [locState, setLocState] = useState('Lagos');
  const [locCity, setLocCity] = useState('Lagos');
  const [sendInviteEmail, setSendInviteEmail] = useState(true);

  // Patient optional baseline bio-data
  const [bloodGroup, setBloodGroup] = useState('UNKNOWN');
  const [genotype, setGenotype] = useState('UNKNOWN');

  // Clinician fields
  const [mdcnLicense, setMdcnLicense] = useState('');
  const [specialty, setSpecialty] = useState('General Practice');
  const [degreeDetails, setDegreeDetails] = useState('MBBS');
  const [yearsExp, setYearsExp] = useState('5');
  const [consultationFee, setConsultationFee] = useState('15000');
  const [followupFee, setFollowupFee] = useState('10000');
  const [preVerify, setPreVerify] = useState(true);

  // Partner fields
  const [facilityName, setFacilityName] = useState('');
  const [facilityType, setFacilityType] = useState<'PHARMACY' | 'DIAGNOSTIC_LAB' | 'REFERRAL_CLINIC'>('PHARMACY');
  const [partnerLicense, setPartnerLicense] = useState('');
  const [facilityAddress, setFacilityAddress] = useState('');

  const { data, isLoading, error, refetch } = useAdminUsers({
    role: roleFilter,
    status: statusFilter,
    q: appliedQuery,
    page,
    limit: 20,
  });

  const onboardMutation = useAdminOnboardUser();
  const statusMutation = useAdminUpdateUserStatus();

  const items = useMemo(() => (Array.isArray(data?.items) ? data.items : []), [data]);
  const total = Number(data?.total || items.length);
  const totalPages = Math.max(1, Math.ceil(total / 20));
  const activeStateObj =
    NIGERIA_LOCATIONS.find((s) => s.state === locState) || NIGERIA_LOCATIONS[0];

  const resetDrawerFields = () => {
    setName('');
    setEmail('');
    setPhone('');
    setMdcnLicense('');
    setFacilityName('');
    setPartnerLicense('');
    setFacilityAddress('');
    setBloodGroup('UNKNOWN');
    setGenotype('UNKNOWN');
  };

  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    try {
      const payload: Record<string, any> = {
        role: onboardRole,
        name: name.trim(),
        email: email.trim() || undefined,
        phone: phone.trim(),
        location_state: locState,
        location_city: locCity,
        send_invite_email: sendInviteEmail,
      };

      if (onboardRole === 'PATIENT') {
        payload.blood_group = bloodGroup;
        payload.genotype = genotype;
      } else if (
        onboardRole === 'DOCTOR' ||
        onboardRole === 'THERAPIST' ||
        onboardRole === 'LOCUM'
      ) {
        payload.mdcn_license_number = mdcnLicense.trim() || undefined;
        payload.specialty = specialty.trim() || 'General Practice';
        payload.medical_degree_details = degreeDetails.trim() || 'MBBS';
        payload.years_experience = yearsExp ? Number(yearsExp) : 3;
        payload.consultation_fee = consultationFee ? Number(consultationFee) : 15000;
        payload.followup_fee = followupFee ? Number(followupFee) : 10000;
        payload.pre_verify = preVerify;
      } else if (onboardRole === 'PARTNER') {
        payload.facility_name = facilityName.trim() || name.trim();
        payload.facility_type = facilityType;
        payload.license_number = partnerLicense.trim() || undefined;
        payload.address = facilityAddress.trim() || `${locCity}, ${locState}`;
        payload.contact_person = name.trim();
        payload.pre_verify = preVerify;
      }

      const res: any = await onboardMutation.mutateAsync(payload);
      const createdId = res?.user?.public_id || res?.public_id || 'New Account';
      setFeedback({
        type: 'success',
        message: `Successfully onboarded ${onboardRole} (${createdId})${
          res?.invite_sent ? ' and dispatched OTP invitation email via Resend.' : '.'
        }`,
      });
      resetDrawerFields();
      setIsDrawerOpen(false);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to onboard new account.',
      });
    }
  };

  const handleStatusAction = async (userId: string, action: string) => {
    setFeedback(null);
    try {
      const res: any = await statusMutation.mutateAsync({ userId, action });
      setFeedback({
        type: 'success',
        message: res?.message || `Updated status (${action}).`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || `Failed to execute ${action}.`,
      });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Master User Governance
          </span>
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Platform Directory &amp; Multi-Role Onboarding
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Manage registered Patients, MDCN Doctors, Locum shifts, Partner Pharmacies/Labs, and directly onboard verified accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          className="bg-[#0a3922] text-white px-5 py-3 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#0f3e17] transition shrink-0 shadow-xs"
        >
          <UserPlus className="w-4 h-4 text-[#e1f4df]" />
          <span>Onboard New User</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
          }`}
        >
          <span className="font-medium">{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-3xl p-5 border border-[#efeeeb] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {ROLE_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setRoleFilter(tab.key);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${
                  roleFilter === tab.key
                    ? 'bg-[#0a3922] text-white border-[#0a3922]'
                    : 'bg-[#f8f3eb]/60 text-[#080331] border-neutral-200 hover:bg-[#f8f3eb]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#747679] font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="border border-neutral-200 rounded-xl px-3 py-1.5 bg-white font-medium"
            >
              {STATUS_FILTERS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedQuery(searchInput);
            setPage(1);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by Public ID (PAT-/DOC-/LOC-/PRT-), name, email, or phone..."
              className="w-full text-xs border border-neutral-200 rounded-xl pl-10 pr-4 py-2.5 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
            />
          </div>
          <button
            type="submit"
            className="bg-[#080331] text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:opacity-90 transition"
          >
            Search
          </button>
        </form>
      </div>

      {/* Directory Table */}
      {isLoading ? (
        <WarmSkeleton variant="table" count={5} />
      ) : error ? (
        <EmptyStateCard
          title="Unable to load platform directory"
          description={(error as Error).message}
          actionLabel="Retry"
          onAction={() => void refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyStateCard
          title="No accounts matched your filters"
          description="Try clearing the search query or switch the role/status filter above."
          actionLabel="Onboard New User"
          onAction={() => setIsDrawerOpen(true)}
        />
      ) : (
        <div className="bg-white rounded-3xl border border-[#efeeeb] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8f3eb] text-[#080331] font-semibold">
                <tr>
                  <th className="p-4">Public ID</th>
                  <th className="p-4">Name &amp; Contact</th>
                  <th className="p-4">Role / Specialty</th>
                  <th className="p-4">Location</th>
                  <th className="p-4">Verification &amp; Status</th>
                  <th className="p-4 text-right">Governance Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeeeb]">
                {items.map((u: any) => {
                  const docStatus = u.doctor_profile?.verification_status;
                  const prtStatus = u.partner_profile?.verification_status;
                  const isClinician =
                    u.role === 'DOCTOR' || u.role === 'THERAPIST' || u.role === 'LOCUM';
                  const isPartner = u.role === 'PARTNER';

                  return (
                    <tr key={u.id} className="hover:bg-[#f8f3eb]/30 transition">
                      <td className="p-4 font-mono font-bold text-[#080331] whitespace-nowrap">
                        {u.public_id}
                      </td>
                      <td className="p-4">
                        <strong className="text-[#080331] block">{u.name}</strong>
                        <span className="text-[11px] text-[#747679]">
                          {u.email || u.phone || '—'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="inline-block bg-[#ebf0f8] text-[#080331] px-2.5 py-0.5 rounded-full font-semibold text-[10px]">
                          {u.role}
                        </span>
                        {u.doctor_profile?.specialty && (
                          <span className="block text-[11px] text-[#747679] mt-1">
                            {u.doctor_profile.specialty}
                          </span>
                        )}
                        {u.partner_profile?.facility_name && (
                          <span className="block text-[11px] text-[#747679] mt-1">
                            {u.partner_profile.facility_name}
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-[#747679] whitespace-nowrap">
                        {u.location_city ? `${u.location_city}, ` : ''}
                        {u.location_state || 'Lagos'}
                      </td>
                      <td className="p-4">
                        {u.is_suspended ? (
                          <span className="inline-flex items-center gap-1 bg-[#ffede8] text-[#c93b18] px-2.5 py-0.5 rounded-full font-semibold text-[10px]">
                            <Ban className="w-3 h-3" />
                            SUSPENDED
                          </span>
                        ) : docStatus === 'PENDING' || prtStatus === 'PENDING' ? (
                          <span className="inline-block bg-[#ffede8] text-[#ff643b] px-2.5 py-0.5 rounded-full font-semibold text-[10px]">
                            PENDING VETTING
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-[#e1f4df] text-[#0f3e17] px-2.5 py-0.5 rounded-full font-semibold text-[10px]">
                            <CheckCircle2 className="w-3 h-3" />
                            ACTIVE
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right space-x-2 whitespace-nowrap">
                        {isClinician && docStatus === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => handleStatusAction(u.id, 'VERIFY_MDCN')}
                            className="bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full font-semibold hover:brightness-95 transition"
                          >
                            Verify MDCN
                          </button>
                        )}
                        {isPartner && prtStatus === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => handleStatusAction(u.id, 'VERIFY_PARTNER')}
                            className="bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full font-semibold hover:brightness-95 transition"
                          >
                            Verify Partner
                          </button>
                        )}
                        {u.is_suspended ? (
                          <button
                            type="button"
                            onClick={() => handleStatusAction(u.id, 'ACTIVATE')}
                            className="bg-[#ebf0f8] text-[#4865ff] px-3 py-1 rounded-full font-semibold hover:brightness-95 transition"
                          >
                            Reactivate
                          </button>
                        ) : (
                          u.role !== 'ADMIN' && (
                            <button
                              type="button"
                              onClick={() => handleStatusAction(u.id, 'SUSPEND')}
                              className="bg-[#ffede8] text-[#c93b18] px-3 py-1 rounded-full font-semibold hover:brightness-95 transition"
                            >
                              Suspend
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3 border-t border-[#efeeeb] flex items-center justify-between text-xs text-[#747679]">
            <span>
              Showing page {page} of {totalPages} ({total} matching accounts)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-neutral-200 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border border-neutral-200 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Role Onboarding Slide-Over Drawer */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-xl bg-white h-full overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-start justify-between border-b border-neutral-100 pb-4">
              <div>
                <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-2.5 py-0.5 rounded-full">
                  Admin Direct Onboarding
                </span>
                <h2 className="font-serif text-2xl text-[#080331] mt-1">
                  Onboard New User Account
                </h2>
                <p className="text-xs text-[#747679]">
                  Auto-generates PAT / DOC / LOC / PRT Public ID and records NDPR audit trail.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="p-2 rounded-full hover:bg-neutral-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleOnboardSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#080331] mb-1.5">
                  Account Portal Role
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {(['PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'PARTNER'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setOnboardRole(r)}
                      className={`py-2 px-2 rounded-xl border font-semibold transition flex flex-col items-center gap-1 ${
                        onboardRole === r
                          ? 'bg-[#0a3922] text-white border-[#0a3922]'
                          : 'bg-[#f8f3eb]/50 text-[#080331] border-neutral-200'
                      }`}
                    >
                      {r === 'PATIENT' ? (
                        <User className="w-3.5 h-3.5" />
                      ) : r === 'PARTNER' ? (
                        <Building2 className="w-3.5 h-3.5" />
                      ) : (
                        <Stethoscope className="w-3.5 h-3.5" />
                      )}
                      <span className="text-[10px]">{r}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    {onboardRole === 'PARTNER' ? 'Primary Contact Person Name' : 'Full Legal Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full legal name"
                    className="w-full border border-neutral-200 rounded-xl px-3 py-2.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+2348000000000"
                    className="w-full border border-neutral-200 rounded-xl px-3 py-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#080331] mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@domain.com"
                  className="w-full border border-neutral-200 rounded-xl px-3 py-2.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">State</label>
                  <select
                    value={locState}
                    onChange={(e) => {
                      const next = e.target.value;
                      setLocState(next);
                      const found = NIGERIA_LOCATIONS.find((s) => s.state === next);
                      if (found && found.cities.length > 0) setLocCity(found.cities[0] ?? next);
                    }}
                    className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-white"
                  >
                    {NIGERIA_LOCATIONS.map((s) => (
                      <option key={s.state} value={s.state}>
                        {s.state}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">City</label>
                  <select
                    value={locCity}
                    onChange={(e) => setLocCity(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-white"
                  >
                    {(activeStateObj?.cities || [locState]).map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {onboardRole === 'PATIENT' && (
                <div className="p-4 rounded-2xl bg-[#f8f3eb]/70 border border-[#efeeeb] grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">Blood Group</label>
                    <select
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className="w-full border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                    >
                      {['UNKNOWN', 'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">Genotype</label>
                    <select
                      value={genotype}
                      onChange={(e) => setGenotype(e.target.value)}
                      className="w-full border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                    >
                      {['UNKNOWN', 'AA', 'AS', 'SS', 'AC', 'SC'].map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {(onboardRole === 'DOCTOR' ||
                onboardRole === 'THERAPIST' ||
                onboardRole === 'LOCUM') && (
                <div className="p-4 rounded-2xl bg-[#f8f3eb]/70 border border-[#efeeeb] space-y-3">
                  <strong className="text-[#080331] block">Clinician MDCN &amp; Billing Setup</strong>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={mdcnLicense}
                      onChange={(e) => setMdcnLicense(e.target.value)}
                      placeholder="MDCN Folio Number"
                      className="border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                    />
                    <input
                      type="text"
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
                      placeholder="Specialty"
                      className="border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                    />
                    <input
                      type="text"
                      value={degreeDetails}
                      onChange={(e) => setDegreeDetails(e.target.value)}
                      placeholder="Degree (e.g. MBBS)"
                      className="border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                    />
                    <input
                      type="number"
                      value={yearsExp}
                      onChange={(e) => setYearsExp(e.target.value)}
                      placeholder="Years experience"
                      className="border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                    />
                    <input
                      type="number"
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
                      placeholder="Initial fee (NGN)"
                      className="border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                    />
                    <input
                      type="number"
                      value={followupFee}
                      onChange={(e) => setFollowupFee(e.target.value)}
                      placeholder="Follow-up fee (NGN)"
                      className="border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 font-semibold text-[#0f3e17] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preVerify}
                      onChange={(e) => setPreVerify(e.target.checked)}
                      className="accent-[#0a3922]"
                    />
                    <span>Pre-verify MDCN credentials immediately</span>
                  </label>
                </div>
              )}

              {onboardRole === 'PARTNER' && (
                <div className="p-4 rounded-2xl bg-[#f8f3eb]/70 border border-[#efeeeb] space-y-3">
                  <strong className="text-[#080331] block">Partner Facility Credentials</strong>
                  <input
                    type="text"
                    required
                    value={facilityName}
                    onChange={(e) => setFacilityName(e.target.value)}
                    placeholder="Accredited Facility Name"
                    className="w-full border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={facilityType}
                      onChange={(e) =>
                        setFacilityType(
                          e.target.value as 'PHARMACY' | 'DIAGNOSTIC_LAB' | 'REFERRAL_CLINIC',
                        )
                      }
                      className="border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                    >
                      <option value="PHARMACY">Pharmacy</option>
                      <option value="DIAGNOSTIC_LAB">Diagnostic Lab</option>
                      <option value="REFERRAL_CLINIC">Referral Clinic</option>
                    </select>
                    <input
                      type="text"
                      value={partnerLicense}
                      onChange={(e) => setPartnerLicense(e.target.value)}
                      placeholder="PCN / MLSCN License No."
                      className="border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                    />
                  </div>
                  <input
                    type="text"
                    value={facilityAddress}
                    onChange={(e) => setFacilityAddress(e.target.value)}
                    placeholder="Street address"
                    className="w-full border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                  />
                  <label className="inline-flex items-center gap-2 font-semibold text-[#0f3e17] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preVerify}
                      onChange={(e) => setPreVerify(e.target.checked)}
                      className="accent-[#0a3922]"
                    />
                    <span>Pre-verify facility accreditation immediately</span>
                  </label>
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-[#080331] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={sendInviteEmail}
                  onChange={(e) => setSendInviteEmail(e.target.checked)}
                  className="accent-[#0a3922]"
                />
                <span>Send onboarding OTP invitation email via Resend</span>
              </label>

              <div className="pt-4 flex justify-end gap-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-neutral-200 font-semibold text-[#080331]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={onboardMutation.isPending}
                  className="bg-[#0a3922] text-white px-6 py-2.5 rounded-full font-semibold inline-flex items-center gap-1.5 hover:bg-[#0f3e17] transition disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4 text-[#e1f4df]" />
                  <span>
                    {onboardMutation.isPending ? 'Creating Account...' : 'Create & Onboard User'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
