'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck,
  GraduationCap,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { authorizedApiFetch, getAuthSession, saveAuthSession } from '@/lib/api-client';
import { useDoctorProfile } from '@/hooks/use-portal-queries';

type OnboardingSectionKey = 'license' | 'degrees' | 'schedule' | 'payout' | 'consent';

const ONBOARDING_SECTIONS: Array<{
  key: OnboardingSectionKey;
  title: string;
  subtitle: string;
}> = [
  { key: 'license', title: 'MDCN License', subtitle: 'Folio number & certificate' },
  { key: 'degrees', title: 'Degrees & Fees', subtitle: 'Qualifications & consultation rate' },
  { key: 'schedule', title: 'Availability / Schedule', subtitle: 'Weekly days & shift hours' },
  { key: 'payout', title: 'Payout Account', subtitle: 'Biweekly bank settlement details' },
  { key: 'consent', title: 'Clinician Consent', subtitle: 'NDPR & MDCN practitioner terms' },
];

const NIGERIAN_BANKS = [
  'Access Bank',
  'First Bank of Nigeria',
  'Guaranty Trust Bank (GTBank)',
  'United Bank for Africa (UBA)',
  'Zenith Bank',
  'Fidelity Bank',
  'First City Monument Bank (FCMB)',
  'Stanbic IBTC Bank',
  'Sterling Bank',
  'Union Bank',
  'Wema Bank',
  'Moniepoint MFB',
  'Kuda Bank',
  'Opay',
] as const;

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

const LANGUAGES = ['English', 'Pidgin', 'Yoruba', 'Igbo', 'Hausa', 'French'] as const;

