'use client';

import React, { useState } from 'react';

export interface PersistentEmergencyBarProps {
  position?: 'top' | 'bottom';
  title?: string;
  message?: string;
  ambulanceNumber?: string;
  lagosEmergencyNumber?: string;
  defaultOpen?: boolean;
}

export function PersistentEmergencyBar({
  title,
  message = 'Telemedicine is for non-emergencies. In crisis or acute chest pain, tap to call emergency ambulance:',
  ambulanceNumber = '112',
  lagosEmergencyNumber = '767',
  defaultOpen = true,
}: PersistentEmergencyBarProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const resolvedTitle =
    title ||
    (message.toLowerCase().includes('operations monitor')
      ? 'Manga Operations Monitor'
      : 'Emergency Safety Notice');

  return (
    <aside
      aria-label={resolvedTitle}
      className="fixed bottom-5 right-5 z-50 flex flex-col items-end pointer-events-none"
      // style={{
      //       bottom: '1.25rem',
      //     }}
    >
      {isOpen ? (
        <div
          role="status"
          className="pointer-events-auto w-[340px] max-w-[calc(100vw-2.5rem)] rounded-2xl bg-[#0a3922] text-white border border-[#ff643b]/40 shadow-[0_16px_40px_rgba(8,3,49,0.28)] p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff643b] shadow-[0_0_10px_#ff643b] inline-block shrink-0 animate-pulse" />
              <strong className="text-xs font-semibold tracking-wide text-white truncate">
                {resolvedTitle}
              </strong>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={`Minimize ${resolvedTitle}`}
              title="Minimize alert"
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-xs transition shrink-0 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <p className="text-[12px] text-[#f8f3eb]/90 m-0 leading-relaxed">
            {message}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <a
              href={`tel:${ambulanceNumber}`}
              className="bg-[#ff643b] text-white py-1.5 px-3.5 rounded-full text-xs font-semibold no-underline inline-flex items-center gap-1.5 shadow-xs hover:brightness-110 transition"
            >
              <span>Call {ambulanceNumber}</span>
            </a>

            {lagosEmergencyNumber && lagosEmergencyNumber !== ambulanceNumber && (
              <a
                href={`tel:${lagosEmergencyNumber}`}
                className="bg-white/12 text-white border border-white/25 py-1.5 px-3.5 rounded-full text-xs font-medium no-underline inline-flex items-center gap-1.5 hover:bg-white/20 transition"
              >
                <span>Ambulance ({lagosEmergencyNumber})</span>
              </a>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={`Open ${resolvedTitle}`}
          title={`${resolvedTitle} — Click to view`}
          className="pointer-events-auto relative w-12 h-12 rounded-full bg-[#0a3922] text-white border-2 border-[#ff643b]/70 shadow-[0_10px_28px_rgba(8,3,49,0.28)] flex items-center justify-center hover:scale-105 transition cursor-pointer"
        >
          <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#ff643b] border-2 border-[#0a3922] animate-pulse" />
          <svg
            className="w-5 h-5 text-[#f8f3eb]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </button>
      )}
    </aside>
  );
}
