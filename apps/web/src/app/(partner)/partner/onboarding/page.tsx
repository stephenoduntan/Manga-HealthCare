'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  FileCheck,
  Upload,
  Clock,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { authorizedApiFetch, getAuthSession, saveAuthSession } from '@/lib/api-client';

export default function PartnerOnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Full Facility Information
  const [facilityName, setFacilityName] = useState('');
  const [facilityType, setFacilityType] = useState('PHARMACY');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Lagos');
  const [stateName, setStateName] = useState('Lagos');

  // Step 2: License / Certification Upload
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseFileName, setLicenseFileName] = useState<string | null>(null);
  const [licenseDocumentUrl, setLicenseDocumentUrl] = useState<string | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  // Step 3: Availability Schedule
  const [operatingDays, setOperatingDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ]);
  const [shiftHours, setShiftHours] = useState('08:00 AM - 08:00 PM (WAT)');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    const session = getAuthSession();
    if (session?.user?.name && session.user.name !== 'New Healthcare Partner') {
      setFacilityName(session.user.name);
    }
    if (session?.user?.phone) {
      setPhone(session.user.phone);
    }
  }, []);

  const toggleDay = (day: string) => {
    setOperatingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleDocumentSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    setIsUploadingDoc(true);

    const formData = new FormData();
    formData.append('document', file);
    formData.append('file_name', file.name);

    const res = await authorizedApiFetch<{ file_name?: string; document_url?: string }>(
      '/api/v1/partners/onboarding/document',
      { method: 'POST', body: formData },
    );
    setIsUploadingDoc(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to upload facility accreditation document.');
      return;
    }

    setLicenseFileName(res.data?.file_name || file.name);
    setLicenseDocumentUrl(res.data?.document_url || `/uploads/${file.name}`);
  };

  const handleNext = () => {
    setErrorMessage(null);
    if (step === 1) {
      if (!facilityName.trim() || !facilityType.trim() || !address.trim() || !contactPerson.trim()) {
        setErrorMessage('Facility Name, Facility Type, Primary Contact Person, and Street Address are required.');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!licenseNumber.trim() || !licenseDocumentUrl) {
        setErrorMessage('Regulatory License Number (PCN/MLSCN/HEFAMAA) and Certificate upload are required.');
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (operatingDays.length === 0 || !shiftHours.trim()) {
      setErrorMessage('Select operating days and opening hours for your facility.');
      return;
    }

    setIsSubmitting(true);
    const res = await authorizedApiFetch('/api/v1/partners/onboarding', {
      method: 'POST',
      body: JSON.stringify({
        facility_name: facilityName.trim(),
        facility_type: facilityType,
        license_number: licenseNumber.trim(),
        address: address.trim(),
        city: city.trim() || undefined,
        state: stateName.trim() || undefined,
        contact_person: contactPerson.trim(),
        phone: phone.trim() || undefined,
        license_document_url: licenseDocumentUrl || undefined,
        availability_days: operatingDays,
        shift_hours: shiftHours.trim(),
      }),
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to submit partner accreditation.');
      return;
    }

    const session = getAuthSession();
    if (session?.user) {
      saveAuthSession({
        ...session,
        user: {
          ...session.user,
          name: facilityName.trim(),
          verification_status: 'PENDING',
          onboarding_tour_completed: false,
          partner_profile: {
            facility_name: facilityName.trim(),
            facility_type: facilityType,
            license_number: licenseNumber.trim(),
            verification_status: 'PENDING',
            profile_completed: true,
          },
        },
      });
    }

    setSubmittedNotice(
      'Facility profile & accreditation documents sent to Admin for vetting. Opening your Partner Dashboard tour...',
    );

    setTimeout(() => {
      router.push('/partner/lookup?tour=1');
    }, 900);
  };

  return (
    <div className="min-h-screen bg-[#f8f3eb] px-4 py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Partner Accreditation &amp; Onboarding
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
            Pharmacy &amp; Diagnostic Facility Setup
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Complete all three steps so Admin Ops can verify your PCN/MLSCN accreditation and activate Patient ID fulfillment.
          </p>
        </div>

        {/* 3-Step Indicator */}
        <div className="grid grid-cols-3 gap-2 bg-white p-1.5 rounded-2xl border border-neutral-200 shadow-xs text-xs">
          {[
            { num: 1 as const, label: '1. Facility Info' },
            { num: 2 as const, label: '2. License Upload' },
            { num: 3 as const, label: '3. Operating Hours' },
          ].map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num < step) setStep(item.num);
              }}
              className={`py-2.5 px-3 rounded-xl font-semibold transition ${
                step === item.num
                  ? 'bg-[#0a3922] text-white shadow-xs'
                  : step > item.num
                  ? 'bg-[#e1f4df] text-[#0f3e17]'
                  : 'text-[#747679]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331] flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {submittedNotice && (
          <div className="p-4 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] text-xs text-[#0f3e17] font-semibold flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#31ce01] shrink-0" />
            <span>{submittedNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {step === 1 && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-5">
              <div className="flex items-center gap-2 pb-3 border-b border-neutral-100">
                <Building2 className="w-5 h-5 text-[#4865ff]" />
                <h2 className="font-serif text-2xl text-[#080331]">1. Full Facility Information</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    Registered Facility Name *
                  </label>
                  <input
                    type="text"
                    value={facilityName}
                    onChange={(e) => setFacilityName(e.target.value)}
                    placeholder="MedPlus Pharmacy Victoria Island"
                    className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    Facility Category *
                  </label>
                  <select
                    value={facilityType}
                    onChange={(e) => setFacilityType(e.target.value)}
                    className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                  >
                    <option value="PHARMACY">Registered Community Pharmacy (PCN)</option>
                    <option value="DIAGNOSTIC_LAB">Diagnostic &amp; Pathology Lab (MLSCN)</option>
                    <option value="REFERRAL_HOSPITAL">Specialist Referral Hospital (HEFAMAA)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    Lead Pharmacist / Medical Director *
                  </label>
                  <input
                    type="text"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    placeholder="Pharm. Funke Adeoye"
                    className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    Facility Contact Phone
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+2348000000000"
                    className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  Physical Street Address *
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="14 Adeola Odeku Street, Victoria Island"
                  className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleNext}
                  className="bg-[#0a3922] text-white px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#0f3e17]"
                >
                  <span>Continue to License Upload</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-5">
              <div className="flex items-center gap-2 pb-3 border-b border-neutral-100">
                <FileCheck className="w-5 h-5 text-[#31ce01]" />
                <h2 className="font-serif text-2xl text-[#080331]">2. License &amp; Certification Docs</h2>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  Regulatory License / Registration Number (PCN / MLSCN / HEFAMAA) *
                </label>
                <input
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="e.g. PCN-LAG-88412"
                  className="w-full text-sm font-mono font-bold border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                  required
                />
              </div>

              <div className="p-4 rounded-2xl bg-[#f8f3eb] border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <strong className="text-xs text-[#080331] block">
                    Upload Facility Operating License / Certificate (PDF or Image) *
                  </strong>
                  <span className="text-[11px] text-[#747679]">
                    {licenseFileName ? `Uploaded: ${licenseFileName}` : 'No file uploaded yet'}
                  </span>
                </div>

                <label className="cursor-pointer bg-white text-[#0a3922] border border-[#0a3922]/25 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploadingDoc ? 'Uploading...' : licenseFileName ? 'Replace Document' : 'Upload Document'}</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleDocumentSelect}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 py-3 rounded-full border border-neutral-200 text-xs font-semibold text-[#747679] inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="button"
                  disabled={isUploadingDoc}
                  onClick={handleNext}
                  className="bg-[#0a3922] text-white px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#0f3e17]"
                >
                  <span>Continue to Availability Schedule</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-5">
              <div className="flex items-center gap-2 pb-3 border-b border-neutral-100">
                <Clock className="w-5 h-5 text-[#0a3922]" />
                <h2 className="font-serif text-2xl text-[#080331]">3. Operating Schedule &amp; Submission</h2>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-2">
                  Active Operating Days *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(
                    (day) => {
                      const active = operatingDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={`py-2 px-2 rounded-xl text-xs font-medium border text-center transition ${
                            active
                              ? 'bg-[#e1f4df] text-[#0f3e17] border-[#b1dbb8] font-semibold'
                              : 'bg-white text-[#747679] border-neutral-200'
                          }`}
                        >
                          {day.slice(0, 3)}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  Dispensing / Lab Collection Hours *
                </label>
                <input
                  type="text"
                  value={shiftHours}
                  onChange={(e) => setShiftHours(e.target.value)}
                  className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                />
              </div>

              <div className="p-4 rounded-2xl bg-[#f8f3eb] border border-neutral-200 text-xs space-y-1">
                <strong className="text-[#080331] block">Application Summary for Admin Review</strong>
                <div>{facilityName} ({facilityType}) • {address}, {city}</div>
                <div>License: {licenseNumber} • Document: {licenseFileName}</div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-3 rounded-full border border-neutral-200 text-xs font-semibold text-[#747679] inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[#ff643b] text-white px-8 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-50"
                >
                  <span>{isSubmitting ? 'Submitting to Admin...' : 'Submit Facility for Admin Vetting'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
