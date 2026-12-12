'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Calendar,
  CalendarX2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { EmptyStateCard, WarmSkeleton } from '@manga/design-system';
import { authorizedApiFetch } from '@/lib/api-client';
import {
  useDoctorProfile,
  useDoctorSlots,
  useUpdateDoctorProfile,
  useUserBookings,
} from '@/hooks/use-portal-queries';

const WEEKDAYS_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const WORKDAY_LABELS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface BlockedPeriod {
  id?: string;
  type?: 'DAY' | 'DURATION' | 'PERIOD';
  start_date: string;
  end_date?: string;
  start_time?: string;
  end_time?: string;
  reason?: string;
}

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function DoctorSchedulePage() {
  const qc = useQueryClient();
  const { data: slots = [], isLoading: slotsLoading, refetch } = useDoctorSlots();
  const { data: myBookings = [] } = useUserBookings(true);
  const { data: profileData, isLoading: profileLoading } = useDoctorProfile(true);
  const updateProfile = useUpdateDoctorProfile();

  // Individual slot creation
  const [dateInput, setDateInput] = useState(() => toLocalDateStr(new Date()));
  const [startTimeInput, setStartTimeInput] = useState('09:00');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [isSubmittingSlot, setIsSubmittingSlot] = useState(false);

  // Synced weekly availability state (mirrors onboarding & profile details)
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
    Record<string, { start: string; end: string }>
  >(() =>
    Object.fromEntries(WORKDAY_LABELS.map((d) => [d, { start: '09:00', end: '17:00' }])),
  );

  // Blocked calendar periods
  const [blockedPeriods, setBlockedPeriods] = useState<BlockedPeriod[]>([]);
  const [blockType, setBlockType] = useState<'DAY' | 'DURATION' | 'PERIOD'>('DAY');
  const [blockStartDate, setBlockStartDate] = useState(() => toLocalDateStr(new Date()));
  const [blockEndDate, setBlockEndDate] = useState(() => toLocalDateStr(new Date()));
  const [blockStartTime, setBlockStartTime] = useState('12:00');
  const [blockEndTime, setBlockEndTime] = useState('15:00');
  const [blockReason, setBlockReason] = useState('');

  // Color-coded monthly calendar navigation & selected date
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateStr(new Date()));

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!profileData) return;
    const sched = profileData.doctor_profile?.availability_schedule;
    if (Array.isArray(sched?.days) && sched.days.length > 0) {
      setActiveDays(sched.days);
    }
    if (sched?.schedule_config) {
      setScheduleMode(sched.schedule_config.mode === 'CUSTOM' ? 'CUSTOM' : 'UNIFORM');
      if (sched.schedule_config.uniform_start) {
        setUniformStart(sched.schedule_config.uniform_start);
      }
      if (sched.schedule_config.uniform_end) {
        setUniformEnd(sched.schedule_config.uniform_end);
      }
      if (sched.schedule_config.day_schedules) {
        setDaySchedules((prev) => ({ ...prev, ...sched.schedule_config.day_schedules }));
      }
    } else if (typeof sched?.shift_hours === 'string' && sched.shift_hours.includes('-')) {
      const [s, e] = sched.shift_hours.split('-').map((v: string) => v.trim());
      if (s) setUniformStart(s);
      if (e) setUniformEnd(e);
    }

    const blocks =
      profileData.blocked_periods ||
      sched?.blocked_periods ||
      [];
    setBlockedPeriods(Array.isArray(blocks) ? blocks : []);
  }, [profileData]);

  const toggleDay = (day: string) => {
    setActiveDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleSaveWeeklyAvailability = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    if (activeDays.length === 0) {
      setErrorMessage('Select at least one available day in your weekly schedule.');
      return;
    }

    const shiftHoursSummary =
      scheduleMode === 'UNIFORM'
        ? `${uniformStart} - ${uniformEnd}`
        : activeDays
            .map((d) => `${d.slice(0, 3)} ${daySchedules[d]?.start || '09:00'}-${daySchedules[d]?.end || '17:00'}`)
            .join(', ');

    try {
      await updateProfile.mutateAsync({
        availability_days: activeDays,
        shift_hours: shiftHoursSummary,
        availability_schedule_config: {
          mode: scheduleMode,
          uniform_start: uniformStart,
          uniform_end: uniformEnd,
          day_schedules: daySchedules,
        },
      });
      setSuccessMessage('Weekly availability synced with your Profile & Onboarding schedule.');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to save weekly schedule.');
    }
  };

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!blockStartDate) {
      setErrorMessage('Select a start date to block.');
      return;
    }
    if (blockType === 'PERIOD' && (!blockEndDate || blockEndDate < blockStartDate)) {
      setErrorMessage('End date must be on or after the start date.');
      return;
    }
    if (blockType === 'DURATION' && (!blockStartTime || !blockEndTime || blockEndTime <= blockStartTime)) {
      setErrorMessage('End time must be after start time for a blocked duration.');
      return;
    }

    const newBlock: BlockedPeriod = {
      id: `blk-${Date.now().toString(36)}`,
      type: blockType,
      start_date: blockStartDate,
      ...(blockType === 'PERIOD' ? { end_date: blockEndDate } : { end_date: blockStartDate }),
      ...(blockType === 'DURATION'
        ? { start_time: blockStartTime, end_time: blockEndTime }
        : {}),
      ...(blockReason.trim() ? { reason: blockReason.trim() } : {}),
    };

    const nextBlocks = [...blockedPeriods, newBlock];
    try {
      await updateProfile.mutateAsync({ blocked_periods: nextBlocks });
      setBlockedPeriods(nextBlocks);
      setBlockReason('');
      setSuccessMessage(
        'Calendar block saved. Patients will not see your profile or matching slots during this blocked window.',
      );
      void qc.invalidateQueries({ queryKey: ['doctor', 'slots'] });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to block calendar period.');
    }
  };

  const handleRemoveBlock = async (blockId?: string, idx?: number) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const nextBlocks = blockedPeriods.filter((b, i) => (blockId ? b.id !== blockId : i !== idx));
    try {
      await updateProfile.mutateAsync({ blocked_periods: nextBlocks });
      setBlockedPeriods(nextBlocks);
      setSuccessMessage('Calendar block removed.');
      void qc.invalidateQueries({ queryKey: ['doctor', 'slots'] });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to remove block.');
    }
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    if (!dateInput) {
      setErrorMessage('Please pick a date for the availability slot.');
      return;
    }

    const start = new Date(`${dateInput}T${startTimeInput}:00`);
    if (Number.isNaN(start.getTime())) {
      setErrorMessage('Invalid start date or time.');
      return;
    }
    const end = new Date(start.getTime() + Number(durationMinutes || 30) * 60000);

    setIsSubmittingSlot(true);
    const res = await authorizedApiFetch('/api/v1/doctors/slots', {
      method: 'POST',
      body: JSON.stringify({
        start_time: start.toISOString(),
        end_time: end.toISOString(),
      }),
    });
    setIsSubmittingSlot(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to publish availability slot.');
      return;
    }

    setSuccessMessage('Availability slot published.');
    void refetch();
  };

  const handleRemoveSlot = async (id: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const res = await authorizedApiFetch(`/api/v1/doctors/slots/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Unable to delete slot.');
      return;
    }
    void refetch();
  };

  const slotsByDate = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const slot of slots) {
      const key = toLocalDateStr(new Date(slot.start_time));
      const existing = map.get(key) || [];
      existing.push(slot);
      map.set(key, existing);
    }
    return map;
  }, [slots]);

  const bookingsByDate = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const b of myBookings) {
      if (!['CONFIRMED', 'IN_QUEUE', 'IN_PROGRESS', 'COMPLETED'].includes(b.status)) {
        continue;
      }
      const ts = b.slot?.start_time || b.scheduled_at || b.created_at;
      if (!ts) continue;
      const key = toLocalDateStr(new Date(ts));
      const existing = map.get(key) || [];
      existing.push(b);
      map.set(key, existing);
    }
    return map;
  }, [myBookings]);

  const getBlocksForDate = (dateStr: string): BlockedPeriod[] =>
    blockedPeriods.filter((b) => {
      const start = b.start_date;
      const end = b.end_date || b.start_date;
      return dateStr >= start && dateStr <= end;
    });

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

  const selectedWeekdayName: string = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    if (!y || !m || !d) return 'Monday';
    return WEEKDAYS_FULL[new Date(y, m - 1, d).getDay()] ?? 'Monday';
  }, [selectedDate]);

  const selectedDaySlots = slotsByDate.get(selectedDate) || [];
  const selectedDayBookings = bookingsByDate.get(selectedDate) || [];
  const selectedDayBlocks = getBlocksForDate(selectedDate);
  const isSelectedDayWeeklyActive = activeDays.includes(selectedWeekdayName);
  const selectedDayShift =
    scheduleMode === 'UNIFORM'
      ? `${uniformStart} - ${uniformEnd}`
      : `${daySchedules[selectedWeekdayName]?.start || uniformStart} - ${
          daySchedules[selectedWeekdayName]?.end || uniformEnd
        }`;

  const handleSelectCalendarDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    setDateInput(dateStr);
    setBlockStartDate(dateStr);
    setBlockEndDate(dateStr);
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
          Schedule, Slots & Calendar Blocks
        </h1>
        <p className="text-xs sm:text-sm text-[#747679] mt-1">
          Synced directly with your onboarding and profile weekly availability. Block days, hours, or leave periods and visualize open vs booked consultations.
        </p>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-lg bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-lg bg-[#e1f4df] border border-[#b1dbb8] text-xs text-[#0f3e17] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#0a3922] shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Color-Coded Monthly Calendar */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              Availability & Bookings Calendar
            </h2>
            <p className="text-xs text-[#747679] mt-0.5">
              Click any day to inspect shift hours, booked consultations, or quickly block that date.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setViewMonth(
                  (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
                )
              }
              className="p-2 rounded-lg border border-neutral-200 hover:bg-[#f8f3eb] text-[#080331]"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-[#080331] min-w-[140px] text-center">
              {viewMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              onClick={() =>
                setViewMonth(
                  (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
                )
              }
              className="p-2 rounded-lg border border-neutral-200 hover:bg-[#f8f3eb] text-[#080331]"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                handleSelectCalendarDate(toLocalDateStr(now));
              }}
              className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-semibold hover:bg-[#f8f3eb]"
            >
              Today
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#5a5c63] pt-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#e1f4df] border border-[#72c37d]" />
            Available / Shift Day
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#dbeafe] border border-[#60a5fa]" />
            Booked Consultation
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#ffe4de] border border-[#ff643b]" />
            Blocked (Hidden from Patients)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#f4f4f5] border border-[#d4d4d8]" />
            Off-Duty Day
          </span>
        </div>

        {profileLoading || slotsLoading ? (
          <WarmSkeleton variant="table" count={2} />
        ) : (
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {WEEKDAYS_SHORT.map((d) => (
              <div
                key={d}
                className="text-center text-[11px] font-semibold uppercase tracking-wider text-[#747679] py-1.5"
              >
                {d}
              </div>
            ))}

            {calendarCells.map(({ date, dateStr, inCurrentMonth }) => {
              const dayName = WEEKDAYS_FULL[date.getDay()] ?? 'Monday';
              const daySlots = slotsByDate.get(dateStr) || [];
              const dayBookings = bookingsByDate.get(dateStr) || [];
              const bookedCount =
                daySlots.filter((s) => s.is_booked).length + dayBookings.length;
              const openCount = daySlots.filter((s) => !s.is_booked).length;
              const dayBlocks = getBlocksForDate(dateStr);
              const isFullBlocked = dayBlocks.some((b) => b.type !== 'DURATION');
              const isPartialBlocked = dayBlocks.some((b) => b.type === 'DURATION');
              const isWeeklyAvailable = activeDays.includes(dayName);

              let cellStyle =
                'bg-[#f5f5f4] border-[#e5e7eb] text-[#747679]';
              let statusLabel = 'Off';

              if (isFullBlocked || isPartialBlocked) {
                cellStyle =
                  'bg-[#fff0ec] border-[#f4a593] text-[#a3290e]';
                statusLabel = isFullBlocked ? 'Blocked' : 'Partial';
              } else if (bookedCount > 0) {
                cellStyle =
                  'bg-[#eff6ff] border-[#93c5fd] text-[#1d4ed8]';
                statusLabel = `${bookedCount} Booked`;
              } else if (openCount > 0 || isWeeklyAvailable) {
                cellStyle =
                  'bg-[#eef9ec] border-[#b1dbb8] text-[#0f3e17]';
                statusLabel = openCount > 0 ? `${openCount} Slot${openCount > 1 ? 's' : ''}` : 'Shift';
              }

              const isSelected = selectedDate === dateStr;
              const isToday = toLocalDateStr(new Date()) === dateStr;

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => handleSelectCalendarDate(dateStr)}
                  className={`min-h-[68px] sm:min-h-[78px] rounded-xl p-2 border text-left flex flex-col justify-between transition-all ${cellStyle} ${
                    !inCurrentMonth ? 'opacity-40' : ''
                  } ${
                    isSelected
                      ? 'ring-2 ring-[#080331] ring-offset-1'
                      : 'hover:brightness-95'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold ${
                        isToday
                          ? 'px-1.5 py-0.5 rounded-full bg-[#080331] text-white'
                          : ''
                      }`}
                    >
                      {date.getDate()}
                    </span>
                    {bookedCount > 0 && openCount > 0 && !isFullBlocked && (
                      <span className="text-[9px] font-semibold bg-white/80 px-1 rounded">
                        +{openCount}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-semibold truncate w-full">
                    {statusLabel}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Date Summary Bar */}
        <div className="p-4 rounded-xl bg-[#f8f3eb]/70 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#080331]">
              Selected Date: {selectedDate} ({selectedWeekdayName})
            </p>
            <p className="text-xs text-[#5a5c63]">
              Weekly Shift:{' '}
              {isSelectedDayWeeklyActive ? (
                <strong className="text-[#0f3e17]">Active ({selectedDayShift})</strong>
              ) : (
                <span className="text-[#747679]">Off-duty day in weekly schedule</span>
              )}
              {' • '}
              {selectedDaySlots.length} open slot{selectedDaySlots.length === 1 ? '' : 's'}
              {' • '}
              {selectedDayBookings.length} booked
              {' • '}
              {selectedDayBlocks.length} active block{selectedDayBlocks.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="text-[11px] text-[#747679]">
            Date automatically pre-filled in Block & Publish forms below.
          </div>
        </div>
      </div>

      {/* Synced Weekly Availability & Shift Schedule */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              Synced Weekly Availability
            </h2>
            <p className="text-xs text-[#747679] mt-0.5">
              Changes made here update your Profile Details and Onboarding Schedule automatically.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-neutral-200 p-1 bg-[#f8f3eb]/40">
            <button
              type="button"
              onClick={() => setScheduleMode('UNIFORM')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                scheduleMode === 'UNIFORM'
                  ? 'bg-[#080331] text-white'
                  : 'text-[#5a5c63]'
              }`}
            >
              Same Hours All Days
            </button>
            <button
              type="button"
              onClick={() => setScheduleMode('CUSTOM')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                scheduleMode === 'CUSTOM'
                  ? 'bg-[#080331] text-white'
                  : 'text-[#5a5c63]'
              }`}
            >
              Custom Per Day
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {WORKDAY_LABELS.map((day) => {
            const active = activeDays.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                  active
                    ? 'bg-[#e1f4df] text-[#0f3e17] border-[#72c37d]'
                    : 'bg-white text-[#747679] border-neutral-200 hover:bg-[#f8f3eb]/50'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>

        {scheduleMode === 'UNIFORM' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#747679] mb-1">
                Shift Start Time
              </label>
              <input
                type="time"
                value={uniformStart}
                onChange={(e) => setUniformStart(e.target.value)}
                className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#747679] mb-1">
                Shift End Time
              </label>
              <input
                type="time"
                value={uniformEnd}
                onChange={(e) => setUniformEnd(e.target.value)}
                className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeDays.map((day) => (
              <div
                key={day}
                className="p-3 rounded-xl border border-neutral-200 bg-[#f8f3eb]/30 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-semibold text-[#080331] w-24">{day}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={daySchedules[day]?.start || '09:00'}
                    onChange={(e) =>
                      setDaySchedules((prev) => ({
                        ...prev,
                        [day]: { start: e.target.value, end: prev[day]?.end || '17:00' },
                      }))
                    }
                    className="text-xs border border-neutral-200 rounded-lg px-2 py-1.5 bg-white"
                  />
                  <span className="text-xs text-[#747679]">to</span>
                  <input
                    type="time"
                    value={daySchedules[day]?.end || '17:00'}
                    onChange={(e) =>
                      setDaySchedules((prev) => ({
                        ...prev,
                        [day]: { start: prev[day]?.start || '09:00', end: e.target.value },
                      }))
                    }
                    className="text-xs border border-neutral-200 rounded-lg px-2 py-1.5 bg-white"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={updateProfile.isPending}
            onClick={handleSaveWeeklyAvailability}
            className="bg-[#080331] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#1a1452] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{updateProfile.isPending ? 'Saving...' : 'Sync Weekly Schedule'}</span>
          </button>
        </div>
      </div>

      {/* Block Calendar Period / Day / Duration */}
      <form
        onSubmit={handleAddBlock}
        className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5"
      >
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#a3290e]">
            <CalendarX2 className="w-4 h-4 text-[#ff643b]" />
            <span>Block Calendar Availability</span>
          </div>
          <div className="inline-flex rounded-full border border-neutral-200 p-1 bg-[#f8f3eb]/40">
            {(
              [
                { key: 'DAY', label: 'Single Day' },
                { key: 'DURATION', label: 'Time Duration' },
                { key: 'PERIOD', label: 'Date Range / Period' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setBlockType(opt.key)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                  blockType === opt.key
                    ? 'bg-[#ff643b] text-white'
                    : 'text-[#5a5c63]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-[#747679]">
          Blocked dates and durations hide your calendar from patient booking on the selected day(s) or hours.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#747679] mb-1">
              {blockType === 'PERIOD' ? 'Start Date' : 'Date to Block'}
            </label>
            <input
              type="date"
              value={blockStartDate}
              onChange={(e) => setBlockStartDate(e.target.value)}
              className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
            />
          </div>

          {blockType === 'PERIOD' && (
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#747679] mb-1">
                End Date
              </label>
              <input
                type="date"
                value={blockEndDate}
                min={blockStartDate}
                onChange={(e) => setBlockEndDate(e.target.value)}
                className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>
          )}

          {blockType === 'DURATION' && (
            <>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#747679] mb-1">
                  Block Start Time
                </label>
                <input
                  type="time"
                  value={blockStartTime}
                  onChange={(e) => setBlockStartTime(e.target.value)}
                  className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#747679] mb-1">
                  Block End Time
                </label>
                <input
                  type="time"
                  value={blockEndTime}
                  onChange={(e) => setBlockEndTime(e.target.value)}
                  className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                />
              </div>
            </>
          )}

          <div className={blockType === 'DURATION' ? 'sm:col-span-3' : 'sm:col-span-1'}>
            <label className="block text-[11px] font-semibold uppercase text-[#747679] mb-1">
              Reason (Optional)
            </label>
            <input
              type="text"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="e.g., Hospital ward round, conference, personal leave"
              className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={updateProfile.isPending}
            className="bg-[#d94826] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#b83619] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Ban className="w-3.5 h-3.5" />
            <span>{updateProfile.isPending ? 'Blocking...' : 'Block Selected Calendar'}</span>
          </button>
        </div>

        {blockedPeriods.length > 0 && (
          <div className="pt-4 border-t border-neutral-100 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#747679]">
              Active Blocked Dates & Durations ({blockedPeriods.length})
            </h3>
            <div className="space-y-2">
              {blockedPeriods.map((b, idx) => (
                <div
                  key={b.id || `${b.start_date}-${idx}`}
                  className="p-3.5 rounded-xl bg-[#fff0ec]/70 border border-[#f4a593]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="text-xs text-[#080331]">
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white border border-[#f4a593] text-[#a3290e] mr-2">
                      {b.type || 'DAY'}
                    </span>
                    <strong>
                      {b.start_date}
                      {b.end_date && b.end_date !== b.start_date ? ` → ${b.end_date}` : ''}
                    </strong>
                    {b.start_time && b.end_time ? ` (${b.start_time} – ${b.end_time})` : ' (Full Day)'}
                    {b.reason && <span className="text-[#5a5c63] ml-2">• {b.reason}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveBlock(b.id, idx)}
                    className="text-xs font-semibold text-[#a3290e] hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Unblock
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>

      {/* Publish Individual Slot */}
      <form
        onSubmit={handleAddSlot}
        className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5"
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#080331]">
          <Calendar className="w-4 h-4 text-[#4865ff]" />
          <span>Publish New Availability Slot</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#747679] mb-1">
              Date
            </label>
            <input
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#747679] mb-1">
              Start Time
            </label>
            <input
              type="time"
              value={startTimeInput}
              onChange={(e) => setStartTimeInput(e.target.value)}
              className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#747679] mb-1">
              Slot Duration
            </label>
            <select
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
            >
              <option value="30">General Consult (30 mins)</option>
              <option value="45">Therapy Mandatory Slot (45 mins)</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmittingSlot}
            className="bg-[#0a3922] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{isSubmittingSlot ? 'Publishing...' : 'Add Availability Slot'}</span>
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
        <h2 className="font-serif text-2xl text-[#080331] font-normal">
          Published Calendar Slots ({slots.length})
        </h2>

        {slotsLoading ? (
          <WarmSkeleton variant="table" count={3} />
        ) : slots.length === 0 ? (
          <EmptyStateCard
            icon={<Clock className="w-6 h-6" />}
            title="No availability slots published yet"
            description="Create a calendar slot above so patients can book scheduled or mental health therapy appointments with you."
          />
        ) : (
          <div className="space-y-3">
            {slots.map((slot: any) => (
              <div
                key={slot.id}
                className="p-4 rounded-lg bg-[#f8f3eb]/70 border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-[#0a3922]" />
                  <div>
                    <strong className="text-sm text-[#080331] block">
                      {new Date(slot.start_time).toLocaleString()} —{' '}
                      {new Date(slot.end_time).toLocaleTimeString()}
                    </strong>
                    <span
                      className={`inline-block text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full mt-1 ${
                        slot.is_booked
                          ? 'bg-[#eff6ff] text-[#1d4ed8]'
                          : 'bg-[#e1f4df] text-[#0f3e17]'
                      }`}
                    >
                      {slot.is_booked ? 'Booked' : 'Open for Booking'}
                    </span>
                  </div>
                </div>

                {!slot.is_booked && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(slot.id)}
                    className="text-xs font-semibold text-[#ff643b] inline-flex items-center gap-1 hover:underline self-start sm:self-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
