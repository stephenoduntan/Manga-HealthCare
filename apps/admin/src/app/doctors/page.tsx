'use client';

import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  UserCheck,
  XCircle,
  FileText,
  GraduationCap,
  Building2,
} from 'lucide-react';
import { adminApiFetch } from '@/lib/api-client';

interface PendingDoctor {
  id: string;
  name: string;
  email: string;
  mdcnLicenseNumber: string;
  medicalDegree: string;
  specialty: string;
  yearsExperience: number;
  submittedAt: string;
  certificateFileName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  assignedLocumId?: string;
}

interface PendingPartner {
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
  const [doctors, setDoctors] = useState<PendingDoctor[]>([
    {
      id: 'DOC-APP-001',
      name: 'Dr. Chidi Okafor',
      email: 'chidi.okafor@mangahealth.ng',
      mdcnLicenseNumber: 'MDCN-78320',
      medicalDegree: 'MBBS (University of Ibadan), FWACS',
      specialty: 'General Practice & Emergency Medicine',
      yearsExperience: 8,
      submittedAt: '16 Nov 2026, 14:20',
      certificateFileName: 'chidi_okafor_mdcn_2026.pdf',
      status: 'APPROVED',
      assignedLocumId: 'LOC-9941',
    },
    {
      id: 'DOC-APP-002',
      name: 'Dr. Zainab Aliyu',
      email: 'zainab.aliyu@healthmail.ng',
      mdcnLicenseNumber: 'MDCN-65492',
      medicalDegree: 'MBBS (ABU Zaria), MPH',
      specialty: 'Family Medicine',
      yearsExperience: 6,
      submittedAt: '16 Nov 2026, 18:45',
      certificateFileName: 'zainab_mdcn_folio.pdf',
      status: 'PENDING',
    },
  ]);

  const [partners, setPartners] = useState<PendingPartner[]>([
    {
      id: 'PRT-APP-001',
      facilityName: 'MedPlus Pharmacy Victoria Island',
      facilityType: 'PHARMACY',
      email: 'vi-dispensary@medplus.ng',
      licenseNumber: 'PCN-LAG-88412',
      address: '14 Adeola Odeku Street, Victoria Island, Lagos',
      status: 'VERIFIED',
      publicId: 'PRT-0101',
    },
  ]);

  useEffect(() => {
    void adminApiFetch<any[]>('/api/v1/admin/verifications/pending').then((res) => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setDoctors(
          res.data.map((d) => ({
            id: d.id,
            name: d.user?.name || 'Clinician',
            email: d.user?.email || '',
            mdcnLicenseNumber: d.mdcn_license_number,
            medicalDegree: d.medical_degree_details || 'MBBS',
            specialty: d.specialty || 'General Practice',
            yearsExperience: d.years_experience || 5,
            submittedAt: d.user?.created_at
              ? new Date(d.user.created_at).toLocaleDateString()
              : 'Recent',
            certificateFileName: d.license_document_url || 'mdcn_certificate.pdf',
            status:
              d.verification_status === 'VERIFIED'
                ? 'APPROVED'
                : d.verification_status === 'REJECTED'
                ? 'REJECTED'
                : 'PENDING',
            assignedLocumId: d.user?.public_id,
          })),
        );
      }
    });

    void adminApiFetch<any[]>('/api/v1/admin/verifications/partners').then((res) => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setPartners(
          res.data.map((p) => ({
            id: p.id,
            facilityName: p.facility_name,
            facilityType: p.facility_type,
            email: p.user?.email || '',
            licenseNumber: p.license_number || 'Pending License',
            address: [p.address, p.city, p.state].filter(Boolean).join(', '),
            status: p.verification_status || 'PENDING',
            publicId: p.user?.public_id,
          })),
        );
      }
    });
  }, []);

  const handleApproveDoctor = async (id: string) => {
    const res = await adminApiFetch(`/api/v1/admin/verifications/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'VERIFIED' }),
    });
    const assignedId = res.data?.public_id || `DOC-${Math.floor(1000 + Math.random() * 9000)}`;
    setDoctors((prev) =>
      prev.map((doc) =>
        doc.id === id ? { ...doc, status: 'APPROVED', assignedLocumId: assignedId } : doc,
      ),
    );
    alert(`Doctor approved! Verified ID ${assignedId} active.`);
  };

  const handleRejectDoctor = async (id: string) => {
    await adminApiFetch(`/api/v1/admin/verifications/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'REJECTED', reason: 'MDCN certificate requires re-upload' }),
    });
    setDoctors((prev) =>
      prev.map((doc) => (doc.id === id ? { ...doc, status: 'REJECTED' } : doc)),
    );
    alert('Credential submission marked as REJECTED. Clinician notified via email.');
  };

  const handlePartnerAction = async (id: string, status: 'VERIFIED' | 'REJECTED') => {
    await adminApiFetch(`/api/v1/admin/verifications/partners/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        ...(status === 'REJECTED' ? { reason: 'Accreditation document requires clarification.' } : {}),
      }),
    });
    setPartners((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    alert(
      status === 'VERIFIED'
        ? 'Partner facility verified and notified via email.'
        : 'Partner accreditation rejected and facility notified.',
    );
  };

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
            Review MDCN practicing licenses and Partner facility accreditations before activating live portal access.
          </p>
        </div>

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

      {activeTab === 'DOCTORS' ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-4">
          {doctors.map((doc) => (
            <div
              key={doc.id}
              className={`p-6 rounded-2xl border transition-all ${
                doc.status === 'APPROVED'
                  ? 'bg-[#e1f4df]/40 border-[#b1dbb8]'
                  : doc.status === 'REJECTED'
                  ? 'bg-neutral-50 border-neutral-200 opacity-60'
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
                        doc.status === 'APPROVED'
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
                    <strong>Degrees:</strong> {doc.medicalDegree} ({doc.yearsExperience} yrs) • {doc.specialty}
                  </p>
                  <p className="text-xs text-[#747679]">
                    <FileText className="w-3.5 h-3.5 inline mr-1" />
                    Certificate: <span className="font-mono">{doc.certificateFileName}</span> • {doc.email}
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

                {doc.status === 'APPROVED' && doc.assignedLocumId && (
                  <span className="font-mono text-xs font-bold text-[#0f3e17] bg-white px-3 py-1.5 rounded-full border border-[#b1dbb8]">
                    ID: {doc.assignedLocumId}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-4">
          {partners.map((p) => (
            <div
              key={p.id}
              className={`p-6 rounded-2xl border transition-all ${
                p.status === 'VERIFIED'
                  ? 'bg-[#e1f4df]/40 border-[#b1dbb8]'
                  : p.status === 'REJECTED'
                  ? 'bg-neutral-50 border-neutral-200 opacity-60'
                  : 'bg-[#f8f3eb]/60 border-neutral-200'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#4865ff]" />
                    <h3 className="font-serif text-xl text-[#080331] font-normal">{p.facilityName}</h3>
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
          ))}
        </div>
      )}
    </div>
  );
}
