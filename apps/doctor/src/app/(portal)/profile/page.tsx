'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Loader2,
  ShieldCheck,
  User,
} from 'lucide-react';
import { EmptyStateCard, WarmSkeleton } from '@manga/design-system';
import {
  resolveDoctorBankAccount,
  useDoctorProfile,
  useNigerianBanks,
  usePlatformPricing,
  useUpdateDoctorProfile,
} from '@manga/portal-core/hooks/use-portal-queries';
import {
  authorizedApiFetch,
  formatEditablePhone,
  getAuthSession,
  saveAuthSession,
} from '@manga/portal-core/lib/api-client';
import {
  CLINICIAN_SPECIALTY_GROUPS,
  CLINICIAN_SPECIALTY_OPTIONS,
  ClinicianSpecialtyOption,
  getSpecialtyMeta,
} from '@manga/portal-core/lib/clinician-specialties';

type DoctorProfileSectionKey = 'identity' | 'degrees' | 'schedule' | 'payout' | 'consent';

const DOCTOR_PROFILE_SECTIONS: Array<{
  key: DoctorProfileSectionKey;
  title: string;
  subtitle: string;
}> = [
  { key: 'identity', title: 'Personal & License Identity', subtitle: 'ID, profession, phone & gender' },
  { key: 'degrees', title: 'Degrees & Platform Fees', subtitle: 'Qualifications, bio & rates' },
  { key: 'schedule', title: 'Availability / Schedule', subtitle: 'Weekly start & end times' },
  { key: 'payout', title: 'Payout Account', subtitle: 'Bank lookup & NUBAN verification' },
  { key: 'consent', title: 'Consent & Verification', subtitle: 'Vetting & NDPR compliance' },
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

export default function DoctorProfileDetailsPage() {
  const { data, isLoading, error, refetch } = useDoctorProfile(true);
  const { data: pricingConfig } = usePlatformPricing(true);
  const { data: banksList = [] } = useNigerianBanks(true);
  const updateProfile = useUpdateDoctorProfile();
  const hydratedRef = useRef(false);
  const [activeSection, setActiveSection] = useState<DoctorProfileSectionKey>('identity');

  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [specialty, setSpecialty] =
    useState<ClinicianSpecialtyOption['value']>('General Practitioner');
  const [qualifications, setQualifications] = useState('');
  const [yearsExperience, setYearsExperience] = useState('5');
  const [bio, setBio] = useState('');
  const [languages, setLanguages] = useState<string[]>(['English']);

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

  const [bankCode, setBankCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [resolvingBank, setResolvingBank] = useState(false);
  const [bankResolveNote, setBankResolveNote] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const [ndprConsent, setNdprConsent] = useState(false);
  const [telemedConsent, setTelemedConsent] = useState(false);
  const [consentSaving, setConsentSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const specialtyMeta = useMemo(() => getSpecialtyMeta(specialty), [specialty]);

  useEffect(() => {
    if (!data || hydratedRef.current) return;
    hydratedRef.current = true;
    const dp = data.doctor_profile;
    setPhone(formatEditablePhone(data.phone));
    setGender(data.gender || '');
    setSpecialty(getSpecialtyMeta(dp?.specialty).value);
    setQualifications(dp?.medical_degree_details || '');
    setYearsExperience(dp?.years_experience ? String(dp.years_experience) : '5');
    setBio(dp?.bio || '');
    setLanguages(Array.isArray(dp?.languages) && dp.languages.length > 0 ? dp.languages : ['English']);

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
    const payout = data.payout_account || sched?.payout_account;
    if (payout?.bank_name) setBankName(payout.bank_name);
    if (payout?.bank_code) setBankCode(payout.bank_code);
    if (payout?.account_number) setAccountNumber(payout.account_number);
    if (payout?.account_name) setAccountName(payout.account_name);
    setNdprConsent(Boolean(data.ndpr_consent));
    setTelemedConsent(Boolean(data.telemedicine_consent));
  }, [data]);

  // Automatic Paystack Account Holder Name Lookup
  useEffect(() => {
    const cleanAcc = accountNumber.replace(/\D/g, '');
    if (!bankCode || cleanAcc.length !== 10 || !hydratedRef.current) {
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
              'Could not verify automatically with bank; confirm account holder name manually.',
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
    setLanguages((prev) =>
      prev.includes(lang) ? (prev.length > 1 ? prev.filter((l) => l !== lang) : prev) : [...prev, lang],
    );
  };

  const toggleDay = (day: string) => {
    setActiveDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const selectedDaySchedules = activeDays.reduce<
        Record<string, { start_time: string; end_time: string }>
      >((acc, day) => {
        acc[day] =
          scheduleMode === 'UNIFORM'
            ? { start_time: uniformStart, end_time: uniformEnd }
            : daySchedules[day] || { start_time: uniformStart, end_time: uniformEnd };
        return acc;
      }, {});

      await updateProfile.mutateAsync({
        phone: phone.trim() || undefined,
        gender: gender || undefined,
        specialty,
        regulatory_body: specialtyMeta.regulatoryBody,
        medical_degree_details: qualifications.trim() || undefined,
        years_experience: Number(yearsExperience) || undefined,
        bio: bio.trim(),
        languages,
        availability_days: activeDays,
        shift_hours: formattedShiftSummary,
        availability_schedule_config: {
          mode: scheduleMode,
          uniform_start: uniformStart,
          uniform_end: uniformEnd,
          days: activeDays,
          day_schedules: selectedDaySchedules,
        },
        payout_account:
          bankName || accountNumber || accountName
            ? {
                bank_name: bankName.trim(),
                bank_code: bankCode.trim() || undefined,
                account_number: accountNumber.replace(/\D/g, ''),
                account_name: accountName.trim(),
              }
            : undefined,
      });

      const session = getAuthSession();
      if (session?.user) {
        saveAuthSession({
          ...session,
          user: {
            ...session.user,
            phone: phone.trim() || session.user.phone,
          },
        });
      }
      setFeedback({ type: 'success', message: 'Clinician profile details updated cleanly.' });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to update profile details right now.',
      });
    }
  };

  const handleAcceptConsent = async () => {
    setFeedback(null);
    setConsentSaving(true);
    try {
      const res = await authorizedApiFetch('/api/v1/auth/consent', {
        method: 'POST',
        body: JSON.stringify({
          telemedicine_consent: true,
          ndpr_consent: true,
          terms_accepted: true,
        }),
      });
      if (!res.ok) {
        setFeedback({ type: 'error', message: res.errorMessage || 'Failed to save consent.' });
        return;
      }
      setNdprConsent(true);
      setTelemedConsent(true);
      const session = getAuthSession();
      if (session?.user) {
        saveAuthSession({
          ...session,
          user: { ...session.user, ndpr_consent: true, telemedicine_consent: true },
        });
      }
      void refetch();
      setFeedback({ type: 'success', message: 'Clinician NDPR & Telemedicine consent saved.' });
    } finally {
      setConsentSaving(false);
    }
  };

  if (isLoading) {
    return <WarmSkeleton variant="cards" count={3} />;
  }

  if (error) {
    return (
      <EmptyStateCard
        title="Unable to load Clinician Profile"
        description={(error as Error).message}
        actionLabel="Return to Dashboard"
        actionHref="/dashboard"
      />
    );
  }

  const verStatus = data?.verification_status || 'PENDING';
  const currentIdx = DOCTOR_PROFILE_SECTIONS.findIndex((s) => s.key === activeSection);
  const prevSec = currentIdx > 0 ? DOCTOR_PROFILE_SECTIONS[currentIdx - 1] : null;
  const nextSec =
    currentIdx < DOCTOR_PROFILE_SECTIONS.length - 1
      ? DOCTOR_PROFILE_SECTIONS[currentIdx + 1]
      : null;

  const platformConsultFee = specialtyMeta.isMentalHealth
    ? pricingConfig?.mental_health_consultation_fee ?? 15000
    : pricingConfig?.general_consultation_fee ?? 10000;
  const platformFollowupFee = specialtyMeta.isMentalHealth
    ? pricingConfig?.mental_health_followup_fee ?? 7500
    : pricingConfig?.general_followup_fee ?? 5000;
  const commissionPct = pricingConfig?.platform_commission_percent ?? 20;

  return (
    <div className="space-y-6 pb-10">
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          {/* <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Clinician Profile Details • {data?.public_id || 'DOC'}
          </span> */}
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            {data?.name || 'Clinician Account'} • {data?.public_id || 'DOC'}
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Official name, email, and regulatory folio number remain identity-locked; update your
            contact info, bio, availability schedule, and payout account below.
          </p>
        </div>

        {/* <Link
          href="/onboarding"
          className="px-4 py-2 rounded-full bg-[#f8f3eb] border border-[#efeeeb] text-xs font-semibold text-[#080331] hover:bg-[#e1f4df]/50 transition"
        >
          Open Onboarding / Re-Submit Credentials &rarr;
        </Link> */}
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-medium">{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside
          aria-label="Clinician Profile Sections"
          className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl p-3 border border-[#efeeeb] shadow-xs lg:sticky lg:top-20"
        >
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {DOCTOR_PROFILE_SECTIONS.map((sec) => {
              const isActive = activeSection === sec.key;
              const Icon =
                sec.key === 'identity'
                  ? User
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
                  className={`shrink-0 lg:w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2.5 transition border ${
                    isActive
                      ? 'bg-[#0a3922] text-white border-[#0a3922] shadow-xs'
                      : 'bg-transparent text-[#080331] border-transparent hover:bg-[#f8f3eb]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#e1f4df]' : 'text-[#0a3922]'
                    }`}
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-semibold block truncate">{sec.title}</span>
                    <span
                      className={`text-[10px] hidden lg:block truncate ${
                        isActive ? 'text-[#cfe7d3]' : 'text-[#747679]'
                      }`}
                    >
                      {sec.subtitle}
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        <form onSubmit={handleSaveProfile} className="lg:col-span-8 xl:col-span-9 space-y-6">
          {activeSection === 'identity' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
              <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
                {/* <User className="w-4 h-4 text-[#0a3922]" /> */}
                <h2 className="font-serif text-xl text-[#080331]">
                  Personal &amp; Regulatory Identity
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#747679] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={data?.name || ''}
                    className="w-full border border-[#efeeeb] rounded-xl px-3.5 py-2.5 bg-neutral-100 text-[#747679]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#747679] mb-1">
                    Official Email
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={data?.email || ''}
                    className="w-full border border-[#efeeeb] rounded-xl px-3.5 py-2.5 bg-neutral-100 text-[#747679]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#747679] mb-1">
                    Provider ID &amp; {specialtyMeta.regulatoryBody} License (Locked)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={`${data?.public_id || '—'} • ${
                      data?.doctor_profile?.mdcn_license_number || 'Pending'
                    }`}
                    className="w-full border border-[#efeeeb] rounded-xl px-3.5 py-2.5 bg-neutral-100 text-[#747679] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Primary Clinical Specialty {verStatus === 'VERIFIED' ? '(Verified Lock)' : ''}
                  </label>
                  <select
                    value={specialty}
                    disabled={verStatus === 'VERIFIED'}
                    onChange={(e) =>
                      setSpecialty(e.target.value as ClinicianSpecialtyOption['value'])
                    }
                    className={`w-full border rounded-xl px-3.5 py-2.5 ${
                      verStatus === 'VERIFIED'
                        ? 'border-[#efeeeb] bg-neutral-100 text-[#747679] cursor-not-allowed'
                        : 'border-neutral-200 bg-white'
                    }`}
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
                  {/* <span className="text-[10px] text-[#747679] block mt-1">
                    {verStatus === 'VERIFIED'
                      ? 'Locked once verified. Editable only while verification status is Pending or Rejected.'
                      : 'Editable while verification status is Pending or Rejected.'}
                  </span> */}
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 803 000 0000"
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white"
                  >
                    <option value="">Not specified</option>
                    <option value="FEMALE">Female</option>
                    <option value="MALE">Male</option>
                    <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                  </select>
                </div>
              </div>
            </section>
          )}

          {activeSection === 'degrees' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
              <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
                {/* <GraduationCap className="w-4 h-4 text-[#0a3922]" /> */}
                <h2 className="font-serif text-xl text-[#080331]">
                  Degrees, Languages &amp; Platform Fees
                </h2>
              </div>

              <div className="text-xs space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[#080331] mb-1">
                      Academic &amp; Professional Qualifications
                    </label>
                    <input
                      type="text"
                      value={qualifications}
                      onChange={(e) => setQualifications(e.target.value)}
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">
                      Years Experience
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

                {/* <div className="p-4 rounded-xl bg-[#ebf0f8] border border-[#4865ff]/25 space-y-1">
                  <strong className="text-[#080331] block">
                    Platform-Managed Consultation Fees ({specialtyMeta.value})
                  </strong>
                  <p className="text-[#222326]">
                    Patient Fee:{' '}
                    <strong className="font-mono">
                      ₦{Number(platformConsultFee).toLocaleString()}
                    </strong>{' '}
                    • Follow-Up Fee:{' '}
                    <strong className="font-mono">
                      ₦{Number(platformFollowupFee).toLocaleString()}
                    </strong>{' '}
                    • Platform Charge:{' '}
                    <strong className="font-mono">{commissionPct}%</strong> (Your Payout Share:{' '}
                    <strong className="font-mono text-[#0f3e17]">
                      {Math.max(0, 100 - commissionPct)}%
                    </strong>
                    ).
                  </p>
                </div> */}

                <div>
                  <label className="block font-semibold text-[#080331] mb-2">
                    Spoken Consultation Languages
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => toggleLanguage(lang)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                          languages.includes(lang)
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
                  <label className="block font-semibold text-[#080331] mb-1">Clinical Bio</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl p-3 bg-[#f8f3eb]/20"
                  />
                </div>
              </div>
            </section>
          )}

          {activeSection === 'schedule' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
              <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
                {/* <Calendar className="w-4 h-4 text-[#0a3922]" /> */}
                <h2 className="font-serif text-xl text-[#080331]">Availability / Schedule</h2>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#080331] mb-2">
                    Weekly Active Days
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

                <div className="flex flex-wrap gap-2 bg-[#f8f3eb] p-1.5 rounded-2xl">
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#f8f3eb]/50 border border-[#efeeeb]">
                    <div>
                      <label className="block font-semibold text-[#080331] mb-1">Start Time</label>
                      <input
                        type="time"
                        value={uniformStart}
                        onChange={(e) => setUniformStart(e.target.value)}
                        className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#080331] mb-1">End Time</label>
                      <input
                        type="time"
                        value={uniformEnd}
                        onChange={(e) => setUniformEnd(e.target.value)}
                        className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white font-mono"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {activeDays.map((day) => {
                      const slot = daySchedules[day] || { start_time: '09:00', end_time: '17:00' };
                      return (
                        <div
                          key={day}
                          className="p-3.5 rounded-xl bg-[#f8f3eb]/50 border border-[#efeeeb] grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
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
                              className="w-full border border-neutral-200 rounded-lg px-2.5 py-1.5 bg-white font-mono"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {activeSection === 'payout' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
              <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
                {/* <Building2 className="w-4 h-4 text-[#0a3922]" /> */}
                <h2 className="font-serif text-xl text-[#080331]">
                  Payout Bank Account 
                  {/* ({Math.max(0, 100 - commissionPct)}% Practitioner Split) */}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#080331] mb-1">Bank Name</label>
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
                    <option value="">{bankName || 'Select Nigerian Bank...'}</option>
                    {banksList.map((bank) => (
                      <option key={`${bank.code}-${bank.name}`} value={bank.code}>
                        {bank.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    10-Digit NUBAN Account Number
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Account Holder Name
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 pr-8"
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
            </section>
          )}

          {activeSection === 'consent' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                <div className="flex items-center gap-2">
                  {/* <ShieldCheck className="w-4 h-4 text-[#0a3922]" /> */}
                  <h2 className="font-serif text-xl text-[#080331]">
                    Clinician Consent &amp; Vetting Status
                  </h2>
                </div>
                <span
                  className={`text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full ${
                    verStatus === 'VERIFIED'
                      ? 'bg-[#e1f4df] text-[#0f3e17]'
                      : 'bg-[#ffede8] text-[#ff643b]'
                  }`}
                >
                  Verification: {verStatus}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#f8f3eb]/70 border border-[#efeeeb] space-y-2 leading-relaxed">
                <strong className="text-[#080331] block">
                  NDPR &amp; Regulatory Telemedicine Compliance Statement
                </strong>
                <p>
                  {ndprConsent && telemedConsent
                    ? `Active practitioner consent recorded${
                        data?.consent_accepted_at
                          ? ` on ${new Date(data.consent_accepted_at).toLocaleString()}`
                          : ''
                      }.`
                    : 'Your clinician NDPR & Telemedicine compliance attestation has not been finalized yet.'}
                </p>
              </div>

              {!(ndprConsent && telemedConsent) && (
                <button
                  type="button"
                  disabled={consentSaving}
                  onClick={handleAcceptConsent}
                  className="px-6 py-2.5 rounded-full bg-[#ff643b] text-white font-semibold hover:brightness-110 transition disabled:opacity-60"
                >
                  {consentSaving ? 'Recording Consent...' : 'Accept Clinician Consent Now'}
                </button>
              )}
            </section>
          )}

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#efeeeb] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!prevSec}
                onClick={() => prevSec && setActiveSection(prevSec.key)}
                className="px-3.5 py-2 rounded-full border border-[#efeeeb] bg-[#f8f3eb]/60 text-xs font-semibold text-[#080331] inline-flex items-center gap-1 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={!nextSec}
                onClick={() => nextSec && setActiveSection(nextSec.key)}
                className="px-3.5 py-2 rounded-full border border-[#efeeeb] bg-[#f8f3eb]/60 text-xs font-semibold text-[#080331] inline-flex items-center gap-1 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="submit"
              disabled={updateProfile.isPending}
              className="bg-[#ff643b] text-white px-7 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition shadow-xs disabled:opacity-60"
            >
              {updateProfile.isPending ? 'Saving Changes...' : 'Save Profile Details'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
