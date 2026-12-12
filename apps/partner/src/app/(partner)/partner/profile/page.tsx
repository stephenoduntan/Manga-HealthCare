'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { NIGERIA_LOCATIONS, WarmSkeleton, EmptyStateCard } from '@manga/design-system';
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck,
  Save,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  authorizedApiFetch,
  formatEditablePhone,
  getAuthSession,
  saveAuthSession,
} from '@manga/portal-core/lib/api-client';
import {
  usePartnerProfile,
  useServiceLocations,
  useUpdatePartnerProfile,
} from '@manga/portal-core/hooks/use-portal-queries';

type PartnerProfileSectionKey = 'identity' | 'schedule' | 'license' | 'consent';

const PARTNER_PROFILE_SECTIONS: Array<{
  key: PartnerProfileSectionKey;
  title: string;
  subtitle: string;
}> = [
  { key: 'identity', title: 'Facility & Identity', subtitle: 'Name, contact, phone & state' },
  { key: 'schedule', title: 'Operating Schedule', subtitle: 'Days & opening hours' },
  { key: 'license', title: 'Accreditation & License', subtitle: 'PCN/MLSCN reference & status' },
  { key: 'consent', title: 'NDPR & Consent', subtitle: 'Compliance & data protection' },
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

export default function PartnerProfilePage() {
  const { data, isLoading, error } = usePartnerProfile(true);
  const { data: locationsData } = useServiceLocations(true);
  const updateProfile = useUpdatePartnerProfile();
  const hydratedRef = useRef(false);

  const [activeSection, setActiveSection] = useState<PartnerProfileSectionKey>('identity');

  // Identity & Location
  const [facilityName, setFacilityName] = useState('');
  const [facilityType, setFacilityType] = useState('PHARMACY');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [stateName, setStateName] = useState('Lagos');
  const [city, setCity] = useState('Lagos');

  // License
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseFileName, setLicenseFileName] = useState<string | null>(null);
  const [licenseDocumentUrl, setLicenseDocumentUrl] = useState<string | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  // Schedule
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

  // Consent
  const [ndprConsent, setNdprConsent] = useState(false);
  const [partnerConsent, setPartnerConsent] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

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
    if (!data || hydratedRef.current) return;
    hydratedRef.current = true;
    const pp = data.partner_profile;
    setFacilityName(pp?.facility_name || data.name || '');
    setFacilityType(pp?.facility_type || 'PHARMACY');
    setContactPerson(pp?.contact_person || '');
    setPhone(formatEditablePhone(data.phone));
    setAddress(pp?.address || '');
    setStateName(pp?.state || 'Lagos');
    setCity(pp?.city || 'Lagos');
    setLicenseNumber(pp?.license_number || '');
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

    setNdprConsent(Boolean(data.ndpr_consent));
    setPartnerConsent(Boolean(data.telemedicine_consent));
  }, [data]);

  const toggleDay = (day: string) => {
    setOperatingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleDocumentSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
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
      setFeedback({ type: 'error', message: res.errorMessage || 'Failed to upload certificate.' });
      return;
    }

    setLicenseFileName(res.data?.file_name || file.name);
    setLicenseDocumentUrl(res.data?.document_url || `/uploads/${file.name}`);
    setFeedback({ type: 'success', message: 'Certificate uploaded. Click Save Changes to persist.' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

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

    try {
      await updateProfile.mutateAsync({
        facility_name: facilityName.trim() || undefined,
        facility_type: facilityType,
        contact_person: contactPerson.trim() || undefined,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        state: stateName.trim() || undefined,
        city: city.trim() || undefined,
        license_number: licenseNumber.trim() || undefined,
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
        ndpr_consent: ndprConsent,
        telemedicine_consent: partnerConsent,
      });

      const session = getAuthSession();
      if (session?.user) {
        saveAuthSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
          user: {
            ...session.user,
            name: facilityName.trim() || session.user.name,
            ...(phone.trim() ? { phone: phone.trim() } : {}),
            ndpr_consent: ndprConsent,
            telemedicine_consent: partnerConsent,
            partner_profile: {
              ...(session.user.partner_profile || {}),
              facility_name: facilityName.trim() || session.user.partner_profile?.facility_name,
              facility_type: facilityType,
              license_number: licenseNumber.trim() || session.user.partner_profile?.license_number,
            },
          },
        });
      }

      setFeedback({ type: 'success', message: 'Partner facility profile details saved.' });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to save facility profile details.',
      });
    }
  };

  if (isLoading) {
    return <WarmSkeleton variant="cards" count={3} />;
  }

  if (error) {
    return (
      <EmptyStateCard
        title="Unable to load Partner Profile Details"
        description={(error as Error).message}
        actionLabel="Return to Lookup"
        actionHref="/partner/lookup"
      />
    );
  }

  const verStatus = data?.verification_status || 'PENDING';
  const sectionIdx = PARTNER_PROFILE_SECTIONS.findIndex((s) => s.key === activeSection);

  return (
    <div className="space-y-6 pb-10">
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] flex flex-wrap items-center justify-between gap-4">
        <div>
          {/* <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Partner Profile • {data?.public_id || 'PRT-PENDING'}
          </span> */}
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Facility Profile Details ({data?.public_id || 'PRT-PENDING'})
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Manage facility identity, location state, operating schedule, regulatory credentials, and NDPR consent.
          </p>
        </div>

        <Link
          href="/partner/lookup"
          className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-semibold text-[#080331] hover:bg-[#f8f3eb] transition"
        >
          &larr; Go Back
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
        {/* Mini Side Nav */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl p-3 border border-[#efeeeb] space-y-1 lg:sticky lg:top-20">
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {PARTNER_PROFILE_SECTIONS.map((sec) => {
              const active = activeSection === sec.key;
              const Icon =
                sec.key === 'identity'
                  ? Building2
                  : sec.key === 'schedule'
                  ? Clock
                  : sec.key === 'license'
                  ? FileCheck
                  : ShieldCheck;

              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => setActiveSection(sec.key)}
                  className={`shrink-0 lg:w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2.5 transition border ${
                    active
                      ? 'bg-[#0a3922] text-white border-[#0a3922]'
                      : 'text-[#080331] border-transparent hover:bg-[#f8f3eb]'
                  }`}
                >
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
                </button>
              );
            })}
          </nav>
        </aside>

        <form onSubmit={handleSave} className="lg:col-span-8 xl:col-span-9 space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-6">
            {activeSection === 'identity' && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-serif text-2xl text-[#080331]">Facility &amp; Personal Identity</h2>
                  <p className="text-xs text-[#747679] mt-0.5">
                    Update facility contact details and operating state/city.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">Partner Public ID</label>
                    <input
                      type="text"
                      value={data?.public_id || 'PRT-PENDING'}
                      readOnly
                      className="w-full font-mono border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-neutral-100 text-[#5a5c63]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">Registered Email</label>
                    <input
                      type="email"
                      value={data?.email || ''}
                      readOnly
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-neutral-100 text-[#5a5c63]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">Facility Name</label>
                    <input
                      type="text"
                      value={facilityName}
                      onChange={(e) => setFacilityName(e.target.value)}
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">
                      Facility Type {verStatus === 'VERIFIED' ? '(Verified Lock)' : ''}
                    </label>
                    <select
                      value={facilityType}
                      disabled={verStatus === 'VERIFIED'}
                      onChange={(e) => setFacilityType(e.target.value)}
                      className={`w-full border rounded-xl px-3.5 py-2.5 ${
                        verStatus === 'VERIFIED'
                          ? 'border-[#efeeeb] bg-neutral-100 text-[#747679] cursor-not-allowed'
                          : 'border-neutral-200 bg-white'
                      }`}
                    >
                      <option value="PHARMACY">Retail / Community Pharmacy</option>
                      <option value="LABORATORY">Diagnostic Laboratory</option>
                      <option value="DIAGNOSTIC_CENTER">Radiology / Diagnostic Center</option>
                      <option value="HOSPITAL">Referral Hospital / Clinic</option>
                    </select>
                    {/* <span className="text-[10px] text-[#747679] block mt-1">
                      {verStatus === 'VERIFIED'
                        ? 'Locked once verified. Contact Admin Ops if your facility classification changes.'
                        : 'Editable only while verification status is Pending or Rejected.'}
                    </span> */}
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">Contact Person</label>
                    <input
                      type="text"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="Lead Pharmacist / Lab Director"
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                    />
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
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[#080331] mb-1">Street Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Facility street address"
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">State</label>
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
                    <label className="block font-semibold text-[#080331] mb-1">City</label>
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
                        className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                      />
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'schedule' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl text-[#080331]">Operating Schedule</h2>
                    <p className="text-xs text-[#747679] mt-0.5">
                      Configure opening days and service hours for your facility.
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

            {activeSection === 'license' && (
              <div className="space-y-5 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#080331]">Accreditation &amp; License</h2>
                    <p className="text-xs text-[#747679] mt-0.5">
                      Verification status: <strong className="text-[#080331]">{verStatus}</strong>
                    </p>
                  </div>
                  {/* <Link
                    href="/partner/onboarding"
                    className="px-4 py-2 rounded-full border border-[#0a3922]/30 text-xs font-semibold text-[#0a3922] hover:bg-[#e1f4df]/50"
                  >
                    Open Full Onboarding Wizard
                  </Link> */}
                </div>

                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    PCN / MLSCN / HEFAMAA License Number
                  </label>
                  <input
                    type="text"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="Enter facility registration license number"
                    className="w-full font-mono border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    Facility Certification Document
                  </label>
                  <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-neutral-300 rounded-2xl bg-[#f8f3eb]/40 hover:bg-[#f8f3eb] cursor-pointer transition text-center space-y-1.5">
                    <Upload className="w-5 h-5 text-[#0a3922]" />
                    <span className="font-semibold text-[#080331]">
                      {isUploadingDoc
                        ? 'Uploading certificate...'
                        : licenseFileName || 'Upload / Replace Regulatory Certificate (PDF, PNG, JPG)'}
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
            )}

            {activeSection === 'consent' && (
              <div className="space-y-5 text-xs">
                <div>
                  <h2 className="font-serif text-2xl text-[#080331]">NDPR &amp; Partner Consent</h2>
                  <p className="text-xs text-[#747679] mt-0.5">
                    Manage your data protection and patient record confidentiality consent.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#f8f3eb] border border-[#efeeeb] text-[#080331] leading-relaxed space-y-2">
                  <p className="font-bold">NDPR Consent Statement</p>
                  <p>
                    By providing our facility information and using Manga Healthcare, we voluntarily consent to the lawful, fair, and transparent processing of our registration details under the Nigeria Data Protection Regulation (NDPR), and commit to safeguarding all patient prescription and diagnostic records accessed via Patient ID Lookup.
                  </p>
                </div>

                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-neutral-200 cursor-pointer hover:bg-[#f8f3eb]/40">
                  <input
                    type="checkbox"
                    checked={ndprConsent}
                    onChange={(e) => setNdprConsent(e.target.checked)}
                    className="mt-0.5 accent-[#0a3922]"
                  />
                  <span>
                    <strong>I Agree (NDPR Consent):</strong> I accept NDPR processing for my facility account.
                  </span>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-neutral-200 cursor-pointer hover:bg-[#f8f3eb]/40">
                  <input
                    type="checkbox"
                    checked={partnerConsent}
                    onChange={(e) => setPartnerConsent(e.target.checked)}
                    className="mt-0.5 accent-[#0a3922]"
                  />
                  <span>
                    <strong>Patient Confidentiality Agreement:</strong> All lookups and prescription dispenses are logged and used strictly for clinical fulfillment.
                  </span>
                </label>
              </div>
            )}

            {/* Save & Section Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neutral-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={sectionIdx <= 0}
                  onClick={() => {
                    const prev = PARTNER_PROFILE_SECTIONS[sectionIdx - 1];
                    if (prev) setActiveSection(prev.key);
                  }}
                  className="px-3.5 py-2 rounded-full border border-neutral-200 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={sectionIdx >= PARTNER_PROFILE_SECTIONS.length - 1}
                  onClick={() => {
                    const next = PARTNER_PROFILE_SECTIONS[sectionIdx + 1];
                    if (next) setActiveSection(next.key);
                  }}
                  className="px-3.5 py-2 rounded-full border border-neutral-200 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="submit"
                disabled={updateProfile.isPending}
                className="px-6 py-2.5 rounded-full bg-[#ff643b] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 hover:brightness-110 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{updateProfile.isPending ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
