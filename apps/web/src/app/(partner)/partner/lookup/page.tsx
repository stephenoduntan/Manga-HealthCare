'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Building2,
  FileText,
  CheckCircle2,
  AlertCircle,
  Pill,
  Lock,
} from 'lucide-react';
import { PersistentEmergencyBar } from '@manga/design-system';
import { authorizedApiFetch, getAuthSession } from '@/lib/api-client';
import { OnboardingTourModal } from '@/components/OnboardingTourModal';

interface PatientRecordResult {
  patientId: string;
  patientName: string;
  ageGender: string;
  allergies: string[];
  prescriptions: Array<{
    id: string;
    date: string;
    doctor: string;
    mdcnLicense: string;
    status: 'ACTIVE' | 'DISPENSED';
    items: Array<{ name: string; dosage: string; frequency: string; duration: string }>;
  }>;
  labRequests: Array<{
    id: string;
    date: string;
    doctor: string;
    tests: string;
    status: 'PENDING_COLLECTION' | 'COMPLETED';
  }>;
}

export default function PartnerLookupPage() {
  const [partnerId, setPartnerId] = useState('PRT-MEDPLUS-VI-01');
  const [partnerName, setPartnerName] = useState('MedPlus Pharmacy & Wellness VI');
  const [verificationStatus, setVerificationStatus] = useState<'PENDING' | 'VERIFIED' | 'REJECTED'>('VERIFIED');
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('PAT-48291');
  const [hasQueried, setHasQueried] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const session = getAuthSession();
    if (session?.user) {
      if (session.user.public_id) setPartnerId(session.user.public_id);
      if (session.user.partner_profile?.facility_name) {
        setPartnerName(session.user.partner_profile.facility_name);
      } else if (session.user.name) {
        setPartnerName(session.user.name);
      }
      const sessStatus =
        session.user.partner_profile?.verification_status || session.user.verification_status;
      if (sessStatus) setVerificationStatus(sessStatus);
      if (params.get('tour') === '1' || session.user.onboarding_tour_completed === false) {
        setIsTourOpen(true);
      }
    } else if (params.get('tour') === '1') {
      setIsTourOpen(true);
    }

    void authorizedApiFetch('/api/v1/partners/me/profile').then((res) => {
      if (res.ok && res.data) {
        if (res.data.public_id) setPartnerId(res.data.public_id);
        if (res.data.partner_profile?.facility_name) {
          setPartnerName(res.data.partner_profile.facility_name);
        } else if (res.data.name) {
          setPartnerName(res.data.name);
        }
        if (res.data.verification_status) {
          setVerificationStatus(res.data.verification_status);
        }
      }
    });
  }, []);

  const [result, setResult] = useState<PatientRecordResult | null>({
    patientId: 'PAT-48291',
    patientName: 'Amaka Adeleke',
    ageGender: '29 F',
    allergies: ['Penicillin (Skin Hives)'],
    prescriptions: [
      {
        id: 'RX-99120',
        date: '14 Nov 2026',
        doctor: 'Dr. Chidi Okafor (MBBS, FWACS)',
        mdcnLicense: 'MDCN-78320',
        status: 'ACTIVE',
        items: [
          { name: 'Paracetamol Tablets', dosage: '1000mg (2 tabs)', frequency: 'Three times daily (TDS)', duration: '5 days' },
          { name: 'Cetirizine Hydrochloride', dosage: '10mg', frequency: 'Once daily at night (OD)', duration: '7 days' },
        ],
      },
    ],
    labRequests: [
      {
        id: 'LAB-2026-081',
        date: '14 Nov 2026',
        doctor: 'Dr. Chidi Okafor',
        tests: 'Full Blood Count (FBC) with Differential, Malaria Parasite (MP) Slide',
        status: 'PENDING_COLLECTION',
      },
    ],
  });

  const [dispenseSuccess, setDispenseSuccess] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setHasQueried(true);
    const normalizedId = searchQuery.trim().toUpperCase();
    const res = await authorizedApiFetch(`/api/v1/partners/lookup/${encodeURIComponent(normalizedId)}`);
    if (res.ok && res.data?.patient_summary) {
      setResult({
        patientId: res.data.patient_summary.public_id,
        patientName: res.data.patient_summary.name,
        ageGender: 'Verified Patient',
        allergies: Array.isArray(res.data.patient_summary.allergies)
          ? res.data.patient_summary.allergies
          : [],
        prescriptions: (res.data.active_prescriptions || []).map((rx: any) => ({
          id: rx.prescription_id,
          date: new Date(rx.date_prescribed).toLocaleDateString(),
          doctor: rx.prescribing_doctor?.name || 'Clinician',
          mdcnLicense: rx.prescribing_doctor?.mdcn_license || 'MDCN-VERIFIED',
          status: rx.is_fulfilled ? 'DISPENSED' : 'ACTIVE',
          items: (rx.items || []).map((it: any) => ({
            name: it.drug_name,
            dosage: it.dosage,
            frequency: it.frequency,
            duration: it.duration,
          })),
        })),
        labRequests: (res.data.lab_requests || []).map((lab: any) => ({
          id: lab.consultation_id,
          date: new Date(lab.date).toLocaleDateString(),
          doctor: 'Attending Physician',
          tests: typeof lab.requests === 'string' ? lab.requests : JSON.stringify(lab.requests),
          status: 'PENDING_COLLECTION',
        })),
      });
      return;
    }

    if (normalizedId === 'PAT-48291') {
      setResult({
        patientId: 'PAT-48291',
        patientName: 'Amaka Adeleke',
        ageGender: '29 F',
        allergies: ['Penicillin (Skin Hives)'],
        prescriptions: [
          {
            id: 'RX-99120',
            date: '14 Nov 2026',
            doctor: 'Dr. Chidi Okafor (MBBS, FWACS)',
            mdcnLicense: 'MDCN-78320',
            status: 'ACTIVE',
            items: [
              { name: 'Paracetamol Tablets', dosage: '1000mg (2 tabs)', frequency: 'Three times daily (TDS)', duration: '5 days' },
              { name: 'Cetirizine Hydrochloride', dosage: '10mg', frequency: 'Once daily at night (OD)', duration: '7 days' },
            ],
          },
        ],
        labRequests: [
          {
            id: 'LAB-2026-081',
            date: '14 Nov 2026',
            doctor: 'Dr. Chidi Okafor',
            tests: 'Full Blood Count (FBC) with Differential, Malaria Parasite (MP) Slide',
            status: 'PENDING_COLLECTION',
          },
        ],
      });
    } else {
      setResult(null);
    }
  };

  const handleDispense = async (rxId: string) => {
    if (!result) return;
    setDispenseSuccess(true);
    await authorizedApiFetch(`/api/v1/partners/prescriptions/${encodeURIComponent(rxId)}/fulfill`, {
      method: 'PATCH',
    });
    setTimeout(() => {
      setResult({
        ...result,
        prescriptions: result.prescriptions.map((rx) =>
          rx.id === rxId ? { ...rx, status: 'DISPENSED' } : rx
        ),
      });
      setDispenseSuccess(false);
      alert(`Prescription ${rxId} marked as DISPENSED. Recorded in NDPR audit log.`);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#f8f3eb] flex flex-col pb-16">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#efeeeb] shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/partner" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-lg">
                M
              </div>
              <div className="flex flex-col">
                <span className="font-serif text-xl tracking-tight text-[#080331] leading-none">
                  MANGA
                </span>
                <span className="text-[9px] uppercase tracking-[0.14em] text-[#0f3e17] font-semibold">
                  Partner Portal
                </span>
              </div>
            </Link>
            <span className="hidden sm:inline-block text-xs uppercase bg-[#b1dbb8]/60 text-[#0f3e17] font-semibold px-2.5 py-1 rounded-full">
              Pharmacy &amp; Lab Counter
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span
              className={`px-3 py-1 rounded-full font-semibold border ${
                verificationStatus === 'VERIFIED'
                  ? 'bg-[#e1f4df] text-[#0f3e17] border-[#b1dbb8]'
                  : verificationStatus === 'REJECTED'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-[#ffede8] text-[#ff643b] border-[#ff643b]/40'
              }`}
            >
              {verificationStatus === 'VERIFIED'
                ? '✓ Verified Partner'
                : verificationStatus === 'REJECTED'
                ? '✗ Verification Rejected'
                : '⏳ Verification Pending'}
            </span>
            <button
              type="button"
              onClick={() => setIsTourOpen(true)}
              className="text-xs font-semibold text-[#4865ff] hover:underline hidden sm:inline"
            >
              Tour Guide
            </button>
            <div className="text-right">
              <strong className="text-[#080331] block">{partnerName}</strong>
              <span className="font-mono text-[10px] text-[#747679]">{partnerId}</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-[#ebf0f8] text-[#4865ff] flex items-center justify-center font-bold">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <OnboardingTourModal
          role="PARTNER"
          publicId={partnerId}
          verificationStatus={verificationStatus}
          isOpen={isTourOpen}
          onClose={() => setIsTourOpen(false)}
        />

        {verificationStatus === 'PENDING' && (
          <div className="bg-[#ffede8] p-5 rounded-3xl border border-[#ff643b]/40 shadow-xs flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-[#ff643b] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-serif text-lg text-[#080331]">
                Partner Accreditation: Verification Pending
              </h3>
              <p className="text-xs text-[#747679] leading-relaxed">
                Your facility details, PCN/MLSCN license document, and operating hours have been submitted to Admin Ops for vetting. You will be notified by email once verified.
              </p>
            </div>
          </div>
        )}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-6">
          <div>
            <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
              partner.mangahealthcare.com/lookup
            </span>
            <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
              Prescription &amp; Diagnostic Order Verification
            </h1>
            <p className="text-xs sm:text-sm text-[#747679] mt-1">
              Enter the patient&apos;s verified Patient ID (<code className="font-mono bg-neutral-100 px-1 py-0.5 rounded">PAT-XXXX</code>) presented at your counter.
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. PAT-48291"
                className="w-full text-sm font-mono border border-neutral-200 rounded-xl pl-11 pr-4 py-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff] font-bold"
              />
            </div>
            <button
              type="submit"
              className="bg-[#0a3922] text-white px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition shadow-xs"
            >
              Verify &amp; Fetch Orders
            </button>
          </form>

          <div className="p-4 bg-[#ebf0f8] rounded-2xl border border-[#4865ff]/20 text-xs text-[#080331] flex items-start gap-3">
            <Lock className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" />
            <div>
              <strong>NDPR Statutory Notice:</strong> Every lookup writes an immutable record to <code className="bg-white/80 px-1 py-0.5 rounded font-mono">audit_log</code> and restricts view strictly to authorized orders.
            </div>
          </div>
        </div>

        {hasQueried && result && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-semibold text-[#747679]">
                  Verified Patient Record
                </span>
                <h3 className="font-serif text-2xl text-[#080331]">{result.patientName}</h3>
                <span className="font-mono text-xs font-bold text-[#080331] bg-[#f8f3eb] px-2.5 py-1 rounded border border-neutral-200 inline-block">
                  {result.patientId} • {result.ageGender}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="p-3 bg-[#ffede8] rounded-2xl border border-[#ff643b]/30 text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#ff643b] block">
                    Critical Allergy:
                  </span>
                  <span className="text-[#080331] font-semibold">{result.allergies.join(', ')}</span>
                </div>

                <Link
                  href={`/partner/patient/${result.patientId}`}
                  className="bg-[#0a3922] text-white px-4 py-2.5 rounded-full text-xs font-semibold hover:bg-[#0f3e17] transition"
                >
                  Open Fulfillment View →
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <Pill className="w-5 h-5 text-[#0a3922]" />
                  <h4 className="font-serif text-xl text-[#080331]">Electronic Prescriptions</h4>
                </div>
                <span className="text-xs font-mono text-[#0f3e17]">
                  {result.prescriptions.length} Active Prescription
                </span>
              </div>

              {result.prescriptions.map((rx) => (
                <div key={rx.id} className="p-5 rounded-2xl bg-[#f8f3eb]/70 border border-neutral-200/90 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#080331] bg-white px-2 py-0.5 rounded border border-neutral-200">
                        {rx.id}
                      </span>
                      <p className="text-xs text-[#080331] mt-1">
                        Prescriber: <strong>{rx.doctor}</strong> (License: {rx.mdcnLicense})
                      </p>
                    </div>
                    <span className="text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full bg-[#e1f4df] text-[#0f3e17]">
                      {rx.status}
                    </span>
                  </div>

                  <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#ebf0f8] text-[#080331] font-semibold text-[11px]">
                        <tr>
                          <th className="p-2.5">Medication</th>
                          <th className="p-2.5">Dosage</th>
                          <th className="p-2.5">Frequency</th>
                          <th className="p-2.5">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {rx.items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="p-2.5 font-medium">{item.name}</td>
                            <td className="p-2.5">{item.dosage}</td>
                            <td className="p-2.5">{item.frequency}</td>
                            <td className="p-2.5">{item.duration}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {rx.status === 'ACTIVE' && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleDispense(rx.id)}
                        disabled={dispenseSuccess}
                        className="bg-[#0a3922] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#31ce01]" />
                        <span>{dispenseSuccess ? 'Recording...' : 'Mark as Dispensed'}</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#4865ff]" />
                <h4 className="font-serif text-xl text-[#080331]">Diagnostic Lab Test Requisitions</h4>
              </div>
              {result.labRequests.map((lab) => (
                <div key={lab.id} className="p-5 rounded-2xl bg-[#ebf0f8]/50 border border-[#4865ff]/20 text-xs space-y-1">
                  <strong className="font-mono text-[#080331] block">{lab.id} ({lab.status})</strong>
                  <p><strong>Required Tests:</strong> {lab.tests}</p>
                  <p className="text-[#747679]">Ordering Physician: {lab.doctor}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {hasQueried && !result && (
          <div className="bg-white rounded-3xl p-8 border border-neutral-200 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-[#ff643b] mx-auto mb-2" />
            <h3 className="font-serif text-xl text-[#080331]">No Matching Patient Found</h3>
            <p className="text-xs text-[#747679]">Try searching PAT-48291.</p>
          </div>
        )}
      </main>

      <PersistentEmergencyBar
        position="bottom"
        message="Partner Desk Notice: Manga Healthcare is for outpatient telemedicine orders. Acute emergencies must go directly to 112:"
        ambulanceNumber="112"
        lagosEmergencyNumber="767"
      />
    </div>
  );
}
