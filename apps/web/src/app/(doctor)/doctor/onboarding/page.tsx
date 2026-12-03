'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Upload,
  CheckCircle2,
  FileCheck,
  GraduationCap,
  Clock,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import { authorizedApiFetch, getAuthSession, saveAuthSession } from '@/lib/api-client';

export default function DoctorOnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: MDCN Practicing License Verification
  const [doctorName, setDoctorName] = useState('');
  const [email, setEmail] = useState('');
  const [mdcnNumber, setMdcnNumber] = useState('');
  const [primarySpecialty, setPrimarySpecialty] = useState('General Practice & Emergency Medicine');
  const [licenseFileName, setLicenseFileName] = useState<string | null>(null);
  const [licenseDocumentUrl, setLicenseDocumentUrl] = useState<string | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  // Step 2: Medical Degrees & Background
  const [qualifications, setQualifications] = useState('');
  const [yearsExperience, setYearsExperience] = useState('5');
  const [standardFee, setStandardFee] = useState('10000');
  const [followupFee, setFollowupFee] = useState('5000');
  const [bio, setBio] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['English']);

  // Step 3: Availability Schedule
  const [activeDays, setActiveDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
  ]);
  const [shiftHours, setShiftHours] = useState('09:00 AM - 05:00 PM (WAT)');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    const session = getAuthSession();
    if (session?.user) {
      if (session.user.name && session.user.name !== 'Medical Professional') {
        setDoctorName(session.user.name);
      }
      if (session.user.email) {
        setEmail(session.user.email);
      }
      if (
        session.user.doctor_profile?.mdcn_license_number &&
        !session.user.doctor_profile.mdcn_license_number.startsWith('MDCN-TMP-')
      ) {
        setMdcnNumber(session.user.doctor_profile.mdcn_license_number);
      }
    }
  }, []);

  const toggleLanguage = (lang: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang],
    );
  };

  const toggleDay = (day: string) => {
    setActiveDays((prev) =>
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
      '/api/v1/doctors/onboarding/document',
      { method: 'POST', body: formData },
    );
    setIsUploadingDoc(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to upload MDCN practicing certificate.');
      return;
    }

    setLicenseFileName(res.data?.file_name || file.name);
    setLicenseDocumentUrl(res.data?.document_url || `/uploads/${file.name}`);
  };

  const handleNextStep = () => {
    setErrorMessage(null);
    if (step === 1) {
      if (!doctorName.trim() || !mdcnNumber.trim() || !primarySpecialty.trim()) {
        setErrorMessage('Full Registered Medical Name, MDCN Folio Number, and Primary Specialty are required.');
        return;
      }
      if (!licenseDocumentUrl) {
        setErrorMessage('Please upload your Annual MDCN Practicing License Certificate (PDF/Image).');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!qualifications.trim() || !yearsExperience.trim()) {
        setErrorMessage('Medical Degrees & Fellowships and Years of Experience are required.');
        return;
      }
      if (selectedLanguages.length === 0) {
        setErrorMessage('Select at least one spoken consultation language.');
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (activeDays.length === 0 || !shiftHours.trim()) {
      setErrorMessage('Select at least one active shift day and specify your consultation shift hours.');
      return;
    }

    setIsSubmitting(true);
    const res = await authorizedApiFetch('/api/v1/doctors/onboarding', {
      method: 'POST',
      body: JSON.stringify({
        name: doctorName.trim(),
        mdcn_license_number: mdcnNumber.trim(),
        medical_degree_details: qualifications.trim(),
        years_experience: Number(yearsExperience) || 1,
        specialty: primarySpecialty.trim(),
        bio: bio.trim() || undefined,
        languages: selectedLanguages,
        consultation_fee: Number(standardFee) || 10000,
        followup_fee: Number(followupFee) || 5000,
        license_document_url: licenseDocumentUrl || undefined,
        availability_days: activeDays,
        shift_hours: shiftHours.trim(),
        is_locum: false,
      }),
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Unable to submit MDCN onboarding credentials.');
      return;
    }

    const session = getAuthSession();
    if (session?.user) {
      saveAuthSession({
        ...session,
        user: {
          ...session.user,
          name: doctorName.trim(),
          verification_status: 'PENDING',
          onboarding_tour_completed: false,
          doctor_profile: {
            ...session.user.doctor_profile,
            mdcn_license_number: mdcnNumber.trim(),
            specialty: primarySpecialty.trim(),
            medical_degree_details: qualifications.trim(),
            verification_status: 'PENDING',
            profile_completed: true,
          },
        },
      });
    }

    setSubmittedNotice(
      'Your MDCN credentials and clinical schedule have been submitted to Admin for vetting. Opening your dashboard guide...',
    );

    setTimeout(() => {
      router.push('/doctor/dashboard?tour=1');
    }, 900);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
      <div>
        <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          Provider Credentialing &amp; Onboarding
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
          Doctor Registration (3-Step Setup)
        </h1>
        <p className="text-xs sm:text-sm text-[#747679] mt-1">
          Complete your MDCN verification, medical background, and shift schedule. Admin Ops reviews all applications before you go live.
        </p>
      </div>

      {/* 3-Step Indicator */}
      <div className="grid grid-cols-3 gap-2 bg-white p-1.5 rounded-2xl border border-neutral-200 shadow-xs text-xs">
        {[
          { num: 1 as const, label: '1. MDCN License' },
          { num: 2 as const, label: '2. Degrees & Bio' },
          { num: 3 as const, label: '3. Shift Schedule' },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() => {
              if (item.num < step) setStep(item.num);
            }}
            className={`py-2.5 px-3 rounded-xl font-semibold transition text-center ${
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

      <form onSubmit={handleSubmit} className="space-y-6">
        {step === 1 && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#31ce01]" />
                <h2 className="font-serif text-2xl text-[#080331] font-normal">
                  1. MDCN Practicing License Verification
                </h2>
              </div>
              <span className="text-[10px] bg-[#e1f4df] text-[#0f3e17] font-semibold px-2.5 py-1 rounded-full">
                Mandatory Section 1.0
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  Full Registered Medical Name *
                </label>
                <input
                  type="text"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  placeholder="Dr. Chidi Okafor"
                  className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  Verified Clinical Email
                </label>
                <input
                  type="email"
                  value={email}
                  readOnly
                  className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-neutral-100 text-[#747679]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  MDCN Folio / License Number *
                </label>
                <input
                  type="text"
                  value={mdcnNumber}
                  onChange={(e) => setMdcnNumber(e.target.value)}
                  placeholder="e.g. MDCN-78320"
                  className="w-full text-sm font-mono font-bold border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  Primary Specialty *
                </label>
                <select
                  value={primarySpecialty}
                  onChange={(e) => setPrimarySpecialty(e.target.value)}
                  className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                >
                  <option value="General Practice & Emergency Medicine">General Practice &amp; Emergency Medicine</option>
                  <option value="Family Medicine">Family Medicine</option>
                  <option value="Internal Medicine">Internal Medicine</option>
                  <option value="Mental Health & Therapy">Mental Health &amp; Therapy</option>
                  <option value="Pediatrics">Pediatrics</option>
                </select>
              </div>
            </div>

            {/* Real License Document Upload */}
            <div className="p-4 rounded-2xl bg-[#f8f3eb] border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#e1f4df] text-[#0f3e17] flex items-center justify-center shrink-0">
                  <FileCheck className="w-5 h-5 text-[#31ce01]" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#080331] block">
                    Annual MDCN Practicing License Certificate (PDF / JPG / PNG) *
                  </span>
                  <span className="text-[11px] text-[#747679]">
                    {licenseFileName
                      ? `Uploaded: ${licenseFileName}`
                      : 'No certificate uploaded yet'}
                  </span>
                </div>
              </div>

              <label className="cursor-pointer bg-white text-[#0a3922] border border-[#0a3922]/25 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#fffefc] transition inline-flex items-center gap-1.5 shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploadingDoc ? 'Uploading...' : licenseFileName ? 'Replace File' : 'Upload Certificate'}</span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleDocumentSelect}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={isUploadingDoc}
                onClick={handleNextStep}
                className="bg-[#0a3922] text-white px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#0f3e17]"
              >
                <span>Continue to Medical Degrees</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-neutral-100">
              <GraduationCap className="w-5 h-5 text-[#4865ff]" />
              <h2 className="font-serif text-2xl text-[#080331] font-normal">
                2. Medical Degrees &amp; Background
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  Medical Degrees &amp; Fellowships *
                </label>
                <input
                  type="text"
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                  placeholder="e.g. MBBS (Ibadan), FWACS"
                  className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  Years of Post-Qualification Experience *
                </label>
                <input
                  type="number"
                  min={1}
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                  className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  Standard Consultation Fee (NGN)
                </label>
                <input
                  type="number"
                  value={standardFee}
                  onChange={(e) => setStandardFee(e.target.value)}
                  className="w-full text-sm font-mono border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  14-Day Follow-Up Fee (NGN)
                </label>
                <input
                  type="number"
                  value={followupFee}
                  onChange={(e) => setFollowupFee(e.target.value)}
                  className="w-full text-sm font-mono border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                Clinician Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Briefly describe your clinical experience and areas of focus..."
                className="w-full text-sm border border-neutral-200 rounded-xl p-3 bg-[#f8f3eb]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-2">
                Spoken Languages *
              </label>
              <div className="flex flex-wrap gap-2">
                {['English', 'Yorùbá', 'Hausa', 'Igbo', 'Nigerian Pidgin', 'French'].map((lang) => {
                  const isSelected = selectedLanguages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleLanguage(lang)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                        isSelected
                          ? 'bg-[#0a3922] text-white border-[#0a3922] font-semibold'
                          : 'bg-white text-[#222326] border-neutral-200'
                      }`}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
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
                onClick={handleNextStep}
                className="bg-[#0a3922] text-white px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#0f3e17]"
              >
                <span>Continue to Availability Schedule</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-neutral-100">
              <Clock className="w-5 h-5 text-[#0a3922]" />
              <h2 className="font-serif text-2xl text-[#080331] font-normal">
                3. Telemedicine Availability Schedule &amp; Submission
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-2">
                Active Shift Days *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(
                  (day) => {
                    const isDayActive = activeDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`py-2 px-2 rounded-xl text-xs font-medium border text-center transition ${
                          isDayActive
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
                Active Consultation Shift Hours *
              </label>
              <input
                type="text"
                value={shiftHours}
                onChange={(e) => setShiftHours(e.target.value)}
                className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[#f8f3eb] border border-neutral-200 text-xs space-y-1">
              <strong className="text-[#080331] block">Submission Summary for Admin Vetting</strong>
              <div>Clinician: {doctorName} • MDCN: {mdcnNumber}</div>
              <div>Specialty: {primarySpecialty} • Degrees: {qualifications}</div>
              <div>Certificate: {licenseFileName || 'Attached'}</div>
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
                <span>{isSubmitting ? 'Submitting to Admin...' : 'Submit Application for Admin Vetting'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
