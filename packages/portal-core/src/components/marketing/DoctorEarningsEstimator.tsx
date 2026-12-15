'use client';

import React, { useState } from 'react';
import { Wallet } from 'lucide-react';
import { trackMarketingEvent } from '@manga/portal-core/lib/analytics';

export function DoctorEarningsEstimator() {
  const [specialtyMode, setSpecialtyMode] = useState<'GP' | 'THERAPY'>('GP');
  const [weeklyConsults, setWeeklyConsults] = useState(14);
  const [commissionPercent, setCommissionPercent] = useState(20);

  const perVisitGross = specialtyMode === 'GP' ? 10000 : 15000;
  const biweeklyConsults = weeklyConsults * 2;
  const grossBiweekly = biweeklyConsults * perVisitGross;
  const netShare = (100 - commissionPercent) / 100;
  const netBiweekly = Math.round(grossBiweekly * netShare);

  return (
    <div className="bg-[#ebf0f8] rounded-[28px] p-6 sm:p-9 border border-[#4865ff]/25 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#080331]/10">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] inline-flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5" /> Interactive Biweekly Payout Estimator
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal mt-1">
            Preview 14-day accrued consultation earnings
          </h2>
        </div>
        <div className="text-left sm:text-right">
          <span className="text-[11px] text-[#747679] block">Estimated Biweekly Net</span>
          <span className="font-serif text-3xl sm:text-4xl text-[#0a3922]">
            ₦{netBiweekly.toLocaleString('en-NG')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="bg-white rounded-2xl p-4 border border-[#efeeeb] space-y-2">
          <span className="font-semibold text-[#080331] block">Clinical Specialty Track</span>
          <div className="grid grid-cols-2 gap-1.5 bg-[#f8f3eb] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setSpecialtyMode('GP');
                trackMarketingEvent('pricing_interaction', {
                  surface: 'doctor',
                  track: 'GP',
                });
              }}
              className={`py-2 rounded-lg font-semibold cursor-pointer ${
                specialtyMode === 'GP' ? 'bg-white text-[#080331] shadow-xs' : 'text-[#747679]'
              }`}
            >
              GP (₦10,000)
            </button>
            <button
              type="button"
              onClick={() => {
                setSpecialtyMode('THERAPY');
                trackMarketingEvent('pricing_interaction', {
                  surface: 'doctor',
                  track: 'THERAPY',
                });
              }}
              className={`py-2 rounded-lg font-semibold cursor-pointer ${
                specialtyMode === 'THERAPY'
                  ? 'bg-white text-[#080331] shadow-xs'
                  : 'text-[#747679]'
              }`}
            >
              Psych / Therapy (₦15,000)
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#efeeeb] space-y-2">
          <div className="flex justify-between">
            <span className="font-semibold text-[#080331]">Consultations / Week</span>
            <strong className="font-mono text-[#4865ff]">{weeklyConsults} / wk</strong>
          </div>
          <input
            type="range"
            min={4}
            max={45}
            value={weeklyConsults}
            onChange={(e) => {
              const next = Number(e.target.value);
              setWeeklyConsults(next);
              trackMarketingEvent('pricing_interaction', {
                surface: 'doctor',
                weekly_consults: next,
              });
            }}
            aria-label="Consultations per week"
            className="w-full accent-[#0a3922]"
          />
          <span className="text-[11px] text-[#747679] block">
            {biweeklyConsults} completed encounters per 14-day cycle
          </span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#efeeeb] space-y-2">
          <span className="font-semibold text-[#080331] block">
            Illustrative Platform Fee Split
          </span>
          <div className="grid grid-cols-2 gap-1.5 bg-[#f8f3eb] p-1 rounded-xl">
            {[20, 15].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => {
                  setCommissionPercent(pct);
                  trackMarketingEvent('pricing_interaction', {
                    surface: 'doctor',
                    commission_pct: pct,
                  });
                }}
                className={`py-2 rounded-lg font-semibold cursor-pointer ${
                  commissionPercent === pct
                    ? 'bg-white text-[#080331] shadow-xs'
                    : 'text-[#747679]'
                }`}
              >
                {100 - pct}% Clinician / {pct}% Ops
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[#747679] block">
            Active rates are governed transparently in Admin Revenue Config.
          </span>
        </div>
      </div>

      <p className="text-[11px] text-[#5a5c63]">
        Illustrative estimate only (gross consultation volume ₦
        {grossBiweekly.toLocaleString('en-NG')}). Clinicians earn accrued fees per SOAP-documented consultation, settled directly on the 14-day biweekly ledger cycle.
      </p>
    </div>
  );
}
