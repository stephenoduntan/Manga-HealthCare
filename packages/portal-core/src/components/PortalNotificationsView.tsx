'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCheck,
  Clock,
  Megaphone,
  Search,
  Settings,
} from 'lucide-react';
import { EmptyStateCard, WarmSkeleton } from '@manga/design-system';
import { useMergedPortalNotifications } from '@manga/portal-core/hooks/use-portal-queries';

const STORAGE_KEYS: Record<'PATIENT' | 'DOCTOR' | 'PARTNER', string> = {
  PATIENT: 'manga_patient_read_comms_v1',
  DOCTOR: 'manga_doctor_read_comms_v1',
  PARTNER: 'manga_partner_read_comms_v1',
};

export function PortalNotificationsView({
  role,
  backHref = '/',
  backLabel = 'Back to Dashboard',
}: {
  role: 'PATIENT' | 'DOCTOR' | 'PARTNER';
  backHref?: string;
  backLabel?: string;
}) {
  const storageKey = STORAGE_KEYS[role];
  const { items: mergedItems, retention_days: retentionDays, isLoading } =
    useMergedPortalNotifications(role, true);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [filterTab, setFilterTab] = useState<'ALL' | 'UNREAD' | 'REMINDERS' | 'ANNOUNCEMENTS'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setReadIds(parsed.map(String));
      }
    } catch {
      // ignore
    }
  }, [storageKey]);

  const items = useMemo(() => {
    const raw = Array.isArray(mergedItems) ? mergedItems : [];
    const q = searchQuery.trim().toLowerCase();
    return raw.filter((item) => {
      if (filterTab === 'UNREAD' && readIds.includes(item.id)) return false;
      if (filterTab === 'REMINDERS' && item.category !== 'REMINDER') return false;
      if (
        filterTab === 'ANNOUNCEMENTS' &&
        item.category !== 'ANNOUNCEMENT' &&
        item.category !== 'ALERT'
      ) {
        return false;
      }
      if (!q) return true;
      return `${item.title} ${item.message} ${item.category}`.toLowerCase().includes(q);
    });
  }, [mergedItems, filterTab, readIds, searchQuery]);

  const unreadCount = useMemo(() => {
    const raw = Array.isArray(mergedItems) ? mergedItems : [];
    return raw.filter((it) => !readIds.includes(it.id)).length;
  }, [mergedItems, readIds]);

  const markRead = (id: string) => {
    if (readIds.includes(id)) return;
    const next = [...readIds, id];
    setReadIds(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const markAllRead = () => {
    const allIds = (Array.isArray(mergedItems) ? mergedItems : []).map((i) => i.id);
    const next = Array.from(new Set([...readIds, ...allIds]));
    setReadIds(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal">
            Notification Center
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1 inline-flex items-center gap-1.5">
            {/* <Clock className="w-3.5 h-3.5 text-[#0a3922]" /> */}
            <span>
              All appointment reminders, announcements, and platform notices from the last{' '}
              {retentionDays} days.
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="px-4 py-2 rounded-full bg-[#e1f4df] text-[#0f3e17] border border-[#b1dbb8] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark All Read ({unreadCount})</span>
            </button>
          )}
          <Link
            href="/settings"
            className="px-4 py-2 rounded-full border border-neutral-200 bg-white text-xs font-semibold text-[#080331] hover:bg-[#f8f3eb]"
          >
            <Settings className="w-3.5 h-3.5" />
            {/* Preferences */}
          </Link>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-2xl border border-neutral-200">
          {(
            [
              { id: 'ALL', label: 'All' },
              { id: 'UNREAD', label: `Unread (${unreadCount})` },
              // { id: 'REMINDERS', label: 'Appointments & Reminders' },
              // { id: 'ANNOUNCEMENTS', label: 'Alerts & Announcements' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                filterTab === t.id
                  ? 'bg-[#0a3922] text-white'
                  : 'text-[#747679] hover:text-[#080331]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative md:w-64">
          <Search className="w-3.5 h-3.5 text-[#747679] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notifications..."
            className="w-full text-xs border border-neutral-200 rounded-xl pl-9 pr-3 py-2.5 bg-white focus:outline-none focus:border-[#0a3922]"
          />
        </div>
      </div>

      {isLoading ? (
        <WarmSkeleton variant="cards" count={3} />
      ) : items.length === 0 ? (
        <EmptyStateCard
          icon={<Bell className="w-6 h-6" />}
          title="No matching notifications"
          description="Communications older than 30 days are automatically purged. New appointment reminders and platform alerts will appear here."
          actionLabel={backLabel}
          actionHref={backHref}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-[#efeeeb] divide-y divide-[#efeeeb] overflow-hidden">
          {items.map((item) => {
            const isUnread = !readIds.includes(item.id);
            const badgeClass =
              item.category === 'ALERT'
                ? 'bg-[#ffede8] text-[#ff643b]'
                : item.category === 'REMINDER'
                ? 'bg-[#e1f4df] text-[#0f3e17]'
                : 'bg-[#ebf0f8] text-[#4865ff]';

            const Icon =
              item.category === 'ALERT'
                ? AlertTriangle
                : item.category === 'REMINDER'
                ? Calendar
                : Megaphone;

            return (
              <div
                key={item.id}
                onClick={() => markRead(item.id)}
                className={`p-5 space-y-2 transition ${
                  isUnread ? 'bg-[#f8f3eb]/45' : 'bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${badgeClass}`}
                    >
                      {/* <Icon className="w-3 h-3" /> */}
                      <span>{item.category}</span>
                    </span>
                    {isUnread && (
                      <span className="w-2 h-2 rounded-full bg-[#ff643b]" aria-label="Unread" />
                    )}
                  </div>
                  <span className="text-[11px] text-[#747679]">
                    {new Date(item.timestamp).toLocaleString()}
                  </span>
                </div>

                <h2 className="text-sm font-semibold text-[#080331]">{item.title}</h2>
                <p className="text-xs text-[#5a5c63] leading-relaxed">{item.message}</p>

                {item.href && (
                  <Link
                    href={item.href}
                    onClick={() => markRead(item.id)}
                    className="inline-block pt-1 text-xs font-semibold text-[#4865ff] hover:underline"
                  >
                    {item.ctaLabel || 'View Details'} &rarr;
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
