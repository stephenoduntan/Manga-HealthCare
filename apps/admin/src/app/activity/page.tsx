'use client';

import React, { useMemo, useState } from 'react';
import { WarmSkeleton, EmptyStateCard } from '@manga/design-system';
import { Activity, RefreshCw, Search, ShieldAlert, CheckCircle2, Info } from 'lucide-react';
import { useAdminActivityFeed } from '@/hooks/use-admin-queries';

const CATEGORIES = [
  { key: 'ALL', label: 'All Events' },
  { key: 'REGISTRATION', label: 'Registrations' },
  { key: 'TRIAGE', label: 'Triage Redirects' },
  { key: 'BOOKING', label: 'Bookings' },
  { key: 'PAYMENT', label: 'Payments' },
  { key: 'CONSULTATION', label: 'Consultations' },
  { key: 'PARTNER', label: 'Partner Lookups' },
  { key: 'AUDIT', label: 'NDPR Audit' },
] as const;

export default function AdminActivityFeedPage() {
  const [category, setCategory] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const { data, isLoading, isFetching, error, refetch } = useAdminActivityFeed(category, 80);

  const filteredEvents = useMemo(() => {
    const events = Array.isArray(data?.events) ? data.events : [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return events;
    return events.filter((ev: any) =>
      `${ev.title || ''} ${ev.description || ''} ${ev.actor_public_id || ''} ${ev.actor_name || ''} ${ev.category || ''}`
        .toLowerCase()
        .includes(q),
    );
  }, [data, searchTerm]);

  return (
    <div className="space-y-6 pb-8">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-8">
        <div>
          {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Real-Time Platform Telemetry
          </span> */}
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Unified Back-Office Activity Stream
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Live chronological log of patient registrations, emergency red-flag diversions, Paystack payments, consultations, and NDPR lookups.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#efeeeb] bg-[#f8f3eb] text-xs font-semibold text-[#080331] hover:bg-neutral-200 transition shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          {/* <span>{isFetching ? 'Refreshing...' : 'Refresh Stream'}</span> */}
        </button>
      </div>

      <div className="bg-white rounded-3xl p-5 border border-[#efeeeb] shadow-xs space-y-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategory(cat.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${
                category === cat.key
                  ? 'bg-[#0a3922] text-white border-[#0a3922]'
                  : 'bg-[#f8f3eb]/60 text-[#080331] border-neutral-200 hover:bg-[#f8f3eb]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter activity stream by user ID, event title, or reference..."
            className="w-full text-xs border border-neutral-200 rounded-xl pl-10 pr-4 py-2.5 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
          />
        </div>
      </div>

      {isLoading ? (
        <WarmSkeleton variant="lines" count={6} />
      ) : error ? (
        <EmptyStateCard
          title="Unable to fetch activity stream"
          description={(error as Error).message}
          actionLabel="Retry"
          onAction={() => void refetch()}
        />
      ) : filteredEvents.length === 0 ? (
        <EmptyStateCard
          title="No matching activity events yet"
          description="Platform events will stream here automatically as users register, triage, book, or dispense prescriptions."
        />
      ) : (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#efeeeb] shadow-xs divide-y divide-[#efeeeb]">
          {filteredEvents.map((ev: any) => (
            <div key={ev.id} className="py-4 first:pt-1 last:pb-1 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    ev.severity === 'CRITICAL'
                      ? 'bg-[#ffede8] text-[#ff643b]'
                      : ev.severity === 'SUCCESS'
                      ? 'bg-[#e1f4df] text-[#0f3e17]'
                      : 'bg-[#ebf0f8] text-[#4865ff]'
                  }`}
                >
                  {ev.severity === 'CRITICAL' ? (
                    <ShieldAlert className="w-4 h-4" />
                  ) : ev.severity === 'SUCCESS' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Info className="w-4 h-4" />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-[#f8f3eb] text-[#080331] border border-neutral-200">
                      {ev.category}
                    </span>
                    <strong className="text-xs sm:text-sm text-[#080331]">{ev.title}</strong>
                  </div>
                  <p className="text-xs text-[#747679]">{ev.description}</p>
                  {ev.actor_public_id && (
                    <span className="text-[11px] font-mono text-[#4865ff] block">
                      Actor: {ev.actor_name ? `${ev.actor_name} • ` : ''}
                      {ev.actor_public_id}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0 text-[11px] font-mono text-[#747679]">
                <Activity className="w-3.5 h-3.5 inline mr-1 opacity-60" />
                {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : '—'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
