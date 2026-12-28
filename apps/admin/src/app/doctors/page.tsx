'use client';

import React, { useMemo, useState } from 'react';
import { WarmSkeleton, EmptyStateCard } from '@manga/design-system';
import {
  ShieldCheck,
  UserCheck,
  XCircle,
  FileText,
  GraduationCap,
  Building2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Eye,
  Mail,
  X,
  ExternalLink,
} from 'lucide-react';
import { getSpecialtyMeta } from '@manga/portal-core/lib/clinician-specialties';
import { adminApiFetch } from '@/lib/api-client';
import {
  useAdminVerifications,
  useAdminSendVerificationFeedback,
} from '@/hooks/use-admin-queries';

interface DoctorVerificationItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  mdcnLicenseNumber: string;
  medicalDegree: string;
  specialty: string;
  yearsExperience: number | null;
  submittedAt: string;
  certificateUrl: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  publicId?: string;
  isLocum?: boolean;
  bio?: string | null;
  languages?: string[];
  consultationFee?: number | string | null;
  followupFee?: number | string | null;
  availabilitySchedule?: unknown;
  rejectionReason?: string | null;
}

interface PartnerVerificationItem {
  id: string;
  facilityName: string;
  facilityType: string;
  email: string;
  phone: string;
  contactPerson: string;
  licenseNumber: string;
  certificateUrl: string;
  address: string;
  city: string;
  state: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  publicId?: string;
  availabilitySchedule?: unknown;
  rejectionReason?: string | null;
  submittedAt: string;
}

function formatSchedulePreview(schedule: unknown): string {
  if (!schedule) return 'Not submitted yet';
  if (typeof schedule === 'string') return schedule;
  try {
    return JSON.stringify(schedule, null, 2);
  } catch {
    return 'Provided';
  }
}

