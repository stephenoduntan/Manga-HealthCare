'use client';

import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Pill,
  Stethoscope,
  Upload,
} from 'lucide-react';
import { authorizedApiFetch, getApiBaseUrl, getAuthSession } from '@manga/portal-core/lib/api-client';
import { normalizePartnerFacilityType } from '@manga/portal-core/lib/clinician-specialties';

interface PartnerPatientRecordViewProps {
  result: any;
  onFulfillPrescription: (rxId: string) => Promise<void> | void;
  fulfillingRxId?: string | null;
  onResultUploaded?: (consultationId: string, uploadedEntry: any) => void;
}

export function PartnerPatientRecordView({
  result,
  onFulfillPrescription,
  fulfillingRxId,
  onResultUploaded,
}: PartnerPatientRecordViewProps) {
  const facilityType = normalizePartnerFacilityType(result?.facility_type);
  const isPharmacy = facilityType === 'PHARMACY';
  const isDiagnostics =
    facilityType === 'LABORATORY' || facilityType === 'DIAGNOSTIC_CENTER';
  const isHospital = facilityType === 'HOSPITAL';

  const [uploadingConsultId, setUploadingConsultId] = useState<string | null>(null);
  const [diagNotesByConsult, setDiagNotesByConsult] = useState<Record<string, string>>({});
  const [diagMessage, setDiagMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const summary = result?.patient_summary || {};
  const medicalProfile = result?.medical_profile || null;
  const prescriptions: any[] = Array.isArray(result?.active_prescriptions)
    ? result.active_prescriptions
    : [];
  const labRequests: any[] = Array.isArray(result?.lab_requests) ? result.lab_requests : [];
  const referrals: any[] = Array.isArray(result?.referrals) ? result.referrals : [];

  const handleUploadResult = async (consultationId: string, file?: File | null) => {
    if (!file) return;
    setDiagMessage(null);
    setUploadingConsultId(consultationId);

    const formData = new FormData();
    formData.append('result', file);
    formData.append('file_name', file.name);
    if (diagNotesByConsult[consultationId]?.trim()) {
      formData.append('notes', diagNotesByConsult[consultationId].trim());
    }

    const res = await authorizedApiFetch<{ result?: any; message?: string }>(
      `/api/v1/partners/diagnostics/${encodeURIComponent(consultationId)}/result`,
      { method: 'POST', body: formData },
    );
    setUploadingConsultId(null);

    if (!res.ok) {
      setDiagMessage({
        type: 'error',
        text: res.errorMessage || 'Failed to upload diagnostic result.',
      });
      return;
    }

    if (res.data?.result) {
      onResultUploaded?.(consultationId, res.data.result);
    }
    setDiagNotesByConsult((prev) => ({ ...prev, [consultationId]: '' }));
    setDiagMessage({
      type: 'success',
      text: res.data?.message || 'Diagnostic result uploaded and attached to patient record.',
    });
  };

  return (
    <div className="space-y-5">
      {/* Facility Scope Banner */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#efeeeb] flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs">
          <span className="font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-2.5 py-0.5 rounded-full">
            Access Scope: {facilityType.replace(/_/g, ' ')}
          </span>
          <p className="text-[#747679] mt-1.5">
            {isPharmacy
              ? 'Showing active Electronic Prescriptions & documented medication allergies for safe dispensing.'
              : isDiagnostics
              ? 'Showing Diagnostic & Imaging Test Requisitions with secure result upload.'
              : 'Referral Hospital / Clinic access: showing full patient clinical record, prescriptions, diagnostics, and referrals.'}
          </p>
        </div>

        {(isPharmacy || isHospital) && (
          <div className="p-3 bg-[#ffede8] rounded-xl border border-[#ff643b]/30 text-xs">
            <span className="font-bold uppercase tracking-wider text-[#ff643b] block">
              Allergy Notice:
            </span>
            <span className="text-[#080331] font-semibold">
              {Array.isArray(summary.allergies) && summary.allergies.length > 0
                ? summary.allergies.join(', ')
                : 'None documented'}
            </span>
          </div>
        )}
      </div>

      {diagMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            diagMessage.type === 'success'
              ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
          }`}
        >
          {diagMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="font-medium">{diagMessage.text}</span>
        </div>
      )}

      {/* Full Clinical Bio-Data (Referral Hospital / Clinic ONLY) */}
      {isHospital && medicalProfile && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#efeeeb] space-y-4">
          <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
            <Activity className="w-4 h-4 text-[#0a3922]" />
            <h3 className="font-serif text-xl text-[#080331]">Complete Patient Clinical Summary</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#f8f3eb]/70">
              <span className="text-[#747679] block">Blood Group</span>
              <strong className="text-[#080331]">{medicalProfile.blood_group || 'Unknown'}</strong>
            </div>
            <div className="p-3 rounded-xl bg-[#f8f3eb]/70">
              <span className="text-[#747679] block">Genotype</span>
              <strong className="text-[#080331]">{medicalProfile.genotype || 'Unknown'}</strong>
            </div>
            <div className="p-3 rounded-xl bg-[#f8f3eb]/70">
              <span className="text-[#747679] block">Biological Sex</span>
              <strong className="text-[#080331]">{medicalProfile.biological_sex || '—'}</strong>
            </div>
            <div className="p-3 rounded-xl bg-[#f8f3eb]/70">
              <span className="text-[#747679] block">Height / Weight</span>
              <strong className="text-[#080331]">
                {medicalProfile.height_cm ? `${medicalProfile.height_cm} cm` : '—'} /{' '}
                {medicalProfile.weight_kg ? `${medicalProfile.weight_kg} kg` : '—'}
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#f8f3eb]/50 border border-[#efeeeb]">
              <strong className="text-[#080331] block mb-1">Chronic Conditions</strong>
              <span className="text-[#5a5c63]">
                {Array.isArray(medicalProfile.existing_conditions) &&
                medicalProfile.existing_conditions.length > 0
                  ? medicalProfile.existing_conditions.join(', ')
                  : 'None recorded'}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#f8f3eb]/50 border border-[#efeeeb]">
              <strong className="text-[#080331] block mb-1">Current Medications</strong>
              <span className="text-[#5a5c63]">
                {Array.isArray(medicalProfile.current_medications) &&
                medicalProfile.current_medications.length > 0
                  ? medicalProfile.current_medications
                      .map((m: any) => (typeof m === 'string' ? m : `${m.name || ''} ${m.dosage || ''}`))
                      .join(', ')
                  : 'None recorded'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Electronic Prescriptions (Pharmacy & Referral Hospital ONLY) */}
      {(isPharmacy || isHospital) && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#efeeeb] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            <div className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-[#0a3922]" />
              <h3 className="font-serif text-xl text-[#080331]">Electronic Prescriptions</h3>
            </div>
            <span className="text-xs font-mono text-[#0f3e17]">
              {prescriptions.length} Prescription(s)
            </span>
          </div>

          {prescriptions.length === 0 ? (
            <p className="text-xs text-[#747679] py-2">
              No active prescriptions found for this patient.
            </p>
          ) : (
            prescriptions.map((rx: any) => (
              <div
                key={rx.prescription_id}
                className="p-4 sm:p-5 rounded-xl bg-[#f8f3eb]/70 border border-neutral-200/90 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#080331] bg-white px-2 py-0.5 rounded border border-neutral-200">
                      {rx.prescription_id}
                    </span>
                    <p className="text-xs text-[#080331] mt-1">
                      Prescriber: <strong>{rx.prescribing_doctor?.name}</strong> (License:{' '}
                      {rx.prescribing_doctor?.mdcn_license})
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full self-start sm:self-auto ${
                      rx.is_fulfilled
                        ? 'bg-neutral-200 text-neutral-700'
                        : 'bg-[#e1f4df] text-[#0f3e17]'
                    }`}
                  >
                    {rx.is_fulfilled ? 'DISPENSED' : 'ACTIVE'}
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
                      {(Array.isArray(rx.items) ? rx.items : []).map((item: any, idx: number) => (
                        <tr key={idx}>
                          <td className="p-2.5 font-medium">{item.drug_name || item.name}</td>
                          <td className="p-2.5">{item.dosage}</td>
                          <td className="p-2.5">{item.frequency}</td>
                          <td className="p-2.5">{item.duration}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {rx.download_pdf_url ? (
                    <button
                      type="button"
                      onClick={() => {
                        void (async () => {
                          const raw = String(rx.download_pdf_url);
                          if (/^https?:\/\//i.test(raw) && !raw.startsWith(getApiBaseUrl())) {
                            window.open(raw, '_blank', 'noopener,noreferrer');
                            return;
                          }
                          const url = raw.startsWith('http') ? raw : `${getApiBaseUrl()}${raw}`;
                          const token = getAuthSession()?.access_token;
                          const r = await fetch(url, {
                            headers: token ? { Authorization: `Bearer ${token}` } : {},
                          });
                          if (r.ok) {
                            const blobUrl = URL.createObjectURL(await r.blob());
                            window.open(blobUrl, '_blank', 'noopener,noreferrer');
                            setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
                          }
                        })();
                      }}
                      className="text-xs font-semibold text-[#4865ff] inline-flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Signed PDF</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#747679]">
                      Issued{' '}
                      {rx.date_prescribed ? new Date(rx.date_prescribed).toLocaleDateString() : ''}
                    </span>
                  )}

                  {!rx.is_fulfilled && (
                    <button
                      type="button"
                      onClick={() => void onFulfillPrescription(rx.prescription_id)}
                      disabled={fulfillingRxId === rx.prescription_id}
                      className="bg-[#0a3922] text-white px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-[#0f3e17] disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#31ce01]" />
                      <span>
                        {fulfillingRxId === rx.prescription_id
                          ? 'Confirming...'
                          : 'Confirm Dispensed'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Diagnostic / Radiology Requests + Upload Result (Diagnostic Lab, Radiology Center & Referral Hospital ONLY) */}
      {(isDiagnostics || isHospital) && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#efeeeb] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#4865ff]" />
              <h3 className="font-serif text-xl text-[#080331]">
                Diagnostic &amp; Imaging Requisitions
              </h3>
            </div>
            <span className="text-xs font-mono text-[#4865ff]">
              {labRequests.length} Request(s)
            </span>
          </div>

          {labRequests.length === 0 ? (
            <p className="text-xs text-[#747679]">
              No pending diagnostic or imaging orders for this patient.
            </p>
          ) : (
            labRequests.map((lab: any, idx: number) => {
              const uploadedResults: any[] = Array.isArray(lab.uploaded_results)
                ? lab.uploaded_results
                : [];
              return (
                <div
                  key={`${lab.consultation_id}-${idx}`}
                  className="p-4 sm:p-5 rounded-xl bg-[#ebf0f8]/50 border border-[#4865ff]/20 text-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="font-mono text-[#080331]">
                      Consultation #{String(lab.consultation_id || '').slice(0, 8).toUpperCase()}
                    </strong>
                    <span className="text-[11px] text-[#747679]">
                      {lab.date ? new Date(lab.date).toLocaleDateString() : ''}
                    </span>
                  </div>

                  <p className="text-[#080331]">
                    <strong>Requested Tests / Scans:</strong>{' '}
                    {typeof lab.requests === 'string'
                      ? lab.requests
                      : lab.requests?.tests ||
                        lab.requests?.requested_tests ||
                        JSON.stringify(lab.requests)}
                  </p>

                  {uploadedResults.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[#4865ff]/15">
                      <span className="font-semibold text-[#0f3e17] block">
                        Uploaded Diagnostic Results ({uploadedResults.length})
                      </span>
                      {uploadedResults.map((res: any) => (
                        <div
                          key={res.id || res.result_url}
                          className="p-2.5 rounded-lg bg-white border border-[#b1dbb8] flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <strong className="text-[#080331] block">{res.file_name}</strong>
                            {res.notes && <span className="text-[#747679]">{res.notes}</span>}
                          </div>
                          {res.result_url && (
                            <a
                              href={res.result_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#4865ff] font-semibold inline-flex items-center gap-1 hover:underline"
                            >
                              <span>View Report</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Upload Diagnostic Result Control */}
                  <div className="pt-2 border-t border-[#4865ff]/15 flex flex-col sm:flex-row sm:items-center gap-2">
                    <input
                      type="text"
                      value={diagNotesByConsult[lab.consultation_id] || ''}
                      onChange={(e) =>
                        setDiagNotesByConsult((prev) => ({
                          ...prev,
                          [lab.consultation_id]: e.target.value,
                        }))
                      }
                      placeholder="Result notes / summary (optional)"
                      className="flex-1 text-xs border border-neutral-200 rounded-lg px-3 py-2 bg-white"
                    />
                    <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#0a3922] text-white text-xs font-semibold cursor-pointer hover:bg-[#0f5132] shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingConsultId === lab.consultation_id
                          ? 'Uploading Result...'
                          : 'Upload Diagnostic Result'}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.dicom"
                        disabled={uploadingConsultId === lab.consultation_id}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          void handleUploadResult(lab.consultation_id, file);
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Specialist Referrals (Referral Hospital / Clinic ONLY) */}
      {isHospital && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#efeeeb] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-[#0a3922]" />
              <h3 className="font-serif text-xl text-[#080331]">Specialist &amp; Hospital Referrals</h3>
            </div>
            <span className="text-xs font-mono text-[#080331]">{referrals.length} Referral(s)</span>
          </div>

          {referrals.length === 0 ? (
            <p className="text-xs text-[#747679]">No specialist referral notes for this patient.</p>
          ) : (
            referrals.map((ref: any, idx: number) => (
              <div
                key={`${ref.consultation_id}-${idx}`}
                className="p-4 rounded-xl bg-[#f8f3eb]/60 border border-[#efeeeb] text-xs space-y-1"
              >
                <strong className="font-mono text-[#080331] block">
                  Consultation #{String(ref.consultation_id || '').slice(0, 8).toUpperCase()}
                </strong>
                <p className="text-[#5a5c63]">{ref.referral_note}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
