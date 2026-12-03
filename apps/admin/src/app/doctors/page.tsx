'use client';

import React, { useCallback, useEffect, useState } from 'react';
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
} from 'lucide-react';
import { adminApiFetch } from '@/lib/api-client';

interface DoctorVerificationItem {
  id: string;
  name: string;
  email: string;
  mdcnLicenseNumber: string;
  medicalDegree: string;
  specialty: string;
  yearsExperience: number | null;
  submittedAt: string;
  certificateFileName: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  publicId?: string;
}

interface PartnerVerificationItem {
  id: string;
  facilityName: string;
  facilityType: string;
  email: string;
  licenseNumber: string;
  address: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  publicId?: string;
}

export default function AdminDoctorVettingPage() {
  const [activeTab, setActiveTab] = useState<'DOCTORS' | 'PARTNERS'>('DOCTORS');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'VERIFIED' | 'REJECTED'>('ALL');
  const [doctors, setDoctors] = useState<DoctorVerificationItem[]>([]);
  const [partners, setPartners] = useState<PartnerVerificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadVerifications = useCallback(async () => {
    setIsLoading(true);
    const [docRes, prtRes] = await Promise.all([
      adminApiFetch<any[]>('/api/v1/admin/verifications/pending?include_all=true'),
      adminApiFetch<any[]>('/api/v1/admin/verifications/partners'),
    ]);
    setIsLoading(false);

    if (!docRes.ok && !prtRes.ok) {
      setErrorMessage(docRes.errorMessage || prtRes.errorMessage || 'Failed to load verification queues.');
      return;
    }

    setErrorMessage(null);
    if (docRes.ok && Array.isArray(docRes.data)) {
      setDoctors(
        docRes.data.map((d) => ({
          id: d.id,
          name: d.user?.name || 'Clinician',
          email: d.user?.email || '—',
          mdcnLicenseNumber: d.mdcn_license_number || 'PENDING_MDCN',
          medicalDegree: d.medical_degree_details || 'Not submitted yet',
          specialty: d.specialty || 'General Practice',
          yearsExperience: typeof d.years_experience === 'number' ? d.years_experience : null,
          submittedAt: d.user?.created_at
            ? new Date(d.user.created_at).toLocaleString()
            : 'Recent',
          certificateFileName: d.license_document_url || 'Not uploaded yet',
          status:
            d.verification_status === 'VERIFIED'
              ? 'VERIFIED'
              : d.verification_status === 'REJECTED'
              ? 'REJECTED'
              : 'PENDING',
          publicId: d.user?.public_id,
        })),
      );
    }

    if (prtRes.ok && Array.isArray(prtRes.data)) {
      setPartners(
        prtRes.data.map((p) => ({
          id: p.id,
          facilityName: p.facility_name || p.user?.name || 'Partner Facility',
          facilityType: p.facility_type || 'PHARMACY',
          email: p.user?.email || '—',
          licenseNumber: p.license_number || 'Pending License',
          address: [p.address, p.city, p.state].filter(Boolean).join(', ') || 'Address pending',
          status:
            p.verification_status === 'VERIFIED'
              ? 'VERIFIED'
              : p.verification_status === 'REJECTED'
              ? 'REJECTED'
              : 'PENDING',
          publicId: p.user?.public_id,
        })),
      );
    }
  }, []);

  useEffect(() => {
    void loadVerifications();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadVerifications();
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [loadVerifications]);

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
          reason: 'MDCN certificate requires re-upload',
        }),
      },
    );
    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to reject clinician application.');
      return;
    }
    setStatusMessage('Credential submission marked as REJECTED and clinician notified.');
    void loadVerifications();
  };

  const handlePartnerAction = async (id: string, status: 'VERIFIED' | 'REJECTED') => {
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await adminApiFetch(
      `/api/v1/admin/verifications/partners/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          ...(status === 'REJECTED'
            ? { reason: 'Accreditation document requires clarification.' }
            : {}),
        }),
      },
    );
    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to update partner verification.');
      return;
    }
    setStatusMessage(
      status === 'VERIFIED'
        ? 'Partner facility verified and notified via email.'
        : 'Partner accreditation rejected and facility notified.',
    );
    void loadVerifications();
  };

  const filteredDoctors =
    statusFilter === 'ALL' ? doctors : doctors.filter((d) => d.status === statusFilter);
  const filteredPartners =
    statusFilter === 'ALL' ? partners : partners.filter((p) => p.status === statusFilter);

  return (
    <div className="w-full space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            PRD Section 1.0 Provider &amp; Facility Vetting
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
            Doctor, Locum &amp; Partner Verification Queue
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Review real-time MDCN practicing licenses and Partner facility accreditations submitted from the portals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadVerifications()}
            className="bg-white border border-neutral-200 text-[#080331] px-4 py-2 rounded-full text-xs font-semibold hover:bg-[#f8f3eb] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-neutral-200">
            <button
              type="button"
              onClick={() => setActiveTab('DOCTORS')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === 'DOCTORS' ? 'bg-[#0a3922] text-white' : 'text-[#747679]'
              }`}
            >
              Doctors &amp; Locums ({doctors.filter((d) => d.status === 'PENDING').length} pending)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('PARTNERS')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === 'PARTNERS' ? 'bg-[#0a3922] text-white' : 'text-[#747679]'
              }`}
            >
              Partner Facilities ({partners.filter((p) => p.status === 'PENDING').length} pending)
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

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div className="p-4 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] text-xs text-[#0f3e17] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#31ce01] shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {activeTab === 'DOCTORS' ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-4">
          {filteredDoctors.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#747679]">
              {isLoading
                ? 'Loading doctor & locum registrations...'
                : 'No clinician profiles match this filter yet.'}
            </div>
          ) : (
            filteredDoctors.map((doc) => (
              <div
                key={doc.id}
                className={`p-6 rounded-2xl border transition-all ${
                  doc.status === 'VERIFIED'
                    ? 'bg-[#e1f4df]/40 border-[#b1dbb8]'
                    : doc.status === 'REJECTED'
                    ? 'bg-neutral-50 border-neutral-200 opacity-70'
                    : 'bg-[#f8f3eb]/60 border-neutral-200'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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
                    </div>

                    <p className="text-xs text-[#222326]">
                      <GraduationCap className="w-3.5 h-3.5 inline mr-1 text-[#4865ff]" />
                      <strong>Degrees:</strong> {doc.medicalDegree}
                      {doc.yearsExperience !== null ? ` (${doc.yearsExperience} yrs)` : ''} •{' '}
                      {doc.specialty}
                    </p>
                    <p className="text-xs text-[#747679]">
                      <FileText className="w-3.5 h-3.5 inline mr-1" />
                      Document: <span className="font-mono">{doc.certificateFileName}</span> • {doc.email} • Submitted {doc.submittedAt}
                    </p>
                  </div>

                  {doc.status === 'PENDING' && (
                    <div className="flex items-center gap-2 shrink-0">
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
                        <UserCheck className="w-3.5 h-3.5 text-[#31ce01]" /> Approve MDCN
                      </button>
                    </div>
                  )}

                  {doc.status === 'VERIFIED' && doc.publicId && (
                    <span className="font-mono text-xs font-bold text-[#0f3e17] bg-white px-3 py-1.5 rounded-full border border-[#b1dbb8]">
                      ID: {doc.publicId}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-4">
          {filteredPartners.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#747679]">
              {isLoading
                ? 'Loading partner facility submissions...'
                : 'No partner facility profiles match this filter yet.'}
            </div>
          ) : (
            filteredPartners.map((p) => (
              <div
                key={p.id}
                className={`p-6 rounded-2xl border transition-all ${
                  p.status === 'VERIFIED'
                    ? 'bg-[#e1f4df]/40 border-[#b1dbb8]'
                    : p.status === 'REJECTED'
                    ? 'bg-neutral-50 border-neutral-200 opacity-70'
                    : 'bg-[#f8f3eb]/60 border-neutral-200'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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
                    <p className="text-xs text-[#747679]">Email: {p.email}</p>
                  </div>

                  {p.status === 'PENDING' && (
                    <div className="flex items-center gap-2 shrink-0">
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
                    </div>
                  )}

                  {p.status === 'VERIFIED' && p.publicId && (
                    <span className="font-mono text-xs font-bold text-[#0f3e17] bg-white px-3 py-1.5 rounded-full border border-[#b1dbb8]">
                      ID: {p.publicId}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
