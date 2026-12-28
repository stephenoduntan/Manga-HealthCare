'use client';

import React, { useState } from 'react';
import {
  FileText,
  Download,
  Star,
  Bell,
  Image as ImageIcon,
  X,
  Pill,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { EmptyStateCard, WarmSkeleton } from '@manga/design-system';
import { authorizedApiFetch, getApiBaseUrl, getAuthSession } from '@manga/portal-core/lib/api-client';
import { usePatientRecords } from '@manga/portal-core/hooks/use-portal-queries';

export default function PatientRecordsPage() {
  const [activeTab, setActiveTab] = useState<'CONSULTATIONS' | 'PRESCRIPTIONS' | 'DOCUMENTS'>(
    'CONSULTATIONS',
  );
  const [followUpReminders, setFollowUpReminders] = useState(false);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [activeRateConsultationId, setActiveRateConsultationId] = useState('');
  const [selectedRating, setSelectedRating] = useState(5);
  const [feedbackNote, setFeedbackNote] = useState('');
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const { data: historyData, isLoading, refetch } = usePatientRecords(1, 25, true);
  const bookingItems: any[] = Array.isArray(historyData?.items) ? historyData.items : [];

  const sessionUser = getAuthSession()?.user;
  const patientPublicId = sessionUser?.public_id || '';
  const consultations = bookingItems.filter((b) => b.consultation);
  const prescriptions = consultations.flatMap((b) =>
    (b.consultation?.prescriptions || []).map((rx: any) => ({
      ...rx,
      doctorName: b.doctor?.name || 'Clinician',
      mdcnLicense: b.doctor?.doctor_profile?.mdcn_license_number || '',
    })),
  );
  const uploadedDocs = consultations.flatMap((b) => {
    const c = b.consultation;
    const imgs = (c?.uploaded_images || []).map((url: string, idx: number) => ({
      id: `${c.id}-img-${idx}`,
      kind: 'ATTACHMENT' as const,
      url: url.startsWith('http') ? url : `${getApiBaseUrl()}${url}`,
      title: `Consultation Photo (${c.id.slice(0, 8)})`,
      subtitle: new Date(b.created_at).toLocaleString(),
    }));
    const rawLab = c?.lab_requests;
    const labItems =
      rawLab && typeof rawLab === 'object' && !Array.isArray(rawLab) && Array.isArray(rawLab.uploaded_results)
        ? rawLab.uploaded_results.map((r: any, idx: number) => ({
            id: `${c.id}-lab-${r.id || idx}`,
            kind: 'LAB_RESULT' as const,
            url: r.result_url?.startsWith('http') ? r.result_url : `${getApiBaseUrl()}${r.result_url || ''}`,
            title: r.test_name || r.file_name || 'Diagnostic / Radiology Report',
            subtitle: r.notes || `Uploaded ${r.uploaded_at ? new Date(r.uploaded_at).toLocaleString() : ''}`,
          }))
        : [];
    const referralItem = c?.referral_note
      ? [
          {
            id: `${c.id}-ref`,
            kind: 'REFERRAL' as const,
            url: '',
            title: `Specialist / Hospital Referral (${c.id.slice(0, 8)})`,
            subtitle: String(c.referral_note),
          },
        ]
      : [];
    return [...imgs, ...labItems, ...referralItem];
  });

  const handleToggleReminders = async () => {
    const next = !followUpReminders;
    setFollowUpReminders(next);
    if (next) {
      await authorizedApiFetch('/api/v1/patients/me/reminders', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Follow-Up Consultation & Medication Reminder',
          message: 'FCM & Email reminders enabled for upcoming 48h and 14-day clinical reviews.',
        }),
      });
      setStatusBanner('Follow-up reminders activated.');
    }
  };

  const handleSubmitRating = async () => {
    if (!activeRateConsultationId) return;
    setIsSubmittingRating(true);
    await authorizedApiFetch(
      `/api/v1/patients/consultations/${encodeURIComponent(activeRateConsultationId)}/rate`,
      {
        method: 'POST',
        body: JSON.stringify({ rating: selectedRating, feedback: feedbackNote }),
      },
    );
    setIsSubmittingRating(false);
    setFeedbackNote('');
    setIsRatingModalOpen(false);
    setStatusBanner(`Submitted ${selectedRating}/5 rating for your consultation.`);
    void refetch();
  };

  const handleDownloadPrescription = async (rxId: string) => {
    const res = await authorizedApiFetch(
      `/api/v1/clinical-docs/prescriptions/${encodeURIComponent(rxId)}/download`,
    );
    if (res.ok && res.data?.download_url) {
      const rawUrl = String(res.data.download_url);
      if (/^https?:\/\//i.test(rawUrl) && !rawUrl.startsWith(getApiBaseUrl())) {
        window.open(rawUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      const fullUrl = rawUrl.startsWith('http') ? rawUrl : `${getApiBaseUrl()}${rawUrl}`;
      const token = getAuthSession()?.access_token;
      const pdfRes = await fetch(fullUrl, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (pdfRes.ok) {
        const blob = await pdfRes.blob();
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
        setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
      } else {
        setStatusBanner('Unable to download signed prescription PDF right now.');
      }
    } else {
      setStatusBanner('Prescription PDF is not available for download yet.');
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Medical Records &amp; History (/patient/records)
          </span> */}
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
            Consultations, E-Prescriptions &amp; Documents
          </h1>
        </div>

        <button
          type="button"
          onClick={handleToggleReminders}
          className={`px-4 py-2 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 self-start ${
            followUpReminders
              ? 'bg-[#e1f4df] text-[#0f3e17] border-[#b1dbb8]'
              : 'bg-white text-[#747679] border-neutral-200'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          <span>{followUpReminders ? 'Reminders Enabled' : 'Enable Follow-up Reminders'}</span>
        </button>
      </div>

      {statusBanner && (
        <div className="p-3.5 rounded-lg bg-[#e1f4df] border border-[#b1dbb8] text-xs font-semibold text-[#0f3e17] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#31ce01]" />
          <span>{statusBanner}</span>
        </div>
      )}

      {patientPublicId && (
        <div className="bg-[#f8f3eb] rounded-xl px-5 py-3.5 border border-[#e6e3dc] flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="inline-flex items-center gap-2 text-[#080331]">
            <ShieldCheck className="w-4 h-4 text-[#0a3922]" />
            <span>
              Present your Patient ID at accredited partner pharmacies, labs, or radiology centers to fulfill orders.
            </span>
          </span>
          <span className="font-mono font-bold text-[#0a3922] bg-white px-3 py-1 rounded-full border border-[#b1dbb8]">
            {patientPublicId}
          </span>
        </div>
      )}

      {/* 3-Tab Switcher */}
      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-neutral-200">
        <button
          type="button"
          onClick={() => setActiveTab('CONSULTATIONS')}
          className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-xs font-semibold transition ${
            activeTab === 'CONSULTATIONS' ? 'bg-[#0a3922] text-white' : 'text-[#747679]'
          }`}
        >
          Past Consultations ({consultations.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('PRESCRIPTIONS')}
          className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-xs font-semibold transition ${
            activeTab === 'PRESCRIPTIONS' ? 'bg-[#0a3922] text-white' : 'text-[#747679]'
          }`}
        >
          Signed E-Prescriptions ({prescriptions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('DOCUMENTS')}
          className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-xs font-semibold transition ${
            activeTab === 'DOCUMENTS' ? 'bg-[#0a3922] text-white' : 'text-[#747679]'
          }`}
        >
          Attachments &amp; Labs ({uploadedDocs.length})
        </button>
      </div>

      {isLoading ? (
        <WarmSkeleton variant="table" count={3} />
      ) : activeTab === 'CONSULTATIONS' ? (
        consultations.length === 0 ? (
          <EmptyStateCard
            icon={<FileText className="w-6 h-6" />}
            title="No consultations recorded yet"
            description="Your consultation notes, clinician assessments, and session summaries will appear here after your first visit."
            actionLabel="Book First Consultation"
            actionHref="/book?new=1"
          />
        ) : (
          <div className="space-y-4">
            {consultations.map((b: any) => {
              const c = b.consultation;
              const notes = c?.notes || {};
              return (
                <div
                  key={b.id}
                  className="bg-white rounded-xl p-6 border border-[#efeeeb] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#080331] block">
                        Encounter {c.id.slice(0, 8)} • {b.booking_type}
                      </span>
                      {b.booking_type === 'THERAPY_MANDATORY_SLOT' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#4865ff] bg-[#ebf0f8] px-2.5 py-0.5 rounded-full mt-1">
                          <ShieldCheck className="w-3 h-3" /> NDPR Shielded Therapy Record (Hidden from Pharmacies &amp; Labs)
                        </span>
                      )}
                      <span className="text-xs text-[#747679]">
                        {b.doctor?.name || 'Clinician'} ({b.doctor?.public_id || '—'}) •{' '}
                        {new Date(b.created_at).toLocaleString()}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveRateConsultationId(c.id);
                        setSelectedRating(c.rating || 5);
                        setIsRatingModalOpen(true);
                      }}
                      className="px-4 py-1.5 rounded-full bg-[#ebf0f8] text-[#4865ff] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>{c.rating ? `Rated ${c.rating}/5` : 'Rate Consultation'}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#f8f3eb]">
                      <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                        Chief Complaint
                      </span>
                      <p className="text-[#080331] mt-0.5">
                        {notes.chief_complaint || 'Recorded in encounter'}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#f8f3eb]">
                      <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                        Assessment
                      </span>
                      <p className="text-[#080331] mt-0.5">{notes.assessment || 'Pending SOAP note'}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#f8f3eb]">
                      <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                        Plan
                      </span>
                      <p className="text-[#080331] mt-0.5">{notes.plan || 'Pending SOAP note'}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : activeTab === 'PRESCRIPTIONS' ? (
        prescriptions.length === 0 ? (
          <EmptyStateCard
            icon={<Pill className="w-6 h-6" />}
            title="No signed e-prescriptions yet"
            description="E-prescriptions issued by your doctor or therapist will appear here for PDF download and Partner Pharmacy lookup."
          />
        ) : (
          <div className="space-y-4">
            {prescriptions.map((rx: any) => (
              <div
                key={rx.id}
                className="bg-white rounded-xl p-6 border border-[#efeeeb] space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#080331]">
                      RX-{String(rx.id).slice(0, 8).toUpperCase()}
                    </span>
                    <p className="text-xs text-[#747679]">
                      Prescriber: {rx.doctorName}{' '}
                      {rx.mdcnLicense ? `(${rx.mdcnLicense})` : ''} •{' '}
                      {new Date(rx.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadPrescription(rx.id)}
                    className="px-4 py-2 rounded-full bg-[#0a3922] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>
                </div>
                <div className="space-y-1.5 text-xs">
                  {(Array.isArray(rx.items) ? rx.items : []).map((it: any, i: number) => (
                    <div key={i} className="p-2.5 rounded-xl bg-[#f8f3eb] flex justify-between">
                      <strong>{it.drug_name}</strong>
                      <span>
                        {it.dosage} • {it.frequency} • {it.duration}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      ) : uploadedDocs.length === 0 ? (
        <EmptyStateCard
          icon={<ImageIcon className="w-6 h-6" />}
          title="No clinical attachments or lab uploads yet"
          description="Clinical photos uploaded during consultations and lab reports will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {uploadedDocs.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-xl p-5 border border-[#efeeeb] flex items-center justify-between gap-3"
            >
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block mb-0.5">
                  {doc.kind === 'LAB_RESULT'
                    ? 'Partner Diagnostic Report'
                    : doc.kind === 'REFERRAL'
                    ? 'Clinical Referral'
                    : 'Consultation Attachment'}
                </span>
                <strong className="text-sm text-[#080331] block">{doc.title}</strong>
                <span className="text-xs text-[#747679]">{doc.subtitle}</span>
              </div>
              {doc.url && (
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-full bg-[#ebf0f8] text-[#4865ff] text-xs font-semibold shrink-0"
                >
                  Open
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {isRatingModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 relative">
            <button
              type="button"
              onClick={() => setIsRatingModalOpen(false)}
              className="absolute top-4 right-4 text-[#747679]"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-serif text-2xl text-[#080331]">Rate Your Consultation</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setSelectedRating(n)}
                  className={`px-3.5 py-2 rounded-xl border font-mono font-bold text-xs ${
                    selectedRating >= n
                      ? 'bg-[#ffca00] border-[#ffca00] text-[#080331]'
                      : 'border-neutral-200 text-[#747679]'
                  }`}
                >
                  ★ {n}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={feedbackNote}
              onChange={(e) => setFeedbackNote(e.target.value)}
              placeholder="Optional feedback for Clinical Quality Ops..."
              className="w-full text-xs border border-neutral-200 rounded-xl p-3"
            />
            <button
              type="button"
              disabled={isSubmittingRating}
              onClick={handleSubmitRating}
              className="w-full py-2.5 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase"
            >
              {isSubmittingRating ? 'Submitting...' : 'Submit Rating'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
