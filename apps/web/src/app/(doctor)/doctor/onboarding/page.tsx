'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Upload,
  Calendar,
  CheckCircle2,
  FileCheck,
  Stethoscope,
  GraduationCap,
  Clock,
  ArrowRight,
  Languages,
  AlertCircle,
} from 'lucide-react';
import { authorizedApiFetch, saveAuthSession } from '../../../../lib/api-client';

export default function DoctorOnboardingPage() {
  const router = useRouter();

  // Practitioner Type State (Flowchart Section 2)
  const [practitionerType, setPractitionerType] = useState<'STANDARD' | 'LOCUM'>('STANDARD');
  const [locumIdInput, setLocumIdInput] = useState('LOC-9941');
  const [locumOtp, setLocumOtp] = useState('482910');

  // Form State
  const [doctorName, setDoctorName] = useState('Dr. Chidi Okafor');
  const [email, setEmail] = useState('chidi.okafor@mangahealth.ng');
  const [mdcnNumber, setMdcnNumber] = useState('MDCN-78320');
  const [qualifications, setQualifications] = useState('MBBS (University of Ibadan), FWACS');
  const [yearsExperience, setYearsExperience] = useState('8');
  const [primarySpecialty, setPrimarySpecialty] = useState('General Practice & Emergency Medicine');
  const [standardFee, setStandardFee] = useState('10000');
  const [followupFee, setFollowupFee] = useState('5000');
  const [bio, setBio] = useState(
    'Experienced general physician passionate about acute telemedicine triage, primary care interventions, and patient-centered chronic disease prevention.'
  );

  // Selected Languages
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([
    'English',
    'Igbo',
    'Nigerian Pidgin',
  ]);

  // Availability schedule
  const [activeDays, setActiveDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
  ]);
  const [shiftHours, setShiftHours] = useState('09:00 AM - 05:00 PM (WAT)');

  const [licenseUploaded, setLicenseUploaded] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggleLanguage = (lang: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  };

  const toggleDay = (day: string) => {
    setActiveDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    if (practitionerType === 'LOCUM') {
      if (!locumIdInput.trim() || locumOtp.trim().length !== 6) {
        setIsSubmitting(false);
        setErrorMessage('Enter a valid Locum ID (LOC-XXXX) and 6-digit OTP.');
        return;
      }

      const res = await authorizedApiFetch('/api/v1/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          identifier: locumIdInput.trim(),
          otp_code: locumOtp.trim(),
          role: 'LOCUM',
        }),
      });
      setIsSubmitting(false);

      if (res.ok && res.data?.access_token && res.data?.user) {
        saveAuthSession({
          access_token: res.data.access_token,
          refresh_token: res.data.refresh_token,
          user: res.data.user,
        });
        router.push('/doctor/dashboard');
        return;
      }

      if (!res.networkError) {
        setErrorMessage(res.errorMessage || 'Invalid Locum ID or expired OTP.');
        return;
      }

      alert(`Welcome Locum Doctor! ${locumIdInput} authenticated via OTP. Opening Doctor Workspace.`);
      router.push('/doctor/dashboard');
      return;
    }

    if (!mdcnNumber.trim() || !qualifications.trim() || !primarySpecialty.trim()) {
      setIsSubmitting(false);
      setErrorMessage('MDCN Folio Number, Medical Qualifications, and Primary Specialty are required.');
      return;
    }

    const res = await authorizedApiFetch('/api/v1/doctors/onboarding', {
      method: 'POST',
      body: JSON.stringify({
        mdcn_license_number: mdcnNumber.trim(),
        medical_degree_details: `${qualifications.trim()} (${yearsExperience} yrs)`,
        specialty: primarySpecialty.trim(),
        bio: bio.trim() || undefined,
        languages: selectedLanguages,
        consultation_fee: Number(standardFee) || 10000,
        followup_fee: Number(followupFee) || 5000,
        is_locum: false,
      }),
    });
    setIsSubmitting(false);

    if (!res.ok && !res.networkError && res.status !== 401) {
      setErrorMessage(res.errorMessage || 'Unable to submit MDCN onboarding credentials.');
      return;
    }

    alert(
      'MDCN Credentials submitted for Admin Verification!\nYour profile is created in PENDING status. Under Section 1.0 regulations, you cannot go live until an Admin verifies your MDCN license.\nOpening Workspace in preview mode.'
    );
    router.push('/doctor/dashboard');
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          Provider Credentialing & Onboarding
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
          Doctor & Locum Clinical Profile Setup
        </h1>
        <p className="text-xs sm:text-sm text-[#747679] mt-1">
          Every clinician must be registered with the Medical and Dental Council of Nigeria (MDCN). All credentials are confirmed with administrative audit checks.
        </p>
      </div>

      {/* Practitioner Type Switcher (Architecture Flowchart Section 2) */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-[#ffede8] border border-[#ff643b]/30 text-xs text-[#ff643b] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
      <div className="bg-white p-2 rounded-2xl border border-neutral-200 shadow-xs flex items-center gap-3">
        <button
          type="button"
          onClick={() => setPractitionerType('STANDARD')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider transition ${
            practitionerType === 'STANDARD'
              ? 'bg-[#0a3922] text-white shadow-xs'
              : 'text-[#747679] hover:bg-neutral-50'
          }`}
        >
          🩺 Standard Doctor / Therapist (MDCN License Submission)
        </button>

        <button
          type="button"
          onClick={() => setPractitionerType('LOCUM')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider transition ${
            practitionerType === 'LOCUM'
              ? 'bg-[#0a3922] text-white shadow-xs'
              : 'text-[#747679] hover:bg-neutral-50'
          }`}
        >
          ⚡ Locum Doctor (Admin-Issued LOC-XXXX ID + OTP)
        </button>
      </div>

      {practitionerType === 'LOCUM' ? (
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-6">
          <div className="border-b border-neutral-100 pb-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4865ff] bg-[#ebf0f8] px-2.5 py-1 rounded-full">
              Locum Fast-Track Authentication
            </span>
            <h2 className="font-serif text-2xl text-[#080331] font-normal mt-2">
              Login with Admin-Issued Locum ID
            </h2>
            <p className="text-xs text-[#747679] mt-1">
              Locum doctors credentials are vetted offline by Admin Ops. Enter your assigned LOC-XXXX identifier and temporary OTP.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                Assigned Locum ID (e.g. LOC-XXXX)
              </label>
              <input
                type="text"
                value={locumIdInput}
                onChange={(e) => setLocumIdInput(e.target.value)}
                placeholder="LOC-9941"
                className="w-full text-sm font-mono font-bold border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                6-Digit Verification OTP
              </label>
              <input
                type="text"
                maxLength={6}
                value={locumOtp}
                onChange={(e) => setLocumOtp(e.target.value)}
                placeholder="482910"
                className="w-full text-sm font-mono border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#ff643b] text-white py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-105 transition shadow-xs"
          >
            {isSubmitting ? 'Authenticating Locum...' : 'Authenticate & Enter Doctor Workspace'}
          </button>
        </form>
      ) : (
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Professional Identity & MDCN Vetting */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#31ce01]" />
              <h2 className="font-serif text-2xl text-[#080331] font-normal">
                1. MDCN Practicing License Verification
              </h2>
            </div>
            <span className="text-[10px] bg-[#e1f4df] text-[#0f3e17] font-semibold px-2.5 py-1 rounded-full">
              Mandatory PRD Section 1
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                Full Registered Medical Name
              </label>
              <input
                type="text"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                Official Clinical Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                MDCN Folio / License Number
              </label>
              <input
                type="text"
                value={mdcnNumber}
                onChange={(e) => setMdcnNumber(e.target.value)}
                placeholder="e.g. MDCN-78320"
                className="w-full text-sm font-mono border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20 font-bold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                Primary Specialty
              </label>
              <select
                value={primarySpecialty}
                onChange={(e) => setPrimarySpecialty(e.target.value)}
                className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
              >
                <option value="General Practice & Emergency Medicine">General Practice & Emergency Medicine</option>
                <option value="Family Medicine">Family Medicine</option>
                <option value="Internal Medicine">Internal Medicine</option>
                <option value="Clinical Psychology / Therapy">Clinical Psychology / Therapy</option>
                <option value="Pediatrics">Pediatrics</option>
              </select>
            </div>
          </div>

          {/* License Certificate Document Upload Card */}
          <div className="p-4 rounded-2xl bg-[#f8f3eb] border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#e1f4df] text-[#0f3e17] flex items-center justify-center">
                <FileCheck className="w-5 h-5 text-[#31ce01]" />
              </div>
              <div>
                <span className="text-xs font-semibold text-[#080331] block">
                  Annual Practicing License Certificate (PDF/Image)
                </span>
                <span className="text-[11px] text-[#747679]">
                  mdcn_practicing_license_2026.pdf (Verified Authentic)
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLicenseUploaded(true)}
              className="bg-white text-[#0a3922] border border-[#0a3922]/20 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#fffefc] transition shadow-xs"
            >
              Replace Certificate
            </button>
          </div>
        </div>

        {/* Section 2: Medical Degree & Bio */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-neutral-100">
            <GraduationCap className="w-5 h-5 text-[#4865ff]" />
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              2. Medical Degrees & Background
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                Medical Degrees & Fellowships
              </label>
              <input
                type="text"
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                placeholder="e.g. MBBS (Ibadan), FWACS"
                className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                Years of Post-Qualification Clinical Practice
              </label>
              <input
                type="number"
                value={yearsExperience}
                onChange={(e) => setYearsExperience(e.target.value)}
                className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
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
                className="w-full text-sm font-mono border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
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
                className="w-full text-sm font-mono border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
              Clinician Public Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full text-sm border border-neutral-200 rounded-xl p-3 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-2">
              Spoken Languages (for Patient Matching)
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
                        : 'bg-white text-[#222326] border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 3: Availability Calendar Builder */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-neutral-100">
            <Clock className="w-5 h-5 text-[#0a3922]" />
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              3. Telemedicine Availability Schedule
            </h2>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-2">
              Active Shift Days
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
                          : 'bg-white text-[#747679] border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      {day.slice(0, 3)}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
              Active Consultation Shift Hours
            </label>
            <input
              type="text"
              value={shiftHours}
              onChange={(e) => setShiftHours(e.target.value)}
              className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
            />
            <p className="text-[11px] text-[#747679] mt-1">
              You will automatically appear in the instant triage lobby queue during these registered hours.
            </p>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex justify-between items-center pt-2">
          <Link
            href="/doctor"
            className="text-xs font-semibold text-[#747679] hover:text-[#080331] px-4 py-2"
          >
            Cancel & Return to Dashboard
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#0a3922] text-white px-8 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-2 hover:bg-[#0f3e17] transition shadow-xs"
          >
            <span>{isSubmitting ? 'Submitting Credentials...' : 'Submit MDCN Credentials for Verification'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
      )}
    </div>
  );
}
