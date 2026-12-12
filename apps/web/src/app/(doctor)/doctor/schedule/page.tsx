'use client';

import React, { useState } from 'react';
import { Calendar, Plus, Clock, Trash2, AlertCircle } from 'lucide-react';
import { EmptyStateCard, WarmSkeleton } from '@manga/design-system';
import { authorizedApiFetch } from '@/lib/api-client';
import { useDoctorSlots } from '@/hooks/use-portal-queries';

export default function DoctorSchedulePage() {
  const { data: slots = [], isLoading, refetch } = useDoctorSlots();
  const [dateInput, setDateInput] = useState('');
  const [startTimeInput, setStartTimeInput] = useState('09:00');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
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

    setIsSubmitting(true);
    const res = await authorizedApiFetch('/api/v1/doctors/slots', {
      method: 'POST',
      body: JSON.stringify({
        start_time: start.toISOString(),
        end_time: end.toISOString(),
      }),
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to publish availability slot.');
      return;
    }

    setDateInput('');
    void refetch();
  };

  const handleRemoveSlot = async (id: string) => {
    setErrorMessage(null);
    const res = await authorizedApiFetch(`/api/v1/doctors/slots/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Unable to delete slot.');
      return;
    }
    void refetch();
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
      <div>
        {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          Availability Calendar Manager (/doctor/schedule)
        </span> */}
        <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
          Availability Calendar
        </h1>
        <p className="text-xs sm:text-sm text-[#747679] mt-1">
          Publish availability slots for scheduled general consultations and protected 45-minute therapy sessions.
        </p>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-lg bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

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
              Date <span className="text-[#ff3b3b]">*</span>
            </label>
            <input
              type="date"
              required
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#747679] mb-1">
              Start Time <span className="text-[#ff3b3b]">*</span>
            </label>
            <input
              type="time"
              required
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
            disabled={isSubmitting}
            className="bg-[#0a3922] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{isSubmitting ? 'Publishing...' : 'Add Availability Slot'}</span>
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
        <h2 className="font-serif text-2xl text-[#080331] font-normal">
          Published Calendar Slots ({slots.length})
        </h2>

        {isLoading ? (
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
                          ? 'bg-[#e1f4df] text-[#0f3e17]'
                          : 'bg-[#ebf0f8] text-[#4865ff]'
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
