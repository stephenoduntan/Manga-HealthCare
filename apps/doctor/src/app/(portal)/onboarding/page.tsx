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
  Loader2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { authorizedApiFetch, getAuthSession, saveAuthSession } from '@manga/portal-core/lib/api-client';
import {
  resolveDoctorBankAccount,
  useDoctorProfile,
  useNigerianBanks,
  usePlatformPricing,
} from '@manga/portal-core/hooks/use-portal-queries';
import {
  CLINICIAN_SPECIALTY_GROUPS,
  CLINICIAN_SPECIALTY_OPTIONS,
  ClinicianSpecialtyOption,
  getSpecialtyMeta,
} from '@manga/portal-core/lib/clinician-specialties';

type OnboardingSectionKey = 'license' | 'degrees' | 'schedule' | 'payout' | 'consent';

const ONBOARDING_SECTIONS: Array<{
  key: OnboardingSectionKey;
  title: string;
  subtitle: string;
}> = [
  { key: 'license', title: 'Profession & License', subtitle: 'Specialty, license & certificate' },
  { key: 'degrees', title: 'Degrees & Background', subtitle: 'Qualifications & platform fees' },
  { key: 'schedule', title: 'Availability / Schedule', subtitle: 'Weekly start & end times' },
  { key: 'payout', title: 'Payout Account', subtitle: 'Bank lookup & NUBAN verification' },
  { key: 'consent', title: 'Clinician Consent', subtitle: 'NDPR & practice compliance' },
];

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
  const { data: pricingConfig } = usePlatformPricing(true);
  const { data: banksList = [] } = useNigerianBanks(true);
  const hydratedRef = useRef(false);
  const [activeSection, setActiveSection] = useState<OnboardingSectionKey>('license');
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // 1. Profession & Regulatory License
  const [doctorName, setDoctorName] = useState('');
  const [email, setEmail] = useState('');
  const [primarySpecialty, setPrimarySpecialty] =
    useState<ClinicianSpecialtyOption['value']>('General Practitioner');
  const [practiceAsLocum, setPracticeAsLocum] = useState(false);
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseFileName, setLicenseFileName] = useState<string | null>(null);
  const [licenseDocumentUrl, setLicenseDocumentUrl] = useState<string | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  // 2. Medical/Professional Degrees & Background (Fees set centrally by Admin)
  const [qualifications, setQualifications] = useState('');
  const [yearsExperience, setYearsExperience] = useState('5');
  const [bio, setBio] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['English']);

  // 3. Availability & Schedule (Structured Start/End Times)
  const [activeDays, setActiveDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
  ]);
  const [scheduleMode, setScheduleMode] = useState<'UNIFORM' | 'CUSTOM'>('UNIFORM');
  const [uniformStart, setUniformStart] = useState('09:00');
  const [uniformEnd, setUniformEnd] = useState('17:00');
  const [daySchedules, setDaySchedules] = useState<
    Record<string, { start_time: string; end_time: string }>
  >({
    Monday: { start_time: '09:00', end_time: '17:00' },
    Tuesday: { start_time: '09:00', end_time: '17:00' },
    Wednesday: { start_time: '09:00', end_time: '17:00' },
    Thursday: { start_time: '09:00', end_time: '17:00' },
    Friday: { start_time: '09:00', end_time: '17:00' },
    Saturday: { start_time: '10:00', end_time: '14:00' },
    Sunday: { start_time: '12:00', end_time: '16:00' },
  });

  // 4. Payout Account with Paystack Bank Resolution
  const [bankCode, setBankCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [resolvingBank, setResolvingBank] = useState(false);
  const [bankResolveNote, setBankResolveNote] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // 5. Clinician Consent Form
  const [ndprConsent, setNdprConsent] = useState(false);
  const [telemedComplianceConsent, setTelemedComplianceConsent] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const specialtyMeta = useMemo(() => getSpecialtyMeta(primarySpecialty), [primarySpecialty]);

  useEffect(() => {
    const session = getAuthSession();
    if (!session?.access_token) {
      router.replace('/auth');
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
      setLicenseNumber(session.user.doctor_profile.mdcn_license_number);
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
      setLicenseNumber(dp.mdcn_license_number);
    }
    if (dp?.specialty) {
      setPrimarySpecialty(getSpecialtyMeta(dp.specialty).value);
    }
    if (dp?.license_document_url) {
      setLicenseDocumentUrl(dp.license_document_url);
      setLicenseFileName(dp.license_document_url.split('/').pop() || 'Uploaded Certificate');
    }
    if (dp?.medical_degree_details && !dp.medical_degree_details.startsWith('Pending')) {
      setQualifications(dp.medical_degree_details);
    }
    if (dp?.years_experience) setYearsExperience(String(dp.years_experience));
    if (dp?.bio) setBio(dp.bio);
    if (Array.isArray(dp?.languages) && dp.languages.length > 0) {
      setSelectedLanguages(dp.languages);
    }
    const sched = dp?.availability_schedule;
    if (Array.isArray(sched?.days) && sched.days.length > 0) setActiveDays(sched.days);
    if (sched?.schedule_config) {
      if (sched.schedule_config.mode === 'CUSTOM') setScheduleMode('CUSTOM');
      if (sched.schedule_config.uniform_start) setUniformStart(sched.schedule_config.uniform_start);
      if (sched.schedule_config.uniform_end) setUniformEnd(sched.schedule_config.uniform_end);
      if (sched.schedule_config.day_schedules) {
        setDaySchedules((prev) => ({ ...prev, ...sched.schedule_config.day_schedules }));
      }
    }
    const payout = existingProfile.payout_account || sched?.payout_account;
    if (payout?.bank_name) setBankName(payout.bank_name);
    if (payout?.bank_code) setBankCode(payout.bank_code);
    if (payout?.account_number) setAccountNumber(payout.account_number);
    if (payout?.account_name) setAccountName(payout.account_name);
    if (existingProfile.ndpr_consent) setNdprConsent(true);
    if (existingProfile.telemedicine_consent) setTelemedComplianceConsent(true);
  }, [existingProfile]);

  // Automatic Paystack Account Holder Name Lookup when Bank + 10-digit NUBAN entered
  useEffect(() => {
    const cleanAcc = accountNumber.replace(/\D/g, '');
    if (!bankCode || cleanAcc.length !== 10) {
      setBankResolveNote(null);
      return;
    }

    let cancelled = false;
    setResolvingBank(true);
    setBankResolveNote(null);

    const timer = window.setTimeout(() => {
      void resolveDoctorBankAccount(cleanAcc, bankCode).then((res) => {
        if (cancelled) return;
        setResolvingBank(false);
        if (res.resolved && res.account_name) {
          setAccountName(res.account_name);
          setBankResolveNote({
            ok: true,
            text: `Verified via Paystack NUBAN Lookup: ${res.account_name}`,
          });
        } else {
          setBankResolveNote({
            ok: false,
            text:
              res.message ||
              'Could not verify automatically with bank; confirm account holder name below.',
          });
        }
      });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [bankCode, accountNumber]);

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
      setErrorMessage(res.errorMessage || 'Failed to upload practicing certificate.');
      return;
    }

    setLicenseFileName(res.data?.file_name || file.name);
    setLicenseDocumentUrl(res.data?.document_url || `/uploads/${file.name}`);
  };

  const scheduleValid = useMemo(() => {
    if (activeDays.length === 0) return false;
    if (scheduleMode === 'UNIFORM') {
      return Boolean(uniformStart && uniformEnd && uniformEnd > uniformStart);
    }
    return activeDays.every((day) => {
      const slot = daySchedules[day];
      return Boolean(slot?.start_time && slot?.end_time && slot.end_time > slot.start_time);
    });
  }, [activeDays, scheduleMode, uniformStart, uniformEnd, daySchedules]);

  const formattedShiftSummary = useMemo(() => {
    if (scheduleMode === 'UNIFORM') {
      return `${uniformStart} - ${uniformEnd} (WAT)`;
    }
    return activeDays
      .map((d) => {
        const s = daySchedules[d];
        return s ? `${d.slice(0, 3)} ${s.start_time}-${s.end_time}` : d;
      })
      .join(', ');
  }, [scheduleMode, uniformStart, uniformEnd, activeDays, daySchedules]);

  const sectionStatus = useMemo(() => {
    const licenseDone = Boolean(
      doctorName.trim() && licenseNumber.trim() && primarySpecialty && licenseDocumentUrl,
    );
    const degreesDone = Boolean(
      qualifications.trim() && Number(yearsExperience) >= 0 && selectedLanguages.length > 0,
    );
    const scheduleDone = scheduleValid;
    const payoutDone = Boolean(
      bankName.trim() && accountNumber.replace(/\D/g, '').length === 10 && accountName.trim(),
    );
    const consentDone = Boolean(ndprConsent && telemedComplianceConsent);

    const missingLabels: string[] = [];
    if (!licenseDone) missingLabels.push(`${specialtyMeta.regulatoryBody} License & Certificate`);
    if (!degreesDone) missingLabels.push('Degrees & Background');
    if (!scheduleDone) missingLabels.push('Availability Start & End Time');
    if (!payoutDone) missingLabels.push('Payout Account (Bank + 10-digit NUBAN + Holder Name)');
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
    licenseNumber,
    primarySpecialty,
    licenseDocumentUrl,
    qualifications,
    yearsExperience,
    selectedLanguages,
    scheduleValid,
    bankName,
    accountNumber,
    accountName,
    ndprConsent,
    telemedComplianceConsent,
    specialtyMeta.regulatoryBody,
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

      const assignedFee = specialtyMeta.isMentalHealth
        ? pricingConfig?.mental_health_consultation_fee ?? 15000
        : pricingConfig?.general_consultation_fee ?? 10000;
      const assignedFollowup = specialtyMeta.isMentalHealth
        ? pricingConfig?.mental_health_followup_fee ?? 7500
        : pricingConfig?.general_followup_fee ?? 5000;

      const selectedDaySchedules = activeDays.reduce<
        Record<string, { start_time: string; end_time: string }>
      >((acc, day) => {
        acc[day] =
          scheduleMode === 'UNIFORM'
            ? { start_time: uniformStart, end_time: uniformEnd }
            : daySchedules[day] || { start_time: uniformStart, end_time: uniformEnd };
        return acc;
      }, {});

      const res = await authorizedApiFetch<{
        verification_status?: string;
        profile?: any;
        message?: string;
      }>('/api/v1/doctors/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          name: doctorName.trim(),
          mdcn_license_number: licenseNumber.trim(),
          medical_degree_details: qualifications.trim(),
          years_experience: Number(yearsExperience) || 1,
          specialty: primarySpecialty,
          is_locum: practiceAsLocum,
          regulatory_body: specialtyMeta.regulatoryBody,
          bio: bio.trim() || undefined,
          languages: selectedLanguages,
          consultation_fee: assignedFee,
          followup_fee: assignedFollowup,
          license_document_url: licenseDocumentUrl || undefined,
          availability_days: activeDays,
          shift_hours: formattedShiftSummary,
          availability_schedule_config: {
            mode: scheduleMode,
            uniform_start: uniformStart,
            uniform_end: uniformEnd,
            days: activeDays,
            day_schedules: selectedDaySchedules,
          },
          payout_account: {
            bank_name: bankName.trim(),
            bank_code: bankCode.trim() || undefined,
            account_number: accountNumber.replace(/\D/g, ''),
            account_name: accountName.trim(),
          },
        }),
      });

      if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Failed to submit clinician onboarding credentials.');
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
              mdcn_license_number: licenseNumber.trim(),
              specialty: primarySpecialty,
              profile_completed: true,
            },
          },
        });
      }

      setSubmittedNotice(
        res.data?.message ||
          'Credentials, schedule, payout account, and consent submitted for Admin verification.',
      );
      setTimeout(() => {
        router.push('/dashboard?tour=1');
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

  const platformConsultFee = specialtyMeta.isMentalHealth
    ? pricingConfig?.mental_health_consultation_fee ?? 15000
    : pricingConfig?.general_consultation_fee ?? 10000;
  const platformFollowupFee = specialtyMeta.isMentalHealth
    ? pricingConfig?.mental_health_followup_fee ?? 7500
    : pricingConfig?.general_followup_fee ?? 5000;
  const commissionPct = pricingConfig?.platform_commission_percent ?? 20;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* Focused Header (Dedicated Onboarding Screen) */}
      <div className="bg-white rounded-lg p-6 sm:p-7 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-8">
        <div className="space-y-1">
          {/* <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-sm">
              M
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-3 py-0.5 rounded-full border border-[#b1dbb8]">
              Clinician Onboarding Setup
            </span>
          </div> */}
          <h1 className="font-serif text-3xl text-[#080331] font-normal pt-1">
            Clinician Onboarding Setup
          </h1>
          <p className="text-xs sm:text-sm text-[#747679]">
            Supports General Practitioners, Psychiatrists, Counsellors (CPCN/CASSON),
            and Clinical Psychologists (NACP/NPA). Complete all 5 sections to submit for vetting.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push('/dashboard')}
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
          className="lg:col-span-4 xl:col-span-3 bg-white rounded-lg p-3 border border-[#efeeeb] space-y-3 lg:sticky lg:top-6"
        >
          {/* <div className="px-3 py-1.5 border-b border-[#efeeeb] hidden lg:block">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679]">
              Setup Checklist (
              {ONBOARDING_SECTIONS.filter((s) => sectionStatus[s.key]).length}/5)
            </span>
          </div> */}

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
                        {/* {idx + 1}.  */}
                        {sec.title}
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
          {/* 1. Primary Specialty Dropdown + Dynamic Regulatory License & Upload */}
          {activeSection === 'license' && (
            <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-2.5">
                  {/* <FileCheck className="w-5 h-5 text-[#0a3922]" /> */}
                  <div>
                    <h2 className="font-serif text-xl text-[#080331]">
                      {specialtyMeta.sectionTitle}
                    </h2>
                    <p className="text-xs text-[#747679]">{specialtyMeta.certificateDescription}</p>
                  </div>
                </div>
                {/* <span className="text-[11px] font-mono font-bold px-3 py-1 rounded-full bg-[#ebf0f8] text-[#4865ff]">
                  Registry: {specialtyMeta.regulatoryBody}
                </span> */}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Full Registered Name <span className="text-[#ff3b3b]">*</span>
                  </label>
                  <input
                    type="text"
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    placeholder="e.g. Dr. Chidi Sani Olusola"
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
                    Primary Clinical Specialty <span className="text-[#ff3b3b]">*</span>
                  </label>
                  <select
                    value={primarySpecialty}
                    onChange={(e) =>
                      setPrimarySpecialty(e.target.value as ClinicianSpecialtyOption['value'])
                    }
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white font-medium text-[#080331]"
                  >
                    {CLINICIAN_SPECIALTY_GROUPS.map((grp) => (
                      <optgroup key={grp.key} label={grp.title}>
                        {grp.options.map((opt) => (
                          <option key={opt.slug} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <label className="inline-flex items-center gap-2 mt-2 text-[11px] font-medium text-[#0f3e17] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={practiceAsLocum}
                      onChange={(e) => setPracticeAsLocum(e.target.checked)}
                      className="accent-[#0a3922]"
                    />
                    <span>Apply as On-Demand Locum Clinician (LOC-XXXX surge shifts)</span>
                  </label>
                </div>

                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    {specialtyMeta.licenseLabel} <span className="text-[#ff3b3b]">*</span>
                  </label>
                  <input
                    type="text"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder={specialtyMeta.licensePlaceholder}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#080331] mb-2">
                  {specialtyMeta.certificateLabel}
                </label>
                <label className="border-2 border-dashed border-[#b1dbb8] rounded-xl p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-[#f8f3eb]/50 transition">
                  <div className="flex items-center gap-3 text-xs">
                    <Upload className="w-5 h-5 text-[#0a3922] shrink-0" />
                    <div>
                      <strong className="text-[#080331] block">
                        {isUploadingDoc
                          ? 'Uploading certificate to encrypted storage...'
                          : licenseFileName ||
                            `Click to upload ${specialtyMeta.regulatoryBody} certificate`}
                      </strong>
                      <span className="text-[#747679]">
                        {licenseDocumentUrl
                          ? 'Certificate uploaded & attached'
                          : `Required ${specialtyMeta.regulatoryBody} document for Admin review`}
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

          {/* 2. Medical/Professional Degrees & Platform-Governed Fees (Read-Only) */}
          {activeSection === 'degrees' && (
            <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
                {/* <GraduationCap className="w-5 h-5 text-[#0a3922]" /> */}
                <div>
                  <h2 className="font-serif text-xl text-[#080331]">
                    Professional Degrees, Languages &amp; Background
                  </h2>
                  <p className="text-xs text-[#747679]">
                    Enter your academic qualifications, years in practice, spoken languages, and
                    clinical biography.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#080331] mb-1">
                    Academic Degrees, Fellowships &amp; Accreditations <span className="text-[#ff3b3b]">*</span>
                  </label>
                  <input
                    type="text"
                    value={qualifications}
                    onChange={(e) => setQualifications(e.target.value)}
                    placeholder="e.g. MBBS (Lagos), FWACP / M.Sc Clinical Psychology"
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Years Experience <span className="text-[#ff3b3b]">*</span>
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
              </div>

              {/* Read-Only Platform Fee Schedule Banner */}
              {/* <div className="p-4 rounded-xl bg-[#ebf0f8] border border-[#4865ff]/25 text-xs space-y-1.5">
                <strong className="text-[#080331] block">
                  Platform-Managed Consultation Fees ({specialtyMeta.value})
                </strong>
                <p className="text-[#222326]">
                  Patient Consultation Fee:{' '}
                  <strong className="font-mono">
                    ₦{Number(platformConsultFee).toLocaleString()}
                  </strong>{' '}
                  • 14-Day Follow-Up Fee:{' '}
                  <strong className="font-mono">
                    ₦{Number(platformFollowupFee).toLocaleString()}
                  </strong>{' '}
                  • Platform Commission:{' '}
                  <strong className="font-mono">{commissionPct}%</strong> (Your Payout Share:{' '}
                  <strong className="font-mono text-[#0f3e17]">
                    {Math.max(0, 100 - commissionPct)}%
                  </strong>
                  ).
                </p>
                <span className="text-[11px] text-[#747679] block">
                  Consultation pricing and commission splits are centrally managed by Manga
                  Operations.
                </span>
              </div> */}

              <div>
                <label className="block text-xs font-semibold text-[#080331] mb-2">
                  Spoken Consultation Languages <span className="text-[#ff3b3b]">*</span>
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

          {/* 3. Availability & Weekly Schedule (Separate Start & End Time inputs; Uniform or Per-Day) */}
          {activeSection === 'schedule' && (
            <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
                {/* <Clock className="w-5 h-5 text-[#0a3922]" /> */}
                <div>
                  <h2 className="font-serif text-xl text-[#080331]">
                    Availability &amp; Weekly Schedule
                  </h2>
                  <p className="text-xs text-[#747679]">
                    Select active days and specify Start Time &amp; End Time uniformly or individually
                    per day.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#080331] mb-2">
                  Weekly Consultation Days <span className="text-[#ff3b3b]">*</span>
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

              {/* Uniform vs Custom Per-Day Toggle */}
              <div className="flex flex-wrap gap-2 bg-[#f8f3eb] p-1.5 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setScheduleMode('UNIFORM')}
                  className={`flex-1 py-2 px-3 rounded-xl font-semibold transition ${
                    scheduleMode === 'UNIFORM'
                      ? 'bg-white text-[#0a3922] shadow-xs'
                      : 'text-[#747679]'
                  }`}
                >
                  Same Hours for All Selected Days
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleMode('CUSTOM')}
                  className={`flex-1 py-2 px-3 rounded-xl font-semibold transition ${
                    scheduleMode === 'CUSTOM'
                      ? 'bg-white text-[#0a3922] shadow-xs'
                      : 'text-[#747679]'
                  }`}
                >
                  Different Hours Per Day
                </button>
              </div>

              {scheduleMode === 'UNIFORM' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs p-4 rounded-xl bg-[#f8f3eb]/50 border border-[#efeeeb]">
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">
                      Start Time (WAT) <span className="text-[#ff3b3b]">*</span>
                    </label>
                    <input
                      type="time"
                      value={uniformStart}
                      onChange={(e) => setUniformStart(e.target.value)}
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">
                      End Time (WAT) <span className="text-[#ff3b3b]">*</span>
                    </label>
                    <input
                      type="time"
                      value={uniformEnd}
                      onChange={(e) => setUniformEnd(e.target.value)}
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white font-mono"
                    />
                  </div>
                  {uniformEnd <= uniformStart && (
                    <p className="sm:col-span-2 text-[#ff643b] font-medium">
                      End Time must be later than Start Time.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activeDays.length === 0 ? (
                    <p className="text-xs text-[#747679]">
                      Select at least one day above to set specific hours.
                    </p>
                  ) : (
                    activeDays.map((day) => {
                      const slot = daySchedules[day] || { start_time: '09:00', end_time: '17:00' };
                      const badRange = slot.end_time <= slot.start_time;
                      return (
                        <div
                          key={day}
                          className="p-3.5 rounded-xl bg-[#f8f3eb]/50 border border-[#efeeeb] grid grid-cols-1 sm:grid-cols-12 gap-3 items-center text-xs"
                        >
                          <strong className="sm:col-span-4 text-[#080331]">{day}</strong>
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] uppercase text-[#747679] mb-0.5">
                              Start Time
                            </label>
                            <input
                              type="time"
                              value={slot.start_time}
                              onChange={(e) =>
                                setDaySchedules((prev) => ({
                                  ...prev,
                                  [day]: { ...slot, start_time: e.target.value },
                                }))
                              }
                              className="w-full border border-neutral-200 rounded-lg px-2.5 py-1.5 bg-white font-mono"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] uppercase text-[#747679] mb-0.5">
                              End Time
                            </label>
                            <input
                              type="time"
                              value={slot.end_time}
                              onChange={(e) =>
                                setDaySchedules((prev) => ({
                                  ...prev,
                                  [day]: { ...slot, end_time: e.target.value },
                                }))
                              }
                              className={`w-full border rounded-lg px-2.5 py-1.5 bg-white font-mono ${
                                badRange ? 'border-[#ff643b]' : 'border-neutral-200'
                              }`}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {/* 4. Payout Account with Paystack Bank List & Auto Account Resolution */}
          {activeSection === 'payout' && (
            <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
                {/* <Building2 className="w-5 h-5 text-[#0a3922]" /> */}
                <div>
                  <h2 className="font-serif text-xl text-[#080331]">
                    Biweekly Payout Bank Account
                  </h2>
                  <p className="text-xs text-[#747679]">
                    Select your bank and enter your 10-digit NUBAN account number to verify and
                    populate the account holder name automatically.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#080331] mb-1">
                    Bank Name <span className="text-[#ff3b3b]">*</span>
                  </label>
                  <select
                    value={bankCode}
                    onChange={(e) => {
                      const code = e.target.value;
                      setBankCode(code);
                      const found = banksList.find((b) => b.code === code);
                      setBankName(found?.name || '');
                    }}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white"
                  >
                    <option value="">Select Nigerian Bank...</option>
                    {banksList.map((bank) => (
                      <option key={`${bank.code}-${bank.name}`} value={bank.code}>
                        {bank.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    10-Digit NUBAN Account Number <span className="text-[#ff3b3b]">*</span>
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
                    Account Holder Name <span className="text-[#ff3b3b]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      placeholder={
                        resolvingBank
                          ? 'Looking up account holder name...'
                          : 'Auto-filled via bank lookup or enter name'
                      }
                      disabled={resolvingBank}
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 pr-8 disabled:bg-neutral-50"
                    />
                    {resolvingBank && (
                      <Loader2 className="w-4 h-4 animate-spin text-[#4865ff] absolute right-3 top-3" />
                    )}
                  </div>
                </div>
              </div>

              {bankResolveNote && (
                <div
                  className={`p-3 rounded-xl text-xs border flex items-center gap-2 ${
                    bankResolveNote.ok
                      ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
                      : 'bg-[#f8f3eb] border-[#efeeeb] text-[#747679]'
                  }`}
                >
                  {bankResolveNote.ok && <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0a3922]" />}
                  <span>{bankResolveNote.text}</span>
                </div>
              )}
            </div>
          )}

          {/* 5. Clinician Consent Form */}
          {activeSection === 'consent' && (
            <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
                {/* <ShieldCheck className="w-5 h-5 text-[#0a3922]" /> */}
                <div>
                  <h2 className="font-serif text-xl text-[#080331]">
                    Clinician NDPR &amp; Telemedicine Practice Consent
                  </h2>
                  <p className="text-xs text-[#747679]">
                    Mandatory practitioner attestation before Operations activates live consultations.
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-lg bg-[#f8f3eb]/70 border border-[#efeeeb] space-y-3 text-xs text-[#222326] leading-relaxed">
                <h3 className="font-serif text-lg text-[#080331] font-normal">
                  NDPR &amp; Regulatory Telemedicine Practitioner Attestation
                </h3>
                <p>
                  By submitting my credentials and practicing on Manga Healthcare, I voluntarily
                  consent to the collection, verification, and processing of my professional and
                  identity data in accordance with the Nigeria Data Protection Regulation (NDPR) and
                  applicable regulatory body guidelines ({specialtyMeta.regulatoryBody}).
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    All license folios, degrees, and certificates provided under{' '}
                    <strong>{specialtyMeta.regulatoryBody}</strong> are authentic and currently
                    valid.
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
                      NDPR Data Processing &amp; Credential Verification Consent <span className="text-[#ff3b3b]">*</span>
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
                      Telemedicine Standard of Care Attestation ({specialtyMeta.regulatoryBody}) <span className="text-[#ff3b3b]">*</span>
                    </strong>
                    <span className="text-[#747679]">
                      I affirm compliance with remote consultation ethics, clinical documentation,
                      and emergency escalation rules.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Bottom Stepper + Strictly Gated Admin Vetting Submit Bar */}
          <div className="bg-white rounded-lg p-4 sm:p-5 border border-[#efeeeb] flex flex-wrap items-center justify-between gap-3">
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
                  ? 'bg-[#ff643b] text-white hover:brightness-110 shadow-xs'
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
