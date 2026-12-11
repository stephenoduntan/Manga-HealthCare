'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  ShieldCheck,
  User,
} from 'lucide-react';
import { EmptyStateCard, WarmSkeleton } from '@manga/design-system';
import { useDoctorProfile, useUpdateDoctorProfile } from '@/hooks/use-portal-queries';
import { authorizedApiFetch, getAuthSession, saveAuthSession } from '@/lib/api-client';

type DoctorProfileSectionKey = 'identity' | 'degrees' | 'schedule' | 'payout' | 'consent';

const DOCTOR_PROFILE_SECTIONS: Array<{
  key: DoctorProfileSectionKey;
  title: string;
  subtitle: string;
}> = [
  { key: 'identity', title: 'Personal & MDCN Identity', subtitle: 'ID, phone, gender & specialty' },
  { key: 'degrees', title: 'Medical Degrees & Fees', subtitle: 'Qualifications, bio & rates' },
  { key: 'schedule', title: 'Availability / Schedule', subtitle: 'Weekly consultation window' },
  { key: 'payout', title: 'Payout Account', subtitle: 'Biweekly NUBAN settlement bank' },
  { key: 'consent', title: 'Consent & Verification', subtitle: 'Vetting & NDPR compliance' },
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

export default function DoctorProfileDetailsPage() {
  const { data, isLoading, error, refetch } = useDoctorProfile(true);
  const updateProfile = useUpdateDoctorProfile();
  const hydratedRef = useRef(false);
  const [activeSection, setActiveSection] = useState<DoctorProfileSectionKey>('identity');

  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [yearsExperience, setYearsExperience] = useState('5');
  const [consultationFee, setConsultationFee] = useState('10000');
  const [followupFee, setFollowupFee] = useState('5000');
  const [bio, setBio] = useState('');
  const [languages, setLanguages] = useState<string[]>(['English']);
  const [activeDays, setActiveDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
  ]);
  const [shiftHours, setShiftHours] = useState('09:00 AM - 05:00 PM (WAT)');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');

  const [ndprConsent, setNdprConsent] = useState(false);
  const [telemedConsent, setTelemedConsent] = useState(false);
  const [consentSaving, setConsentSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  useEffect(() => {
    if (!data || hydratedRef.current) return;
    hydratedRef.current = true;
    const dp = data.doctor_profile;
    setPhone(data.phone || '');
    setGender(data.gender || '');
    setSpecialty(dp?.specialty || 'General Practice');
    setQualifications(dp?.medical_degree_details || '');
    setYearsExperience(dp?.years_experience ? String(dp.years_experience) : '5');
    setConsultationFee(dp?.consultation_fee ? String(dp.consultation_fee) : '10000');
    setFollowupFee(dp?.followup_fee ? String(dp.followup_fee) : '5000');
    setBio(dp?.bio || '');
    setLanguages(Array.isArray(dp?.languages) && dp.languages.length > 0 ? dp.languages : ['English']);

    const sched = dp?.availability_schedule;
    if (Array.isArray(sched?.days) && sched.days.length > 0) setActiveDays(sched.days);
    if (sched?.shift_hours) setShiftHours(sched.shift_hours);
    const payout = data.payout_account || sched?.payout_account;
    if (payout?.bank_name) setBankName(payout.bank_name);
    if (payout?.account_number) setAccountNumber(payout.account_number);
    if (payout?.account_name) setAccountName(payout.account_name);
    setNdprConsent(Boolean(data.ndpr_consent));
    setTelemedConsent(Boolean(data.telemedicine_consent));
  }, [data]);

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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await updateProfile.mutateAsync({
        phone: phone.trim() || undefined,
        gender: gender || undefined,
        specialty: specialty.trim() || undefined,
        medical_degree_details: qualifications.trim() || undefined,
        years_experience: Number(yearsExperience) || undefined,
        consultation_fee: Number(consultationFee) || undefined,
        followup_fee: Number(followupFee) || 0,
        bio: bio.trim(),
        languages,
        availability_days: activeDays,
        shift_hours: shiftHours.trim(),
        payout_account:
          bankName || accountNumber || accountName
            ? {
                bank_name: bankName.trim(),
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
        actionHref="/doctor/dashboard"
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

  return (
    <div className="space-y-6 pb-10">
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Clinician Profile Details • {data?.public_id || 'DOC'}
          </span>
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            {data?.name || 'Clinician Account'}
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Official name, email, and MDCN folio number remain identity-locked; update your contact
            info, bio, availability, and payout account below.
          </p>
        </div>

        <Link
          href="/doctor/onboarding"
          className="px-4 py-2 rounded-full bg-[#f8f3eb] border border-[#efeeeb] text-xs font-semibold text-[#080331] hover:bg-[#e1f4df]/50 transition"
        >
          Open Onboarding / Re-Submit Credentials &rarr;
        </Link>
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
        {/* Mini Side Navigation */}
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
                <User className="w-4 h-4 text-[#0a3922]" />
                <h2 className="font-serif text-xl text-[#080331]">Personal &amp; MDCN Identity</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#747679] mb-1">
                    Full Name (Locked)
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
                    Official Email (Locked)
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
                    Provider ID &amp; MDCN Folio (Locked)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={`${data?.public_id || '—'} • ${data?.doctor_profile?.mdcn_license_number || 'Pending'}`}
                    className="w-full border border-[#efeeeb] rounded-xl px-3.5 py-2.5 bg-neutral-100 text-[#747679] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Primary Specialty
                  </label>
                  <input
                    type="text"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+2348000000000"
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
                    <option value="OTHER">Other</option>
                    <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                  </select>
                </div>
              </div>
            </section>
          )}

          {activeSection === 'degrees' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
              <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
                <GraduationCap className="w-4 h-4 text-[#0a3922]" />
                <h2 className="font-serif text-xl text-[#080331]">
                  Medical Degrees, Languages &amp; Fees
                </h2>
              </div>

              <div className="text-xs space-y-4">
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Medical Qualifications
                  </label>
                  <input
                    type="text"
                    value={qualifications}
                    onChange={(e) => setQualifications(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">
                      Standard Fee (₦)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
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
                <Calendar className="w-4 h-4 text-[#0a3922]" />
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

                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Shift Hours (WAT)
                  </label>
                  <input
                    type="text"
                    value={shiftHours}
                    onChange={(e) => setShiftHours(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5"
                  />
                </div>
              </div>
            </section>
          )}

          {activeSection === 'payout' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
              <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
                <Building2 className="w-4 h-4 text-[#0a3922]" />
                <h2 className="font-serif text-xl text-[#080331]">
                  Payout Bank Account (80% Consultation Split)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#080331] mb-1">Bank Name</label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white"
                  >
                    <option value="">Select Bank...</option>
                    {NIGERIAN_BANKS.map((bank) => (
                      <option key={bank} value={bank}>
                        {bank}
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
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5"
                  />
                </div>
              </div>
            </section>
          )}

          {activeSection === 'consent' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0a3922]" />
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
                  MDCN Status: {verStatus}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#f8f3eb]/70 border border-[#efeeeb] space-y-2 leading-relaxed">
                <strong className="text-[#080331] block">
                  NDPR &amp; MDCN Telemedicine Compliance Statement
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
                  className="px-6 py-2.5 rounded-full bg-[#0a3922] text-white font-semibold hover:bg-[#0f3e17]"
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
              className="bg-[#0a3922] text-white px-7 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition shadow-xs disabled:opacity-60"
            >
              {updateProfile.isPending ? 'Saving Changes...' : 'Save Profile Details'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
