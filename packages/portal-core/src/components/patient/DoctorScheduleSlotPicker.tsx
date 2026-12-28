'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Search,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { EmptyStateCard, WarmSkeleton } from '@manga/design-system';

const WEEKDAYS_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const DOCTORS_PER_PAGE = 5;

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface DoctorScheduleSlotPickerProps {
  doctors?: any[];
  doctorsLoading?: boolean;
  selectedDoctorId?: string;
  onSelectDoctor?: (doctorId: string) => void;
  selectedSlotId?: string;
  onSelectSlot: (slotId: string | undefined) => void;
  slots?: any[];
  slotsLoading?: boolean;
  allowDoctorSelection?: boolean;
  lockedDoctorLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

export function DoctorScheduleSlotPicker({
  doctors = [],
  doctorsLoading = false,
  selectedDoctorId,
  onSelectDoctor,
  selectedSlotId,
  onSelectSlot,
  slots = [],
  slotsLoading = false,
  allowDoctorSelection = true,
  lockedDoctorLabel,
  emptyTitle = 'No verified clinicians available for calendar booking yet',
  emptyDescription = 'Check back shortly or choose another clinical specialty.',
  emptyActionLabel,
  onEmptyAction,
}: DoctorScheduleSlotPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState('ALL');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateStr(new Date()));

  const normalizeLanguage = (lang?: string | null) => {
    const raw = (lang || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    if (raw.includes('pidgin')) return 'pidgin';
    return raw;
  };

  const availableLanguages = useMemo(() => {
    const canonical = ['English', 'Yoruba', 'Hausa', 'Igbo', 'Pidgin'];
    const map = new Map<string, string>();
    for (const c of canonical) map.set(normalizeLanguage(c), c);
    for (const doc of doctors) {
      if (Array.isArray(doc?.languages)) {
        for (const l of doc.languages) {
          if (typeof l === 'string' && l.trim()) {
            const key = normalizeLanguage(l);
            if (!map.has(key)) map.set(key, l.trim());
          }
        }
      }
    }
    return Array.from(map.values());
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doctors.filter((doc: any) => {
      if (onlineOnly && !(doc?.is_online || doc?.doctor_profile?.is_online)) {
        return false;
      }
      if (languageFilter !== 'ALL') {
        const langs = Array.isArray(doc?.languages) ? doc.languages : [];
        const targetKey = normalizeLanguage(languageFilter);
        if (!langs.some((l: string) => normalizeLanguage(l) === targetKey)) {
          return false;
        }
      }
      if (!q) return true;
      const haystack = [
        doc?.user?.name,
        doc?.name,
        doc?.user?.public_id,
        doc?.specialty,
        doc?.medical_degree_details,
        doc?.bio,
        doc?.mdcn_license_number,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [doctors, languageFilter, onlineOnly, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredDoctors.length / DOCTORS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedDoctors = useMemo(() => {
    const startIdx = (safePage - 1) * DOCTORS_PER_PAGE;
    return filteredDoctors.slice(startIdx, startIdx + DOCTORS_PER_PAGE);
  }, [filteredDoctors, safePage]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, languageFilter, onlineOnly]);

  const selectedDoctor = useMemo(() => {
    if (!selectedDoctorId) return null;
    return (
      doctors.find((d: any) => (d.user_id || d.user?.id || d.id) === selectedDoctorId) || null
    );
  }, [doctors, selectedDoctorId]);

  const openSlotsByDate = useMemo(() => {
    const map = new Map<string, any[]>();
    const nowMs = Date.now();
    for (const slot of slots) {
      if (!slot || slot.is_booked) continue;
      const startMs = new Date(slot.start_time).getTime();
      if (!Number.isFinite(startMs) || startMs <= nowMs) continue;
      const key = toLocalDateStr(new Date(startMs));
      const existing = map.get(key) || [];
      existing.push(slot);
      map.set(key, existing);
    }
    return map;
  }, [slots]);

  // Auto-select earliest open date when switching clinician or loading slots
  useEffect(() => {
    if (slotsLoading) return;
    const currentOpen = openSlotsByDate.get(selectedDate) || [];
    if (currentOpen.length > 0) return;
    const firstAvailableDate = Array.from(openSlotsByDate.keys()).sort()[0];
    if (firstAvailableDate) {
      setSelectedDate(firstAvailableDate);
      const [y, m] = firstAvailableDate.split('-').map(Number);
      if (y && m) {
        setViewMonth(new Date(y, m - 1, 1));
      }
    }
  }, [openSlotsByDate, selectedDate, slotsLoading, selectedDoctorId]);

  const blockedPeriods: any[] = useMemo(() => {
    const sched =
      selectedDoctor?.availability_schedule ||
      selectedDoctor?.doctor_profile?.availability_schedule ||
      {};
    return Array.isArray(sched?.blocked_periods) ? sched.blocked_periods : [];
  }, [selectedDoctor]);

  const weeklyActiveDays: string[] = useMemo(() => {
    const sched =
      selectedDoctor?.availability_schedule ||
      selectedDoctor?.doctor_profile?.availability_schedule ||
      {};
    return Array.isArray(sched?.days) && sched.days.length > 0
      ? sched.days
      : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  }, [selectedDoctor]);

  const calendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const startOffset = firstDayOfMonth.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{
      date: Date;
      dateStr: string;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = 0; i < 42; i++) {
      const dayNum = i - startOffset + 1;
      const cellDate = new Date(year, month, dayNum);
      cells.push({
        date: cellDate,
        dateStr: toLocalDateStr(cellDate),
        inCurrentMonth: dayNum >= 1 && dayNum <= daysInMonth,
      });
    }
    return cells;
  }, [viewMonth]);

  const todayStr = toLocalDateStr(new Date());
  const selectedDayOpenSlots = openSlotsByDate.get(selectedDate) || [];

  if (allowDoctorSelection && doctorsLoading) {
    return <WarmSkeleton variant="cards" count={3} />;
  }

  if (allowDoctorSelection && doctors.length === 0) {
    return (
      <EmptyStateCard
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {allowDoctorSelection && (
        <div className="lg:col-span-5 space-y-4">
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#747679] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search clinician name, DOC ID, or background..."
                className="w-full text-xs border border-neutral-200 rounded-xl pl-9 pr-3 py-2.5 bg-[#f8f3eb]/25 focus:outline-none focus:border-[#0a3922]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex-1 min-w-[130px] relative">
                <Filter className="w-3 h-3 text-[#747679] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={languageFilter}
                  onChange={(e) => setLanguageFilter(e.target.value)}
                  aria-label="Filter clinicians by language"
                  className="w-full text-xs border border-neutral-200 rounded-xl pl-8 pr-3 py-2 bg-white text-[#080331]"
                >
                  <option value="ALL">All Languages</option>
                  {availableLanguages.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setOnlineOnly((v) => !v)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                  onlineOnly
                    ? 'bg-[#e1f4df] text-[#0f3e17] border-[#72c37d]'
                    : 'bg-white text-[#5a5c63] border-neutral-200 hover:bg-[#f8f3eb]/40'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    onlineOnly ? 'bg-[#31ce01]' : 'bg-neutral-300'
                  }`}
                />
                <span>Online Now</span>
              </button>
            </div>
          </div>

          {filteredDoctors.length === 0 ? (
            <div className="p-5 rounded-xl border border-dashed border-neutral-300 bg-[#f8f3eb]/35 text-center space-y-2">
              <p className="text-xs font-semibold text-[#080331]">
                No clinicians matched your filters
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setLanguageFilter('ALL');
                  setOnlineOnly(false);
                }}
                className="text-xs font-semibold text-[#4865ff] hover:underline"
              >
                Reset Search &amp; Filters
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {paginatedDoctors.map((doc: any) => {
                const docUserId = doc.user_id || doc.user?.id || doc.id;
                const active = selectedDoctorId === docUserId;
                const isOnline = Boolean(doc?.is_online || doc?.doctor_profile?.is_online);
                const docLangs = Array.isArray(doc?.languages) ? doc.languages : ['English'];

                return (
                  <button
                    key={docUserId}
                    type="button"
                    onClick={() => {
                      onSelectDoctor?.(docUserId);
                      onSelectSlot(undefined);
                    }}
                    className={`w-full p-4 rounded-xl border text-left transition space-y-1.5 ${
                      active
                        ? 'border-[#0a3922] bg-[#e1f4df]/45 ring-1 ring-[#0a3922]/25'
                        : 'border-neutral-200 bg-white hover:bg-[#f8f3eb]/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <strong className="text-sm text-[#080331] block truncate">
                          {doc.user?.name || doc.name || 'Verified Clinician'}
                        </strong>
                        <span className="text-[11px] text-[#747679] block truncate">
                          {doc.specialty} {doc.user?.public_id ? `• ${doc.user.public_id}` : ''}
                        </span>
                      </div>
                      {isOnline && (
                        <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold bg-[#e1f4df] text-[#0f3e17] px-2 py-0.5 rounded-full border border-[#b1dbb8]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#31ce01]" />
                          Online
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#5a5c63]">
                      {typeof doc.years_experience === 'number' && (
                        <span className="bg-[#f8f3eb] px-2 py-0.5 rounded-full">
                          {doc.years_experience} yrs exp
                        </span>
                      )}
                      {docLangs.slice(0, 3).map((l: string) => (
                        <span
                          key={l}
                          className="bg-white border border-neutral-200 px-2 py-0.5 rounded-full"
                        >
                          {l}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}

              {/* Pagination Controls */}
              <div className="flex items-center justify-between pt-2 border-t border-neutral-100 text-[11px] text-[#747679]">
                <span>
                  Showing {(safePage - 1) * DOCTORS_PER_PAGE + 1}–
                  {Math.min(safePage * DOCTORS_PER_PAGE, filteredDoctors.length)} of{' '}
                  {filteredDoctors.length}
                </span>
                {totalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="p-1.5 rounded-lg border border-neutral-200 disabled:opacity-40 hover:bg-[#f8f3eb]"
                      aria-label="Previous doctors page"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono px-1.5 text-[#080331] font-semibold">
                      {safePage}/{totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="p-1.5 rounded-lg border border-neutral-200 disabled:opacity-40 hover:bg-[#f8f3eb]"
                      aria-label="Next doctors page"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Calendar + Wrapped Time Slots */}
      <div className={`${allowDoctorSelection ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-5`}>
        {(selectedDoctor || lockedDoctorLabel) && (
          <div className="p-3.5 rounded-xl bg-[#f8f3eb]/70 border border-[#efeeeb] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#0a3922] text-white flex items-center justify-center shrink-0">
                <Stethoscope className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <strong className="text-xs sm:text-sm text-[#080331] block truncate">
                  {selectedDoctor?.user?.name ||
                    selectedDoctor?.name ||
                    lockedDoctorLabel ||
                    'Selected Clinician'}
                </strong>
                <span className="text-[11px] text-[#747679] block truncate">
                  {selectedDoctor?.specialty || 'Scheduled Consultation'}{' '}
                  {selectedDoctor?.user?.public_id ? `• ${selectedDoctor.user.public_id}` : ''}
                </span>
              </div>
            </div>
            {selectedDoctor?.is_online && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0f3e17] bg-[#e1f4df] px-2.5 py-1 rounded-full">
                <UserCheck className="w-3 h-3" />
                Verified Active
              </span>
            )}
          </div>
        )}

        {!selectedDoctorId ? (
          <div className="p-8 rounded-xl border border-dashed border-neutral-300 text-center text-xs text-[#747679]">
            Select a clinician from the list to view their calendar availability.
          </div>
        ) : (
          <>
            {/* Monthly Calendar Grid */}
            <div className="rounded-xl border border-[#efeeeb] p-4 bg-white space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#080331]">
                  <Calendar className="w-4 h-4 text-[#0a3922]" />
                  <span>Select Available Date</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
                    }
                    className="p-1.5 rounded-lg border border-neutral-200 hover:bg-[#f8f3eb]"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-semibold text-[#080331] min-w-[116px] text-center">
                    {viewMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
                    }
                    className="p-1.5 rounded-lg border border-neutral-200 hover:bg-[#f8f3eb]"
                    aria-label="Next month"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[10px] font-medium text-[#5a5c63]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-[#eef9ec] border border-[#72c37d]" />
                  Available
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-[#0a3922]" />
                  Selected Date
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-[#fff0ec] border border-[#f4a593]" />
                  Blocked
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-[#f4f4f5] border border-[#d4d4d8]" />
                  Unavailable
                </span>
              </div>

              {slotsLoading ? (
                <WarmSkeleton variant="table" count={2} />
              ) : (
                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAYS_SHORT.map((d) => (
                    <div
                      key={d}
                      className="text-center text-[10px] font-semibold uppercase tracking-wider text-[#747679] py-1"
                    >
                      {d}
                    </div>
                  ))}

                  {calendarCells.map(({ date, dateStr, inCurrentMonth }) => {
                    const isPast = dateStr < todayStr;
                    const dayName = WEEKDAYS_FULL[date.getDay()] ?? 'Monday';
                    const isWeeklyActive = weeklyActiveDays.includes(dayName);
                    const dayBlocks = blockedPeriods.filter((bp) => {
                      if (!bp?.start_date) return false;
                      const endDate = bp.end_date || bp.start_date;
                      return dateStr >= bp.start_date && dateStr <= endDate;
                    });
                    const isFullBlocked = dayBlocks.some(
                      (bp) => bp.type !== 'DURATION' && !bp.start_time && !bp.end_time,
                    );
                    const dayOpen = openSlotsByDate.get(dateStr) || [];
                    const hasOpen = !isPast && !isFullBlocked && dayOpen.length > 0;
                    const isSelected = selectedDate === dateStr;
                    const isDisabled = !hasOpen;

                    let cellClass =
                      'bg-[#f5f5f4] border-[#e5e7eb] text-[#9ca3af] cursor-not-allowed';
                    let caption = isPast ? '' : isWeeklyActive ? 'None' : 'Off';

                    if (isFullBlocked && !isPast) {
                      cellClass =
                        'bg-[#fff0ec] border-[#f4a593] text-[#a3290e] cursor-not-allowed';
                      caption = 'Blocked';
                    } else if (hasOpen && isSelected) {
                      cellClass =
                        'bg-[#0a3922] border-[#0a3922] text-white cursor-pointer shadow-xs';
                      caption = `${dayOpen.length} slot${dayOpen.length > 1 ? 's' : ''}`;
                    } else if (hasOpen) {
                      cellClass =
                        'bg-[#eef9ec] border-[#b1dbb8] text-[#0f3e17] hover:bg-[#e1f4df] cursor-pointer';
                      caption = `${dayOpen.length} slot${dayOpen.length > 1 ? 's' : ''}`;
                    }

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => {
                          setSelectedDate(dateStr);
                          onSelectSlot(undefined);
                        }}
                        className={`min-h-[52px] rounded-lg p-1.5 border text-left flex flex-col justify-between transition ${cellClass} ${
                          !inCurrentMonth ? 'opacity-40' : ''
                        }`}
                      >
                        <span className="text-[11px] font-bold leading-none">
                          {date.getDate()}
                        </span>
                        <span className="text-[9px] font-semibold truncate w-full leading-tight">
                          {caption}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Available Time Slots below calendar (Side-by-Side Wrapped) */}
            <div className="rounded-xl border border-[#efeeeb] bg-[#f8f3eb]/45 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#080331]">
                  <Clock className="w-3.5 h-3.5 text-[#0a3922]" />
                  <span>
                    Available Times for{' '}
                    {new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <span className="text-[11px] text-[#747679]">
                  {selectedDayOpenSlots.length} slot{selectedDayOpenSlots.length === 1 ? '' : 's'}
                </span>
              </div>

              {slotsLoading ? (
                <WarmSkeleton variant="lines" count={1} />
              ) : selectedDayOpenSlots.length === 0 ? (
                <p className="text-xs text-[#747679]">
                  {openSlotsByDate.size === 0
                    ? 'No open appointment times are available for this clinician yet. Please select another clinician or check back later.'
                    : 'No open slots on this date. Choose a highlighted green date on the calendar above.'}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {selectedDayOpenSlots.map((slot: any) => {
                    const startLabel = new Date(slot.start_time).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    const endLabel = slot.end_time
                      ? new Date(slot.end_time).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : null;
                    const active = selectedSlotId === slot.id;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => onSelectSlot(slot.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#0a3922] text-white border-[#0a3922] shadow-xs'
                            : 'bg-white text-[#080331] border-neutral-200 hover:border-[#0a3922]/50 hover:bg-[#e1f4df]/40'
                        }`}
                      >
                        <span>{endLabel ? `${startLabel} – ${endLabel}` : startLabel}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