export default function AdminDoctorVettingPage() {
  const [activeTab, setActiveTab] = useState<'DOCTORS' | 'PARTNERS'>('DOCTORS');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'VERIFIED' | 'REJECTED'>('ALL');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [inspectedTarget, setInspectedTarget] = useState<
    | { kind: 'DOCTOR'; item: DoctorVerificationItem }
    | { kind: 'PARTNER'; item: PartnerVerificationItem }
    | null
  >(null);
  const [feedbackSubject, setFeedbackSubject] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const {
    data,
    isLoading,
    error: queryError,
    refetch: loadVerifications,
  } = useAdminVerifications();

  const feedbackMutation = useAdminSendVerificationFeedback();

  const doctors: DoctorVerificationItem[] = useMemo(() => {
    const raw = Array.isArray(data?.doctors) ? data.doctors : [];
    return raw.map((d: any) => ({
      id: d.id,
      name: d.user?.name || 'Clinician',
      email: d.user?.email || '',
      phone: d.user?.phone || '—',
      mdcnLicenseNumber: d.mdcn_license_number || 'PENDING_MDCN',
      medicalDegree: d.medical_degree_details || 'Not submitted yet',
      specialty: d.specialty || 'General Practice',
      yearsExperience: typeof d.years_experience === 'number' ? d.years_experience : null,
      submittedAt: d.user?.created_at
        ? new Date(d.user.created_at).toLocaleString()
        : 'Recent',
      certificateUrl: d.license_document_url || '',
      status:
        d.verification_status === 'VERIFIED'
          ? 'VERIFIED'
          : d.verification_status === 'REJECTED'
          ? 'REJECTED'
          : 'PENDING',
      publicId: d.user?.public_id,
      isLocum: Boolean(d.is_locum),
      bio: d.bio || null,
      languages: Array.isArray(d.languages) ? d.languages : ['English'],
      consultationFee: d.consultation_fee,
      followupFee: d.followup_fee,
      availabilitySchedule: d.availability_schedule,
      rejectionReason: d.rejection_reason || null,
    }));
  }, [data]);

  const partners: PartnerVerificationItem[] = useMemo(() => {
    const raw = Array.isArray(data?.partners) ? data.partners : [];
    return raw.map((p: any) => ({
      id: p.id,
      facilityName: p.facility_name || p.user?.name || 'Partner Facility',
      facilityType: p.facility_type || 'PHARMACY',
      email: p.user?.email || '',
      phone: p.user?.phone || '—',
      contactPerson: p.contact_person || p.user?.name || '—',
      licenseNumber: p.license_number || 'Pending License',
      certificateUrl: p.license_document_url || '',
      address: [p.address, p.city, p.state].filter(Boolean).join(', ') || 'Address pending',
      city: p.city || '—',
      state: p.state || '—',
      status:
        p.verification_status === 'VERIFIED'
          ? 'VERIFIED'
          : p.verification_status === 'REJECTED'
          ? 'REJECTED'
          : 'PENDING',
      publicId: p.user?.public_id,
      availabilitySchedule: p.availability_schedule,
      rejectionReason: p.rejection_reason || null,
      submittedAt: p.created_at ? new Date(p.created_at).toLocaleString() : 'Recent',
    }));
  }, [data]);

  const effectiveError = errorMessage || (queryError ? (queryError as Error).message : null);

  const handleApproveDoctor = async (id: string) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await adminApiFetch<{ public_id?: string; message?: string }>(
      `/api/v1/admin/verifications/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: 'VERIFIED' }),
      },
    );
    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to verify clinician.');
      return;
    }
    setStatusMessage(res.data?.message || 'Doctor MDCN credentials verified and emailed.');
    setInspectedTarget(null);
    void loadVerifications();
  };

  const handleRejectDoctor = async (id: string) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await adminApiFetch(
      `/api/v1/admin/verifications/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'REJECTED',
          reason: feedbackMessage.trim() || 'MDCN certificate requires clarification or re-upload',
        }),
      },
    );
    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to reject clinician application.');
      return;
    }
    setStatusMessage('Credential submission marked as REJECTED and clinician notified.');
    setInspectedTarget(null);
    void loadVerifications();
  };

  const handlePartnerAction = async (id: string, status: 'VERIFIED' | 'REJECTED') => {
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await adminApiFetch<{ message?: string }>(
      `/api/v1/admin/verifications/partners/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          reason:
            status === 'REJECTED'
              ? feedbackMessage.trim() || 'Facility regulatory document requires review'
              : undefined,
        }),
      },
    );
    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to update partner verification.');
      return;
    }
    setStatusMessage(res.data?.message || `Partner verification updated to ${status}.`);
    setInspectedTarget(null);
    void loadVerifications();
  };

  const handleSendCredentialFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedTarget || !feedbackMessage.trim()) return;
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res: any = await feedbackMutation.mutateAsync({
        profileId: inspectedTarget.item.id,
        entity_type: inspectedTarget.kind,
        subject: feedbackSubject.trim() || undefined,
        message: feedbackMessage.trim(),
      });
      setStatusMessage(res?.message || 'Credential feedback emailed to applicant.');
      setFeedbackSubject('');
      setFeedbackMessage('');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to email credential feedback.');
    }
  };

  const openInspector = (
    kind: 'DOCTOR' | 'PARTNER',
    item: DoctorVerificationItem | PartnerVerificationItem,
  ) => {
    setFeedbackSubject('');
    setFeedbackMessage('');
    if (kind === 'DOCTOR') {
      setInspectedTarget({ kind: 'DOCTOR', item: item as DoctorVerificationItem });
    } else {
      setInspectedTarget({ kind: 'PARTNER', item: item as PartnerVerificationItem });
    }
  };

  const filteredDoctors = doctors.filter((d) =>
    statusFilter === 'ALL' ? true : d.status === statusFilter,
  );
  const filteredPartners = partners.filter((p) =>
    statusFilter === 'ALL' ? true : p.status === statusFilter,
  );

  return (
    <div className="w-full space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
        <div>
          {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Clinical &amp; Facility Vetting
          </span> */}
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
            Clinical &amp; Facility Vetting
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Inspect full submitted credentials, verify licenses, or email missing-document feedback directly to applicants.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => void loadVerifications()}
            className="bg-white border border-neutral-200 px-4 py-2 rounded-full text-xs font-semibold text-[#080331] hover:bg-[#f8f3eb] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            {/* <span>Sync</span> */}
          </button>

          <div className="bg-white p-1.5 rounded-2xl border border-[#efeeeb] flex gap-1 min-w-max">
            <button
              type="button"
              onClick={() => setActiveTab('DOCTORS')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === 'DOCTORS' ? 'bg-[#0a3922] text-white' : 'text-[#747679]'
              }`}
            >
              Doctors ({doctors.filter((d) => d.status === 'PENDING').length} pending)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('PARTNERS')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === 'PARTNERS' ? 'bg-[#0a3922] text-white' : 'text-[#747679]'
              }`}
            >
              Partners ({partners.filter((p) => p.status === 'PENDING').length} pending)
            </button>
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'PENDING', 'VERIFIED', 'REJECTED'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              statusFilter === status
                ? 'bg-[#080331] text-white border-[#080331]'
                : 'bg-white text-[#747679] border-neutral-200 hover:bg-[#f8f3eb]'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {effectiveError && (
        <div className="p-4 rounded-lg bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0" />
          <span>{effectiveError}</span>
        </div>
      )}

      {statusMessage && (
        <div className="p-4 rounded-lg bg-[#e1f4df] border border-[#b1dbb8] text-xs text-[#0f3e17] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#31ce01] shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {isLoading ? (
        <WarmSkeleton variant="cards" count={3} />
      ) : activeTab === 'DOCTORS' ? (
        <div className="bg-white rounded-xl p-6 sm:p-8 space-y-4">
          {filteredDoctors.length === 0 ? (
            <EmptyStateCard
              title="No clinician profiles match this filter"
              description="Submitted MDCN doctor and locum applications will appear here in real time."
            />
          ) : (
            filteredDoctors.map((doc) => (
              <div
                key={doc.id}
                className={`p-6 rounded-lg border transition-all ${
                  doc.status === 'VERIFIED'
                    ? 'bg-[#e1f4df]/40 border-[#b1dbb8]'
                    : doc.status === 'REJECTED'
                    ? 'bg-neutral-50 border-neutral-200 opacity-80'
                    : 'bg-[#f8f3eb]/60 border-neutral-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl text-[#080331] font-normal">{doc.name}</h3>
                      <span className="font-mono text-xs font-bold text-[#080331] bg-white px-2 py-0.5 rounded border border-neutral-200">
                        {doc.mdcnLicenseNumber}
                      </span>
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          doc.status === 'VERIFIED'
                            ? 'bg-[#0a3922] text-white'
                            : doc.status === 'REJECTED'
                            ? 'bg-neutral-200 text-neutral-600'
                            : 'bg-[#ffca00]/20 text-[#080331] border border-[#ffca00]'
                        }`}
                      >
                        {doc.status}
                      </span>
                      {doc.publicId && (
                        <span className="font-mono text-[11px] text-[#4865ff]">
                          {doc.publicId}
                        </span>
                      )}
                      {doc.isLocum && (
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#ebf0f8] text-[#4865ff]">
                          LOCUM
                        </span>
                      )}
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-[#0f3e17]">
                        {getSpecialtyMeta(doc.specialty).regulatoryBody}
                      </span>
                    </div>

                    <p className="text-xs text-[#222326]">
                      <GraduationCap className="w-3.5 h-3.5 inline mr-1 text-[#4865ff]" />
                      <strong>Degrees:</strong> {doc.medicalDegree}
                      {doc.yearsExperience !== null ? ` (${doc.yearsExperience} yrs)` : ''} •{' '}
                      {doc.specialty}
                    </p>
                    <p className="text-xs text-[#747679]">
                      <FileText className="w-3.5 h-3.5 inline mr-1" />
                      {doc.email || 'No email'} • {doc.phone} • Submitted {doc.submittedAt}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openInspector('DOCTOR', doc)}
                      className="px-4 py-2 rounded-full bg-white border border-neutral-200 text-[#080331] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#f8f3eb] transition"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#4865ff]" />
                      <span>View Credentials</span>
                    </button>

                    {doc.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleRejectDoctor(doc.id)}
                          className="px-4 py-2 rounded-full border border-[#ff643b]/40 text-[#ff643b] text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveDoctor(doc.id)}
                          className="bg-[#0a3922] text-white px-5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-[#31ce01]" /> Approve {getSpecialtyMeta(doc.specialty).regulatoryBody}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-4">
          {filteredPartners.length === 0 ? (
            <EmptyStateCard
              title="No partner facilities match this filter"
              description="Submitted Pharmacy, Diagnostic Lab, and Referral Clinic accreditations will appear here."
            />
          ) : (
            filteredPartners.map((p) => (
              <div
                key={p.id}
                className={`p-6 rounded-lg border transition-all ${
                  p.status === 'VERIFIED'
                    ? 'bg-[#e1f4df]/40 border-[#b1dbb8]'
                    : p.status === 'REJECTED'
                    ? 'bg-neutral-50 border-neutral-200 opacity-80'
                    : 'bg-[#f8f3eb]/60 border-neutral-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Building2 className="w-4 h-4 text-[#4865ff]" />
                      <h3 className="font-serif text-xl text-[#080331] font-normal">
                        {p.facilityName}
                      </h3>
                      <span className="font-mono text-xs bg-white px-2 py-0.5 rounded border border-neutral-200">
                        {p.licenseNumber}
                      </span>
                      <span className="text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-white border border-neutral-200">
                        {p.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#222326]">
                      Type: <strong>{p.facilityType}</strong> • Address: {p.address}
                    </p>
                    <p className="text-xs text-[#747679]">
                      Contact: {p.contactPerson} • {p.email || 'No email'} • {p.phone}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openInspector('PARTNER', p)}
                      className="px-4 py-2 rounded-full bg-white border border-neutral-200 text-[#080331] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#f8f3eb] transition"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#4865ff]" />
                      <span>View Credentials / Message</span>
                    </button>

                    {p.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handlePartnerAction(p.id, 'REJECTED')}
                          className="px-4 py-2 rounded-full border border-[#ff643b]/40 text-[#ff643b] text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePartnerAction(p.id, 'VERIFIED')}
                          className="bg-[#0a3922] text-white px-5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-[#31ce01]" /> Approve Facility
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Credential Inspector & Email Feedback Drawer */}
      {inspectedTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-start justify-between border-b border-neutral-100 pb-4">
              <div>
                {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-2.5 py-0.5 rounded-full">
                  {inspectedTarget.kind === 'DOCTOR' ? 'Clinician Dossier' : 'Partner Facility Dossier'}
                </span> */}
                <h2 className="font-serif text-2xl text-[#080331] mt-1">
                  {inspectedTarget.kind === 'DOCTOR'
                    ? inspectedTarget.item.name
                    : inspectedTarget.item.facilityName}
                </h2>
                <p className="text-xs text-[#747679] font-mono">
                  {inspectedTarget.item.publicId || inspectedTarget.item.id} • Status:{' '}
                  {inspectedTarget.item.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedTarget(null)}
                className="p-2 rounded-full hover:bg-neutral-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Full Credentials Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {inspectedTarget.kind === 'DOCTOR' ? (
                <>
                  <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      MDCN Practicing License
                    </span>
                    <strong className="font-mono text-[#080331]">
                      {inspectedTarget.item.mdcnLicenseNumber}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Specialty &amp; Experience
                    </span>
                    <strong className="text-[#080331]">
                      {inspectedTarget.item.specialty}
                      {inspectedTarget.item.yearsExperience !== null
                        ? ` • ${inspectedTarget.item.yearsExperience} yrs`
                        : ''}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb] sm:col-span-2">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Medical Degree &amp; Qualifications
                    </span>
                    <strong className="text-[#080331]">{inspectedTarget.item.medicalDegree}</strong>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Email &amp; Phone
                    </span>
                    <span className="text-[#080331] block">
                      {inspectedTarget.item.email || 'Not provided'}
                    </span>
                    <span className="font-mono text-[#747679]">{inspectedTarget.item.phone}</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Consultation Fees (NGN)
                    </span>
                    <strong className="text-[#080331]">
                      Initial: ₦{Number(inspectedTarget.item.consultationFee || 0).toLocaleString()} • Follow-up: ₦
                      {Number(inspectedTarget.item.followupFee || 0).toLocaleString()}
                    </strong>
                  </div>
                  {inspectedTarget.item.bio && (
                    <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb] sm:col-span-2">
                      <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                        Clinical Bio
                      </span>
                      <p className="text-[#080331] mt-1">{inspectedTarget.item.bio}</p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Regulatory License (PCN / MLSCN)
                    </span>
                    <strong className="font-mono text-[#080331]">
                      {inspectedTarget.item.licenseNumber}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Facility Category
                    </span>
                    <strong className="text-[#080331]">{inspectedTarget.item.facilityType}</strong>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb] sm:col-span-2">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Physical Address
                    </span>
                    <strong className="text-[#080331]">{inspectedTarget.item.address}</strong>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Contact Person
                    </span>
                    <strong className="text-[#080331]">{inspectedTarget.item.contactPerson}</strong>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Email &amp; Phone
                    </span>
                    <span className="text-[#080331] block">
                      {inspectedTarget.item.email || 'Not provided'}
                    </span>
                    <span className="font-mono text-[#747679]">{inspectedTarget.item.phone}</span>
                  </div>
                </>
              )}

              {/* Uploaded Certificate / License Document */}
              <div className="p-3.5 rounded-lg bg-[#ebf0f8] border border-[#4865ff]/20 sm:col-span-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-semibold text-[#4865ff] block">
                    Submitted License / Accreditation Document
                  </span>
                  <span className="font-mono text-[#080331] truncate block">
                    {inspectedTarget.item.certificateUrl || 'No document uploaded yet'}
                  </span>
                </div>
                {inspectedTarget.item.certificateUrl &&
                  inspectedTarget.item.certificateUrl.startsWith('http') && (
                    <a
                      href={inspectedTarget.item.certificateUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-full bg-white text-[#4865ff] font-semibold inline-flex items-center gap-1 shrink-0 border border-[#4865ff]/20"
                    >
                      <span>Open File</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
              </div>

              {/* Availability / Operating Hours */}
              <div className="p-3.5 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb] sm:col-span-2">
                <span className="text-[10px] uppercase font-semibold text-[#747679] block mb-1">
                  Submitted Availability / Operating Hours
                </span>
                <pre className="text-[11px] font-mono text-[#080331] whitespace-pre-wrap">
                  {formatSchedulePreview(inspectedTarget.item.availabilitySchedule)}
                </pre>
              </div>
            </div>

            {/* Direct Credential Feedback Email Form */}
            <form
              onSubmit={handleSendCredentialFeedback}
              className="p-5 rounded-lg bg-[#f8f3eb] border border-[#efeeeb] space-y-3 text-xs"
            >
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#0a3922]" />
                <strong className="text-sm text-[#080331]">
                  Communicate Credential Issues to User Email
                </strong>
              </div>
              <p className="text-[#747679]">
                Recipient:{' '}
                <strong className="text-[#080331]">
                  {inspectedTarget.item.email || 'No email address on file'}
                </strong>
              </p>

              <input
                type="text"
                value={feedbackSubject}
                onChange={(e) => setFeedbackSubject(e.target.value)}
                placeholder="Email Subject (optional — defaults to Credential Feedback Notice)"
                className="w-full border border-neutral-200 rounded-xl px-3 py-2 bg-white"
              />
              <textarea
                rows={4}
                required
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
                placeholder="Describe any missing or unclear credential documents (e.g. blurry MDCN folio scan, expired PCN certificate)..."
                className="w-full border border-neutral-200 rounded-xl p-3 bg-white"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex gap-2">
                  {inspectedTarget.item.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          inspectedTarget.kind === 'DOCTOR'
                            ? handleApproveDoctor(inspectedTarget.item.id)
                            : handlePartnerAction(inspectedTarget.item.id, 'VERIFIED')
                        }
                        className="bg-[#0a3922] text-white px-4 py-2 rounded-full font-semibold"
                      >
                        Approve Now
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          inspectedTarget.kind === 'DOCTOR'
                            ? handleRejectDoctor(inspectedTarget.item.id)
                            : handlePartnerAction(inspectedTarget.item.id, 'REJECTED')
                        }
                        className="bg-white border border-[#ff643b]/40 text-[#ff643b] px-4 py-2 rounded-full font-semibold"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={feedbackMutation.isPending || !inspectedTarget.item.email}
                  className="bg-[#4865ff] text-white px-5 py-2.5 rounded-full font-semibold inline-flex items-center gap-1.5 hover:brightness-105 disabled:opacity-50"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>
                    {feedbackMutation.isPending ? 'Sending Email...' : 'Send Email Feedback'}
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