export default function DoctorOnboardingPage() {
  const router = useRouter();
  const { data: existingProfile } = useDoctorProfile(true);
  const hydratedRef = useRef(false);
  const [activeSection, setActiveSection] = useState<OnboardingSectionKey>('license');
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // 1. MDCN Practicing License
  const [doctorName, setDoctorName] = useState('');
  const [email, setEmail] = useState('');
  const [mdcnNumber, setMdcnNumber] = useState('');
  const [primarySpecialty, setPrimarySpecialty] = useState(
    'General Practice & Emergency Medicine',
  );
  const [licenseFileName, setLicenseFileName] = useState<string | null>(null);
  const [licenseDocumentUrl, setLicenseDocumentUrl] = useState<string | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  // 2. Medical Degrees & Background
  const [qualifications, setQualifications] = useState('');
  const [yearsExperience, setYearsExperience] = useState('5');
  const [standardFee, setStandardFee] = useState('10000');
  const [followupFee, setFollowupFee] = useState('5000');
  const [bio, setBio] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['English']);

  // 3. Availability & Schedule
  const [activeDays, setActiveDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
  ]);
  const [shiftHours, setShiftHours] = useState('09:00 AM - 05:00 PM (WAT)');

  // 4. Payout Account
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');

  // 5. Clinician Consent Form
  const [ndprConsent, setNdprConsent] = useState(false);
  const [telemedComplianceConsent, setTelemedComplianceConsent] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    const session = getAuthSession();
    if (!session?.access_token) {
      router.replace('/doctor/auth');
      return;
    }
    setIsCheckingAuth(false);
    if (session.user?.name && session.user.name !== 'Medical Professional') {
      setDoctorName(session.user.name);
    }
    if (session.user?.email) {
      setEmail(session.user.email);
    }
    if (
      session.user?.doctor_profile?.mdcn_license_number &&
      !session.user.doctor_profile.mdcn_license_number.startsWith('MDCN-TMP-')
    ) {
      setMdcnNumber(session.user.doctor_profile.mdcn_license_number);
    }
    if (session.user?.ndpr_consent) setNdprConsent(true);
    if (session.user?.telemedicine_consent) setTelemedComplianceConsent(true);
  }, [router]);

  useEffect(() => {
    if (!existingProfile || hydratedRef.current) return;
    hydratedRef.current = true;
    const dp = existingProfile.doctor_profile;
    if (existingProfile.name && existingProfile.name !== 'Medical Professional') {
      setDoctorName(existingProfile.name);
    }
    if (existingProfile.email) setEmail(existingProfile.email);
    if (dp?.mdcn_license_number && !dp.mdcn_license_number.startsWith('MDCN-TMP-')) {
      setMdcnNumber(dp.mdcn_license_number);
    }
    if (dp?.specialty) setPrimarySpecialty(dp.specialty);
    if (dp?.license_document_url) {
      setLicenseDocumentUrl(dp.license_document_url);
      setLicenseFileName(dp.license_document_url.split('/').pop() || 'Uploaded License');
    }
    if (dp?.medical_degree_details && !dp.medical_degree_details.startsWith('Pending')) {
      setQualifications(dp.medical_degree_details);
    }
    if (dp?.years_experience) setYearsExperience(String(dp.years_experience));
    if (dp?.consultation_fee) setStandardFee(String(dp.consultation_fee));
    if (dp?.followup_fee) setFollowupFee(String(dp.followup_fee));
    if (dp?.bio) setBio(dp.bio);
    if (Array.isArray(dp?.languages) && dp.languages.length > 0) {
      setSelectedLanguages(dp.languages);
    }
    const sched = dp?.availability_schedule;
    if (Array.isArray(sched?.days) && sched.days.length > 0) setActiveDays(sched.days);
    if (sched?.shift_hours) setShiftHours(sched.shift_hours);
    const payout = existingProfile.payout_account || sched?.payout_account;
    if (payout?.bank_name) setBankName(payout.bank_name);
    if (payout?.account_number) setAccountNumber(payout.account_number);
    if (payout?.account_name) setAccountName(payout.account_name);
    if (existingProfile.ndpr_consent) setNdprConsent(true);
    if (existingProfile.telemedicine_consent) setTelemedComplianceConsent(true);
  }, [existingProfile]);

  const toggleLanguage = (lang: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(lang) ? (prev.length > 1 ? prev.filter((l) => l !== lang) : prev) : [...prev, lang],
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

  const sectionStatus = useMemo(() => {
    const licenseDone = Boolean(
      doctorName.trim() && mdcnNumber.trim() && primarySpecialty.trim() && licenseDocumentUrl,
    );
    const degreesDone = Boolean(
      qualifications.trim() &&
        Number(yearsExperience) >= 0 &&
        Number(standardFee) > 0 &&
        selectedLanguages.length > 0,
    );
    const scheduleDone = Boolean(activeDays.length > 0 && shiftHours.trim());
    const payoutDone = Boolean(
      bankName.trim() && accountNumber.replace(/\D/g, '').length === 10 && accountName.trim(),
    );
    const consentDone = Boolean(ndprConsent && telemedComplianceConsent);

    const missingLabels: string[] = [];
    if (!licenseDone) missingLabels.push('MDCN License & Certificate');
    if (!degreesDone) missingLabels.push('Medical Degrees & Fees');
    if (!scheduleDone) missingLabels.push('Availability Schedule');
    if (!payoutDone) missingLabels.push('Payout Account (10-digit NUBAN)');
    if (!consentDone) missingLabels.push('Clinician Consent');

    return {
      license: licenseDone,
      degrees: degreesDone,
      schedule: scheduleDone,
      payout: payoutDone,
      consent: consentDone,
      allComplete: licenseDone && degreesDone && scheduleDone && payoutDone && consentDone,
      missingLabels,
    };
  }, [
    doctorName,
    mdcnNumber,
    primarySpecialty,
    licenseDocumentUrl,
    qualifications,
    yearsExperience,
    standardFee,
    selectedLanguages,
    activeDays,
    shiftHours,
    bankName,
    accountNumber,
    accountName,
    ndprConsent,
    telemedComplianceConsent,
  ]);

  const handleSubmitOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!sectionStatus.allComplete) {
      setErrorMessage(
        `All onboarding sections are required before submitting for Admin vetting. Remaining: ${sectionStatus.missingLabels.join(', ')}.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const consentRes = await authorizedApiFetch('/api/v1/auth/consent', {
        method: 'POST',
        body: JSON.stringify({
          telemedicine_consent: true,
          ndpr_consent: true,
          terms_accepted: true,
        }),
      });
      if (!consentRes.ok) {
        setErrorMessage(
          consentRes.errorMessage || 'Failed to record clinician consent agreement.',
        );
        return;
      }

      const res = await authorizedApiFetch<{
        verification_status?: string;
        profile?: any;
        message?: string;
      }>('/api/v1/doctors/onboarding', {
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
          payout_account: {
            bank_name: bankName.trim(),
            account_number: accountNumber.replace(/\D/g, ''),
            account_name: accountName.trim(),
          },
        }),
      });

      if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Failed to submit doctor onboarding credentials.');
        return;
      }

      const session = getAuthSession();
      if (session?.user) {
        saveAuthSession({
          ...session,
          user: {
            ...session.user,
            name: doctorName.trim(),
            ndpr_consent: true,
            telemedicine_consent: true,
            verification_status: 'PENDING',
            doctor_profile: {
              ...session.user.doctor_profile,
              verification_status: 'PENDING',
              mdcn_license_number: mdcnNumber.trim(),
              specialty: primarySpecialty.trim(),
              profile_completed: true,
            },
          },
        });
      }

      setSubmittedNotice(
        res.data?.message ||
          'Credentials, schedule, payout account, and consent submitted for Admin MDCN vetting.',
      );
      setTimeout(() => {
        router.push('/doctor/dashboard?tour=1');
      }, 1000);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="py-20 text-center text-xs text-[#747679]">
        Loading Clinician Onboarding Setup...
      </div>
    );
  }

  const currentIdx = ONBOARDING_SECTIONS.findIndex((s) => s.key === activeSection);
  const prevSection = currentIdx > 0 ? ONBOARDING_SECTIONS[currentIdx - 1] : null;
  const nextSection =
    currentIdx < ONBOARDING_SECTIONS.length - 1 ? ONBOARDING_SECTIONS[currentIdx + 1] : null;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* Focused Header (Dedicated Onboarding Screen) */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-sm">
              M
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-3 py-0.5 rounded-full border border-[#b1dbb8]">
              Clinician Onboarding Setup
            </span>
          </div>
          <h1 className="font-serif text-3xl text-[#080331] font-normal pt-1">
            Complete Your Practitioner Registration
          </h1>
          <p className="text-xs sm:text-sm text-[#747679]">
            All five sections must be completed before submitting your profile for Admin MDCN
            vetting. You can also skip and return later from your dashboard.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push('/doctor/dashboard')}
          className="px-5 py-2.5 rounded-full bg-[#f8f3eb] border border-neutral-300 text-xs font-semibold text-[#080331] hover:bg-neutral-100 transition shrink-0 self-start sm:self-center"
        >
          Skip for Now &rarr; Go to Dashboard
        </button>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-[#ffede8] border border-[#ff643b]/40 flex items-start gap-2.5 text-xs text-[#c93b18]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {submittedNotice && (
        <div className="p-4 rounded-xl bg-[#e1f4df] border border-[#b1dbb8] flex items-center gap-2.5 text-xs text-[#0f3e17] font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{submittedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mini Side Navigation */}
        <aside
          aria-label="Clinician Onboarding Sections"
          className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl p-3 border border-[#efeeeb] shadow-xs space-y-3 lg:sticky lg:top-6"
        >
          <div className="px-3 py-1.5 border-b border-[#efeeeb] hidden lg:block">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679]">
              Setup Checklist ({Object.values(sectionStatus).filter((v) => v === true).length - (sectionStatus.allComplete ? 1 : 0)}/5)
            </span>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {ONBOARDING_SECTIONS.map((sec, idx) => {
              const isActive = activeSection === sec.key;
              const isDone = sectionStatus[sec.key];
              const Icon =
                sec.key === 'license'
                  ? FileCheck
                  : sec.key === 'degrees'
                  ? GraduationCap
                  : sec.key === 'schedule'
                  ? Calendar
                  : sec.key === 'payout'
                  ? Building2
                  : ShieldCheck;

              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => setActiveSection(sec.key)}
                  className={`shrink-0 lg:w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 transition border ${
                    isActive
                      ? 'bg-[#0a3922] text-white border-[#0a3922] shadow-xs'
                      : 'bg-transparent text-[#080331] border-transparent hover:bg-[#f8f3eb]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#e1f4df]' : 'text-[#0a3922]'
                      }`}
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-semibold block truncate">
                        {idx + 1}. {sec.title}
                      </span>
                      <span
                        className={`text-[10px] hidden lg:block truncate ${
                          isActive ? 'text-[#cfe7d3]' : 'text-[#747679]'
                        }`}
                      >
                        {sec.subtitle}
                      </span>
                    </div>
                  </div>
                  {isDone ? (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#31ce01]' : 'text-[#0f3e17]'
                      }`}
                    />
                  ) : (
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isActive ? 'bg-[#ff643b]' : 'bg-neutral-300'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {!sectionStatus.allComplete && (
            <div className="hidden lg:block p-3 rounded-xl bg-[#f8f3eb] border border-[#efeeeb] text-[11px] text-[#747679] space-y-1">
              <strong className="text-[#080331] block">Required for Vetting:</strong>
              <ul className="list-disc pl-4 space-y-0.5">
                {sectionStatus.missingLabels.map((lbl) => (
                  <li key={lbl}>{lbl}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        {/* Active Setup Form Panel */}
        <form onSubmit={handleSubmitOnboarding} className="lg:col-span-8 xl:col-span-9 space-y-6">
          {/* 1. MDCN Practicing License */}
          {activeSection === 'license' && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
                <FileCheck className="w-5 h-5 text-[#0a3922]" />
                <div>
                  <h2 className="font-serif text-xl text-[#080331]">
                    1. MDCN Practicing License Verification
                  </h2>
                  <p className="text-xs text-[#747679]">
                    Upload your current Annual MDCN Practicing Certificate so Operations can verify
                    your registry standing.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Full Registered Medical Name *
                  </label>
                  <input
                    type="text"
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    placeholder="e.g. Dr. Chidi Okafor"
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Verified Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    readOnly
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-neutral-100 text-[#747679]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    MDCN Folio / License Number *
                  </label>
                  <input
                    type="text"
                    value={mdcnNumber}
                    onChange={(e) => setMdcnNumber(e.target.value)}
                    placeholder="e.g. MDCN/R/48291"
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Primary Clinical Specialty *
                  </label>
                  <input
                    type="text"
                    value={primarySpecialty}
                    onChange={(e) => setPrimarySpecialty(e.target.value)}
                    placeholder="e.g. General Practice / Family Medicine / Psychiatry"
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#080331] mb-2">
                  Annual Practicing License Certificate (PDF, JPG, PNG) *
                </label>
                <label className="border-2 border-dashed border-[#b1dbb8] rounded-xl p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-[#f8f3eb]/50 transition">
                  <div className="flex items-center gap-3 text-xs">
                    <Upload className="w-5 h-5 text-[#0a3922] shrink-0" />
                    <div>
                      <strong className="text-[#080331] block">
                        {isUploadingDoc
                          ? 'Uploading document to encrypted storage...'
                          : licenseFileName || 'Click to choose MDCN certificate'}
                      </strong>
                      <span className="text-[#747679]">
                        {licenseDocumentUrl ? 'Document uploaded & linked' : 'Required for Admin review'}
                      </span>
                    </div>
                  </div>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={handleDocumentSelect}
                    className="hidden"
                  />
                  {licenseDocumentUrl && <CheckCircle2 className="w-5 h-5 text-[#31ce01] shrink-0" />}
                </label>
              </div>
            </div>
          )}

          {/* 2. Medical Degrees & Fees */}
          {activeSection === 'degrees' && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
                <GraduationCap className="w-5 h-5 text-[#0a3922]" />
                <div>
                  <h2 className="font-serif text-xl text-[#080331]">
                    2. Medical Degrees, Fees &amp; Background
                  </h2>
                  <p className="text-xs text-[#747679]">
                    Enter your academic degrees, clinical experience, spoken languages, and patient
                    consultation fees.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#080331] mb-1">
                  Medical Degrees &amp; Postgraduate Fellowships *
                </label>
                <input
                  type="text"
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                  placeholder="e.g. MBBS (Lagos), FWACP (Family Medicine)"
                  className="w-full text-xs border border-neutral-200 rounded-xl px-3.5 py-2.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Years Experience *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Standard Consultation Fee (₦) *
                  </label>
                  <input
                    type="number"
                    min={1000}
                    value={standardFee}
                    onChange={(e) => setStandardFee(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Follow-Up Fee (₦)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={followupFee}
                    onChange={(e) => setFollowupFee(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#080331] mb-2">
                  Spoken Consultation Languages *
                </label>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleLanguage(lang)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                        selectedLanguages.includes(lang)
                          ? 'bg-[#0a3922] text-white border-[#0a3922]'
                          : 'bg-[#f8f3eb]/60 text-[#080331] border-neutral-200'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#080331] mb-1">
                  Clinical Practice Bio
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share your clinical background and patient care focus..."
                  className="w-full text-xs border border-neutral-200 rounded-xl p-3 bg-[#f8f3eb]/20"
                />
              </div>
            </div>
          )}

          {/* 3. Availability & Schedule */}
          {activeSection === 'schedule' && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
                <Clock className="w-5 h-5 text-[#0a3922]" />
                <div>
                  <h2 className="font-serif text-xl text-[#080331]">
                    3. Availability &amp; Weekly Schedule
                  </h2>
                  <p className="text-xs text-[#747679]">
                    Select the days and hours you are available for Instant Queue or Scheduled
                    video consultations.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#080331] mb-2">
                  Weekly Consultation Days *
                </label>
                <div className="flex flex-wrap gap-2">
                  {DAYS_OF_WEEK.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                        activeDays.includes(day)
                          ? 'bg-[#0a3922] text-white border-[#0a3922]'
                          : 'bg-[#f8f3eb]/60 text-[#080331] border-neutral-200'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#080331] mb-1">
                  Preferred Shift Window (WAT) *
                </label>
                <input
                  type="text"
                  value={shiftHours}
                  onChange={(e) => setShiftHours(e.target.value)}
                  placeholder="e.g. 09:00 AM - 05:00 PM (WAT)"
                  className="w-full text-xs border border-neutral-200 rounded-xl px-3.5 py-2.5"
                />
              </div>
            </div>
          )}

          {/* 4. Payout Account */}
          {activeSection === 'payout' && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
                <Building2 className="w-5 h-5 text-[#0a3922]" />
                <div>
                  <h2 className="font-serif text-xl text-[#080331]">
                    4. Biweekly Payout Bank Account
                  </h2>
                  <p className="text-xs text-[#747679]">
                    Consultation earnings (80% practitioner split) settle biweekly directly to this
                    verified Nigerian NUBAN account.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#080331] mb-1">
                    Settlement Bank Name *
                  </label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white"
                  >
                    <option value="">Select Nigerian Bank...</option>
                    {NIGERIAN_BANKS.map((bank) => (
                      <option key={bank} value={bank}>
                        {bank}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    10-Digit NUBAN Account Number *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="0123456789"
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Account Holder Name *
                  </label>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="Must match MDCN registered name"
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 5. Clinician Consent Form */}
          {activeSection === 'consent' && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
                <ShieldCheck className="w-5 h-5 text-[#0a3922]" />
                <div>
                  <h2 className="font-serif text-xl text-[#080331]">
                    5. Clinician NDPR &amp; Telemedicine Practice Consent
                  </h2>
                  <p className="text-xs text-[#747679]">
                    Mandatory practitioner attestation before Operations activates live consultations.
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#f8f3eb]/70 border border-[#efeeeb] space-y-3 text-xs text-[#222326] leading-relaxed">
                <h3 className="font-serif text-lg text-[#080331] font-normal">
                  NDPR &amp; MDCN Telemedicine Practitioner Attestation
                </h3>
                <p>
                  By submitting my credentials and practicing on Manga Healthcare, I voluntarily
                  consent to the collection, verification, and processing of my professional and
                  identity data in accordance with the Nigeria Data Protection Regulation (NDPR) and
                  applicable Medical and Dental Council of Nigeria (MDCN) guidelines.
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    All MDCN license folios, degrees, and certificates provided are authentic,
                    unencumbered, and currently valid.
                  </li>
                  <li>
                    Patient electronic health records accessed on this platform will remain strictly
                    confidential under NDPR audit controls.
                  </li>
                  <li>
                    Any acute medical emergency presenting during remote care will be escalated
                    immediately to in-person emergency services (112 / regional dispatch).
                  </li>
                </ul>
              </div>

              <div className="space-y-3 text-xs">
                <label
                  className={`p-4 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
                    ndprConsent ? 'bg-[#e1f4df]/50 border-[#b1dbb8]' : 'bg-white border-neutral-200'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={ndprConsent}
                    onChange={(e) => setNdprConsent(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#0a3922]"
                  />
                  <div>
                    <strong className="text-[#080331] block">
                      NDPR Data Processing &amp; Credential Verification Consent *
                    </strong>
                    <span className="text-[#747679]">
                      I agree to Manga Healthcare processing and verifying my practicing license and
                      payout details under NDPR controls.
                    </span>
                  </div>
                </label>

                <label
                  className={`p-4 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
                    telemedComplianceConsent
                      ? 'bg-[#e1f4df]/50 border-[#b1dbb8]'
                      : 'bg-white border-neutral-200'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={telemedComplianceConsent}
                    onChange={(e) => setTelemedComplianceConsent(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#0a3922]"
                  />
                  <div>
                    <strong className="text-[#080331] block">
                      MDCN Telemedicine Standard of Care Attestation *
                    </strong>
                    <span className="text-[#747679]">
                      I affirm compliance with MDCN remote prescribing, clinical documentation, and
                      emergency escalation rules.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Bottom Stepper + Strictly Gated Admin Vetting Submit Bar */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#efeeeb] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!prevSection}
                onClick={() => prevSection && setActiveSection(prevSection.key)}
                className="px-3.5 py-2 rounded-full border border-[#efeeeb] bg-[#f8f3eb]/60 text-xs font-semibold text-[#080331] inline-flex items-center gap-1 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={!nextSection}
                onClick={() => nextSection && setActiveSection(nextSection.key)}
                className="px-3.5 py-2 rounded-full border border-[#efeeeb] bg-[#f8f3eb]/60 text-xs font-semibold text-[#080331] inline-flex items-center gap-1 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="submit"
              disabled={!sectionStatus.allComplete || isSubmitting}
              className={`px-7 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 transition ${
                sectionStatus.allComplete && !isSubmitting
                  ? 'bg-[#0a3922] text-white hover:bg-[#0f3e17] shadow-xs'
                  : 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
              }`}
            >
              <span>
                {isSubmitting
                  ? 'Submitting for Admin Vetting...'
                  : sectionStatus.allComplete
                  ? 'Submit for Admin Vetting'
                  : 'Complete All 5 Sections to Submit'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
