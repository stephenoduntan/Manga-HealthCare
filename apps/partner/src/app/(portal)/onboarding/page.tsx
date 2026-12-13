'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { NIGERIA_LOCATIONS } from '@manga/design-system';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  authorizedApiFetch,
  formatEditablePhone,
  getAuthSession,
  saveAuthSession,
} from '@manga/portal-core/lib/api-client';
import { usePartnerProfile, useServiceLocations } from '@manga/portal-core/hooks/use-portal-queries';
import { normalizePortalRoutePath } from '@manga/portal-core/lib/domains';

type PartnerOnboardingSection = 'facility' | 'license' | 'schedule' | 'consent';

const SECTIONS: Array<{
  key: PartnerOnboardingSection;
  title: string;
  subtitle: string;
}> = [
  { key: 'facility', title: 'Facility Information', subtitle: 'Name, address, state & contact' },
  { key: 'license', title: 'License & Certification', subtitle: 'PCN / MLSCN number & docs' },
  { key: 'schedule', title: 'Operating Schedule', subtitle: 'Days & start / end hours' },
  { key: 'consent', title: 'NDPR & Partner Consent', subtitle: 'Confidentiality & compliance' },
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

export default function PartnerOnboardingPage() {
  const router = useRouter();
  const { data: existingProfile } = usePartnerProfile(true);
  const { data: locationsData } = useServiceLocations(true);
  const hydratedRef = useRef(false);

  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [activeSection, setActiveSection] = useState<PartnerOnboardingSection>('facility');

  // 1. Facility Information
  const [facilityName, setFacilityName] = useState('');
  const [facilityType, setFacilityType] = useState('PHARMACY');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [stateName, setStateName] = useState('Lagos');
  const [city, setCity] = useState('Lagos');

  // 2. License / Certification
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseFileName, setLicenseFileName] = useState<string | null>(null);
  const [licenseDocumentUrl, setLicenseDocumentUrl] = useState<string | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  // 3. Operating Schedule (Start/End time inputs)
  const [operatingDays, setOperatingDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ]);
  const [scheduleMode, setScheduleMode] = useState<'UNIFORM' | 'CUSTOM'>('UNIFORM');
  const [uniformStart, setUniformStart] = useState('08:00');
  const [uniformEnd, setUniformEnd] = useState('20:00');
  const [daySchedules, setDaySchedules] = useState<
    Record<string, { start_time: string; end_time: string }>
  >(() =>
    Object.fromEntries(DAYS_OF_WEEK.map((d) => [d, { start_time: '08:00', end_time: '20:00' }])),
  );

  // 4. Consent
  const [ndprConsent, setNdprConsent] = useState(false);
  const [partnerConfidentialityConsent, setPartnerConfidentialityConsent] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const stateOptions = useMemo(() => {
    const merged = new Map<string, string[]>();
    for (const loc of NIGERIA_LOCATIONS) {
      merged.set(loc.state, loc.cities);
    }
    if (Array.isArray(locationsData?.locations)) {
      for (const loc of locationsData.locations) {
        if (loc.state) {
          merged.set(
            loc.state,
            Array.isArray(loc.cities) && loc.cities.length > 0
              ? loc.cities
              : merged.get(loc.state) || [loc.state],
          );
        }
      }
    }
    return Array.from(merged.entries()).map(([state, cities]) => ({ state, cities }));
  }, [locationsData]);

  const citySuggestions = useMemo(() => {
    const found = stateOptions.find((s) => s.state.toLowerCase() === stateName.toLowerCase());
    return found?.cities || [];
  }, [stateName, stateOptions]);

  useEffect(() => {
    const session = getAuthSession();
    if (!session?.access_token) {
      router.replace('/auth');
      return;
    }
    setIsCheckingAuth(false);
    if (session.user?.name && session.user.name !== 'New Healthcare Partner') {
      setFacilityName(session.user.name);
    }
    if (session.user?.phone) {
      setPhone(formatEditablePhone(session.user.phone));
    }
  }, [router]);

  useEffect(() => {
    if (!existingProfile || hydratedRef.current) return;
    hydratedRef.current = true;
    const pp = existingProfile.partner_profile;
    if (pp?.facility_name && pp.facility_name !== 'New Healthcare Partner') {
      setFacilityName(pp.facility_name);
    }
    if (pp?.facility_type) setFacilityType(pp.facility_type);
    if (pp?.contact_person) setContactPerson(pp.contact_person);
    setPhone(formatEditablePhone(existingProfile.phone));
    if (pp?.address) setAddress(pp.address);
    if (pp?.state) setStateName(pp.state);
    if (pp?.city) setCity(pp.city);
    if (pp?.license_number) setLicenseNumber(pp.license_number);
    if (pp?.license_document_url) {
      setLicenseDocumentUrl(pp.license_document_url);
      setLicenseFileName('Uploaded Facility Certificate');
    }

    const sched = pp?.availability_schedule;
    if (Array.isArray(sched?.days) && sched.days.length > 0) {
      setOperatingDays(sched.days);
    }
    if (sched?.schedule_config) {
      if (sched.schedule_config.mode === 'CUSTOM') setScheduleMode('CUSTOM');
      if (sched.schedule_config.uniform_start) setUniformStart(sched.schedule_config.uniform_start);
      if (sched.schedule_config.uniform_end) setUniformEnd(sched.schedule_config.uniform_end);
      if (sched.schedule_config.day_schedules) {
        setDaySchedules((prev) => ({ ...prev, ...sched.schedule_config.day_schedules }));
      }
    }

    if (existingProfile.ndpr_consent) setNdprConsent(true);
    if (existingProfile.telemedicine_consent) setPartnerConfidentialityConsent(true);
  }, [existingProfile]);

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
      setErrorMessage(res.errorMessage || 'Failed to upload facility license document.');
      return;
    }

    setLicenseFileName(res.data?.file_name || file.name);
    setLicenseDocumentUrl(res.data?.document_url || `/uploads/${file.name}`);
  };

  const facilityComplete = Boolean(
    facilityName.trim() && address.trim() && stateName.trim() && city.trim(),
  );
  const licenseComplete = Boolean(licenseNumber.trim());
  const scheduleComplete = operatingDays.length > 0 && Boolean(uniformStart && uniformEnd);
  const consentComplete = Boolean(ndprConsent && partnerConfidentialityConsent);
  const allRequiredComplete =
    facilityComplete && licenseComplete && scheduleComplete && consentComplete;

  const sectionIndex = SECTIONS.findIndex((s) => s.key === activeSection);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!allRequiredComplete) {
      setErrorMessage(
        'Please complete Facility Information, License Number, Operating Schedule, and Partner NDPR Consent before submitting for Admin vetting.',
      );
      return;
    }

    const formattedShiftSummary =
      scheduleMode === 'UNIFORM'
        ? `${uniformStart} - ${uniformEnd}`
        : operatingDays
            .map(
              (d) =>
                `${d.slice(0, 3)} ${daySchedules[d]?.start_time || uniformStart}-${daySchedules[d]?.end_time || uniformEnd}`,
            )
            .join(', ');

    const selectedDaySchedules = operatingDays.reduce<
      Record<string, { start_time: string; end_time: string }>
    >((acc, day) => {
      acc[day] =
        scheduleMode === 'UNIFORM'
          ? { start_time: uniformStart, end_time: uniformEnd }
          : daySchedules[day] || { start_time: uniformStart, end_time: uniformEnd };
      return acc;
    }, {});

    setIsSubmitting(true);
    const res = await authorizedApiFetch<{
      profile?: any;
      next_route?: string;
      message?: string;
    }>('/api/v1/partners/onboarding', {
      method: 'POST',
      body: JSON.stringify({
        facility_name: facilityName.trim(),
        facility_type: facilityType,
        contact_person: contactPerson.trim() || undefined,
        phone: phone.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        state: stateName.trim(),
        license_number: licenseNumber.trim(),
        license_document_url: licenseDocumentUrl || undefined,
        availability_days: operatingDays,
        shift_hours: formattedShiftSummary,
        availability_schedule_config: {
          mode: scheduleMode,
          uniform_start: uniformStart,
          uniform_end: uniformEnd,
          days: operatingDays,
          day_schedules: selectedDaySchedules,
        },
        ndpr_consent: true,
        telemedicine_consent: true,
      }),
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Could not submit partner registration.');
      return;
    }

    const session = getAuthSession();
    if (session?.user) {
      saveAuthSession({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        user: {
          ...session.user,
          name: facilityName.trim(),
          ...(phone.trim() ? { phone: phone.trim() } : {}),
          ndpr_consent: true,
          telemedicine_consent: true,
          verification_status: 'PENDING',
          partner_profile: {
            ...(session.user.partner_profile || {}),
            facility_name: facilityName.trim(),
            facility_type: facilityType,
            license_number: licenseNumber.trim(),
            profile_completed: true,
            verification_status: 'PENDING',
          },
        },
      });
    }

    setSubmittedNotice(
      res.data?.message ||
        'Facility credentials sent to Admin Ops for accreditation vetting.',
    );

    setTimeout(() => {
      router.replace(normalizePortalRoutePath(res.data?.next_route, '/lookup?tour=1'));
    }, 900);
  };

  if (isCheckingAuth) {
    return null;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Dedicated Header Bar with Complete Later */}
      <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-8">
        <div>
          {/* <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Partner Accreditation &amp; Facility Setup
          </span> */}
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Partner Accreditation &amp; Facility Setup
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Complete all four accreditation sections below to submit your facility to Admin Ops for vetting. You can skip and finish later.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push('/lookup')}
          className="px-5 py-2.5 rounded-full border border-neutral-200 text-xs font-semibold text-[#080331] hover:bg-[#f8f3eb] transition self-start sm:self-center shrink-0"
        >
          Complete Later (Skip to Workspace)
        </button>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#c93b18] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {submittedNotice && (
        <div className="p-4 rounded-xl bg-[#e1f4df] border border-[#b1dbb8] text-xs text-[#0f3e17] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{submittedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mini Side Navigation */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white rounded-lg p-3 border border-[#efeeeb] space-y-2 lg:sticky lg:top-8">
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {SECTIONS.map((sec) => {
              const active = activeSection === sec.key;
              const isDone =
                (sec.key === 'facility' && facilityComplete) ||
                (sec.key === 'license' && licenseComplete) ||
                (sec.key === 'schedule' && scheduleComplete) ||
                (sec.key === 'consent' && consentComplete);

              const Icon =
                sec.key === 'facility'
                  ? Building2
                  : sec.key === 'license'
                  ? FileCheck
                  : sec.key === 'schedule'
                  ? Clock
                  : ShieldCheck;

              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => setActiveSection(sec.key)}
                  className={`shrink-0 lg:w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition border ${
                    active
                      ? 'bg-[#0a3922] text-white border-[#0a3922]'
                      : 'text-[#080331] border-transparent hover:bg-[#f8f3eb]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-xs font-semibold block truncate">{sec.title}</span>
                      <span
                        className={`text-[10px] block truncate ${
                          active ? 'text-[#e1f4df]' : 'text-[#747679]'
                        }`}
                      >
                        {sec.subtitle}
                      </span>
                    </div>
                  </div>
                  {isDone && (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#e1f4df]' : 'text-[#0a3922]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Form Sections */}
        <form onSubmit={handleSubmit} className="lg:col-span-8 xl:col-span-9 space-y-6">
          <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] space-y-6">
            {/* Section 1: Facility Info */}
            {activeSection === 'facility' && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-serif text-2xl text-[#080331]">Facility Information</h2>
                  <p className="text-xs text-[#747679] mt-0.5">
                    Provide official registered facility details, location state, and direct contact info.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">
                      Facility Name <span className="text-[#ff3b3b]">*</span>
                    </label>
                    <input
                      type="text"
                      value={facilityName}
                      onChange={(e) => setFacilityName(e.target.value)}
                      placeholder="e.g., HealthPlus Central Pharmacy"
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">
                      Facility Type <span className="text-[#ff3b3b]">*</span>
                    </label>
                    <select
                      value={facilityType}
                      onChange={(e) => setFacilityType(e.target.value)}
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white"
                    >
                      <option value="PHARMACY">Retail / Community Pharmacy</option>
                      <option value="LABORATORY">Diagnostic Laboratory</option>
                      <option value="DIAGNOSTIC_CENTER">Radiology / Diagnostic Center</option>
                      <option value="HOSPITAL">Referral Hospital / Clinic</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">
                      Primary Contact Person
                    </label>
                    <input
                      type="text"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="Lead Pharmacist / Lab Director"
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">
                      Facility Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 803 000 0000"
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[#080331] mb-1">
                      Physical Street Address <span className="text-[#ff3b3b]">*</span>
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="14 Adeola Odeku Street, Victoria Island"
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">State <span className="text-[#ff3b3b]">*</span></label>
                    <select
                      value={stateName}
                      onChange={(e) => {
                        const nextState = e.target.value;
                        setStateName(nextState);
                        const found = stateOptions.find(
                          (s) => s.state.toLowerCase() === nextState.toLowerCase(),
                        );
                        if (found?.cities?.[0]) {
                          setCity(found.cities[0]);
                        }
                      }}
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white"
                    >
                      {stateOptions.map((opt) => (
                        <option key={opt.state} value={opt.state}>
                          {opt.state}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">City / LGA <span className="text-[#ff3b3b]">*</span></label>
                    {citySuggestions.length > 0 ? (
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white"
                      >
                        {!citySuggestions.includes(city) && city && (
                          <option value={city}>{city}</option>
                        )}
                        {citySuggestions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="City"
                        className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                      />
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Section 2: License & Certification */}
            {activeSection === 'license' && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-serif text-2xl text-[#080331]">
                    Regulatory License &amp; Certification
                  </h2>
                  <p className="text-xs text-[#747679] mt-0.5">
                    Enter your PCN, MLSCN, or state Ministry of Health accreditation reference and upload supporting documentation.
                  </p>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">
                      PCN / MLSCN / HEFAMAA License Number <span className="text-[#ff3b3b]">*</span>
                    </label>
                    <input
                      type="text"
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                      placeholder="e.g., PCN-LAG-88412"
                      className="w-full font-mono border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">
                      Facility Practice Certificate / Operating Permit
                    </label>
                    <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-neutral-300 rounded-lg bg-[#f8f3eb]/40 hover:bg-[#f8f3eb] cursor-pointer transition text-center space-y-2">
                      <Upload className="w-6 h-6 text-[#0a3922]" />
                      <span className="text-xs font-semibold text-[#080331]">
                        {isUploadingDoc
                          ? 'Encrypting & uploading certificate...'
                          : licenseFileName
                          ? `Uploaded: ${licenseFileName}`
                          : 'Click to upload PDF, PNG, or JPG license document'}
                      </span>
                      <span className="text-[11px] text-[#747679]">
                        Stored under NDPR-encrypted Cloudflare R2 vault for Admin vetting
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg"
                        onChange={handleDocumentSelect}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Section 3: Operating Hours */}
            {activeSection === 'schedule' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl text-[#080331]">
                      Operating Days &amp; Schedule
                    </h2>
                    <p className="text-xs text-[#747679] mt-0.5">
                      Set standard opening and closing times or configure custom hours for specific days.
                    </p>
                  </div>

                  <div className="inline-flex rounded-full border border-neutral-200 p-1 bg-[#f8f3eb]/40">
                    <button
                      type="button"
                      onClick={() => setScheduleMode('UNIFORM')}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                        scheduleMode === 'UNIFORM' ? 'bg-[#080331] text-white' : 'text-[#5a5c63]'
                      }`}
                    >
                      Same Hours All Days
                    </button>
                    <button
                      type="button"
                      onClick={() => setScheduleMode('CUSTOM')}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                        scheduleMode === 'CUSTOM' ? 'bg-[#080331] text-white' : 'text-[#5a5c63]'
                      }`}
                    >
                      Custom Per Day
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {DAYS_OF_WEEK.map((day) => {
                    const active = operatingDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                          active
                            ? 'bg-[#e1f4df] text-[#0f3e17] border-[#72c37d]'
                            : 'bg-white text-[#747679] border-neutral-200'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>

                {scheduleMode === 'UNIFORM' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-[#080331] mb-1">
                        Opening Time
                      </label>
                      <input
                        type="time"
                        value={uniformStart}
                        onChange={(e) => setUniformStart(e.target.value)}
                        className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#080331] mb-1">
                        Closing Time
                      </label>
                      <input
                        type="time"
                        value={uniformEnd}
                        onChange={(e) => setUniformEnd(e.target.value)}
                        className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {operatingDays.map((day) => (
                      <div
                        key={day}
                        className="p-3 rounded-xl border border-neutral-200 bg-[#f8f3eb]/30 flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-[#080331]">{day}</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="time"
                            value={daySchedules[day]?.start_time || '08:00'}
                            onChange={(e) =>
                              setDaySchedules((prev) => ({
                                ...prev,
                                [day]: {
                                  start_time: e.target.value,
                                  end_time: prev[day]?.end_time || '20:00',
                                },
                              }))
                            }
                            className="border border-neutral-200 rounded-lg px-2 py-1 bg-white"
                          />
                          <span>-</span>
                          <input
                            type="time"
                            value={daySchedules[day]?.end_time || '20:00'}
                            onChange={(e) =>
                              setDaySchedules((prev) => ({
                                ...prev,
                                [day]: {
                                  start_time: prev[day]?.start_time || '08:00',
                                  end_time: e.target.value,
                                },
                              }))
                            }
                            className="border border-neutral-200 rounded-lg px-2 py-1 bg-white"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Section 4: Partner NDPR Consent */}
            {activeSection === 'consent' && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-serif text-2xl text-[#080331]">
                    NDPR &amp; Partner Confidentiality Consent
                  </h2>
                  <p className="text-xs text-[#747679] mt-0.5">
                    Review and accept partner data protection obligations prior to verification.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#f8f3eb] border border-[#efeeeb] text-xs text-[#080331] leading-relaxed space-y-2 max-h-60 overflow-y-auto">
                  <p className="font-bold">NDPR &amp; Partner Data Handling Agreement</p>
                  <p>
                    By accessing Manga Healthcare patient records using a Patient Public ID (PAT-XXXX), our facility agrees to process patient personal health information strictly in accordance with the Nigeria Data Protection Regulation (NDPR) and applicable pharmacy/diagnostic confidentiality laws.
                  </p>
                  <p>
                    We acknowledge that every lookup, prescription dispensing action, and lab order query is immutably logged in Manga Healthcare audit trails, and unauthorized copying, marketing use, or disclosure of patient clinical records is strictly prohibited.
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  <label className="flex items-start gap-3 p-3.5 rounded-xl border border-neutral-200 cursor-pointer hover:bg-[#f8f3eb]/40">
                    <input
                      type="checkbox"
                      checked={ndprConsent}
                      onChange={(e) => setNdprConsent(e.target.checked)}
                      className="mt-0.5 accent-[#0a3922]"
                    />
                    <span>
                      <strong>I Agree (NDPR Consent)</strong> <br/>I consent to the processing of our facility and staff registration details under NDPR.
                    </span>
                  </label>

                  <label className="flex items-start gap-3 p-3.5 rounded-xl border border-neutral-200 cursor-pointer hover:bg-[#f8f3eb]/40">
                    <input
                      type="checkbox"
                      checked={partnerConfidentialityConsent}
                      onChange={(e) => setPartnerConfidentialityConsent(e.target.checked)}
                      className="mt-0.5 accent-[#0a3922]"
                    />
                    <span>
                      <strong>Patient Record Confidentiality</strong> <br/>Our facility commits to restricting patient lookup strictly to verified order fulfillment and preventing duplicate prescription dispensing.
                    </span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Stepper + Strictly Gated Admin Vetting Submit Bar (matches Doctor Onboarding) */}
          <div className="bg-white rounded-lg p-4 sm:p-5 border border-[#efeeeb] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={sectionIndex <= 0}
                onClick={() => {
                  const prev = SECTIONS[sectionIndex - 1];
                  if (prev) setActiveSection(prev.key);
                }}
                className="px-3.5 py-2 rounded-full border border-[#efeeeb] bg-[#f8f3eb]/60 text-xs font-semibold text-[#080331] inline-flex items-center gap-1 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={sectionIndex >= SECTIONS.length - 1}
                onClick={() => {
                  const next = SECTIONS[sectionIndex + 1];
                  if (next) setActiveSection(next.key);
                }}
                className="px-3.5 py-2 rounded-full border border-[#efeeeb] bg-[#f8f3eb]/60 text-xs font-semibold text-[#080331] inline-flex items-center gap-1 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="submit"
              disabled={!allRequiredComplete || isSubmitting}
              className={`px-7 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 transition ${
                allRequiredComplete && !isSubmitting
                  ? 'bg-[#ff643b] text-white hover:brightness-110 shadow-xs'
                  : 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
              }`}
            >
              <span>
                {isSubmitting
                  ? 'Submitting for Admin Vetting...'
                  : allRequiredComplete
                  ? 'Submit for Admin Vetting'
                  : 'Complete All 4 Sections to Submit'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
