'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Clock, Timer, X } from 'lucide-react';

export function computeEffectiveEndMs(consultation: any): number | null {
  if (!consultation) return null;
  const booking = consultation?.booking;
  const bookingType = booking?.booking_type;
  const isMentalHealth = bookingType === 'THERAPY_MANDATORY_SLOT';

  const slotStartMs = booking?.slot?.start_time ? new Date(booking.slot.start_time).getTime() : null;
  const slotEndMs = booking?.slot?.end_time ? new Date(booking.slot.end_time).getTime() : null;

  const allottedDurationMs =
    slotStartMs && slotEndMs && Number.isFinite(slotEndMs - slotStartMs) && slotEndMs > slotStartMs
      ? slotEndMs - slotStartMs
      : (isMentalHealth ? 45 : 30) * 60_000;

  const sessionStartMs = consultation?.start_time ? new Date(consultation.start_time).getTime() : null;

  if (bookingType && bookingType !== 'INSTANT_QUEUE' && slotEndMs && Number.isFinite(slotEndMs)) {
    if (sessionStartMs && Number.isFinite(sessionStartMs) && sessionStartMs >= slotEndMs) {
      return sessionStartMs + allottedDurationMs;
    }
    return slotEndMs;
  }

  // Instant queue starts its 30-minute consultation clock once clinician is assigned & active
  if (sessionStartMs && Number.isFinite(sessionStartMs) && (booking?.doctor_id || booking?.doctor?.id)) {
    return sessionStartMs + allottedDurationMs;
  }

  return null;
}

export function formatRemainingClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export interface ConsultationClosingAlertProps {
  consultation: any;
  isActive: boolean;
  role: 'PATIENT' | 'DOCTOR';
  onTimeExpired?: () => void;
  variant?: 'pill' | 'full';
}

/**
 * Tracks allotted consultation end-time and prompts both clinician and patient
 * at 10 minutes remaining, 5 minutes remaining, and a live 30-second countdown.
 */
export function ConsultationClosingAlert({
  consultation,
  isActive,
  role,
  onTimeExpired,
}: ConsultationClosingAlertProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [dismissedMilestone, setDismissedMilestone] = useState<'NONE' | '10M' | '5M'>('NONE');
  const expiredFiredRef = useRef(false);

  const effectiveEndMs = useMemo(() => computeEffectiveEndMs(consultation), [consultation]);

  useEffect(() => {
    expiredFiredRef.current = false;
    setDismissedMilestone('NONE');
  }, [consultation?.id, effectiveEndMs]);

  useEffect(() => {
    if (!isActive || !effectiveEndMs) return;
    setNowMs(Date.now());
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive, effectiveEndMs]);

  const remainingSec = useMemo(() => {
    if (!effectiveEndMs) return null;
    return Math.max(0, Math.ceil((effectiveEndMs - nowMs) / 1000));
  }, [effectiveEndMs, nowMs]);

  useEffect(() => {
    if (!isActive || remainingSec === null) return;
    if (remainingSec <= 0 && !expiredFiredRef.current) {
      expiredFiredRef.current = true;
      onTimeExpired?.();
    }
  }, [isActive, onTimeExpired, remainingSec]);

  if (!isActive || remainingSec === null) {
    return null;
  }

  const showThirtySecCountdown = remainingSec > 0 && remainingSec <= 30;
  const showFiveMinAlert =
    remainingSec > 30 && remainingSec <= 300 && dismissedMilestone !== '5M';
  const showTenMinAlert =
    remainingSec > 300 && remainingSec <= 600 && dismissedMilestone === 'NONE';

  const pillColorClass =
    remainingSec <= 30
      ? 'bg-[#ff643b] text-white animate-pulse'
      : remainingSec <= 300
      ? 'bg-[#ffede8] text-[#c93b18] border border-[#ff643b]/40'
      : remainingSec <= 600
      ? 'bg-amber-50 text-amber-900 border border-amber-300'
      : 'bg-[#ebf0f8] text-[#080331]';

  return (
    <>
      <div
        className={`font-mono text-xs px-3 py-1.5 rounded-full font-bold inline-flex items-center gap-1.5 tabular-nums ${pillColorClass}`}
        title="Remaining allotted consultation time"
      >
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>
          {remainingSec <= 0
            ? 'Time Ended'
            : `${formatRemainingClock(remainingSec)} left`}
        </span>
      </div>

      {/* 10-Minute & 5-Minute Closing Advisory Banner/Modal Prompt */}
      {(showTenMinAlert || showFiveMinAlert) && (
        <div
          role="alertdialog"
          aria-label="Consultation Closing Warning"
          className="fixed bottom-5 right-5 z-50 w-[min(92vw,390px)] rounded-2xl border shadow-2xl p-4 sm:p-5 bg-white border-[#ff643b]/35 animate-in fade-in slide-in-from-bottom-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  showFiveMinAlert
                    ? 'bg-[#ffede8] text-[#ff643b]'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider block ${
                    showFiveMinAlert ? 'text-[#ff643b]' : 'text-amber-700'
                  }`}
                >
                  {showFiveMinAlert ? '5 Minutes Remaining' : '10 Minutes Remaining'}
                </span>
                <h3 className="font-serif text-base text-[#080331] font-normal">
                  Consultation Approaching Close
                </h3>
                <p className="text-xs text-[#5a5c63] leading-relaxed">
                  {role === 'DOCTOR'
                    ? showFiveMinAlert
                      ? 'About 5 minutes left in this session. Finalize your SOAP note, e-prescription, or diagnostic orders before close.'
                      : '10 minutes left in this session. Begin wrapping up key clinical assessments with the patient.'
                    : showFiveMinAlert
                    ? 'About 5 minutes remaining in this session. Ask any final questions before your clinician wraps up.'
                    : '10 minutes remaining in this session. Please begin summarizing any remaining symptoms or questions.'}
                </p>
                <p className="text-[11px] font-mono font-semibold text-[#080331] pt-0.5 tabular-nums">
                  Remaining: {formatRemainingClock(remainingSec)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDismissedMilestone(showFiveMinAlert ? '5M' : '10M')}
              aria-label="Dismiss closing alert"
              className="w-7 h-7 rounded-full hover:bg-neutral-100 flex items-center justify-center text-[#747679] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Final 30-Second Live Countdown Modal Prompt */}
      {showThirtySecCountdown && (
        <div
          role="alertdialog"
          aria-label="Final 30-Second Consultation Countdown"
          className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 sm:w-[400px] rounded-2xl bg-[#080331] text-white border border-[#ff643b] shadow-2xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ff643b]">
              <Timer className="w-4 h-4 animate-pulse" />
              <span>Session Closing Countdown</span>
            </div>
            <span className="font-mono text-2xl font-bold text-[#ff643b] tabular-nums">
              {remainingSec}s
            </span>
          </div>

          <p className="text-xs text-white/85 leading-relaxed">
            {role === 'DOCTOR'
              ? `Allotted consultation time ends in ${remainingSec} seconds. Save any remaining notes or click Conclude Call.`
              : `Your consultation session will conclude in ${remainingSec} seconds.`}
          </p>

          <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full bg-[#ff643b] transition-all duration-700"
              style={{ width: `${Math.max(0, Math.min(100, (remainingSec / 30) * 100))}%` }}
            />
          </div>
        </div>
      )}
    </>
  );
}
