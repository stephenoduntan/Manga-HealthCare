'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, Calendar, Megaphone, AlertTriangle, CheckCheck, X } from 'lucide-react';
import {
  usePatientDashboard,
  usePlatformAnnouncements,
} from '@/hooks/use-portal-queries';

interface PatientCommItem {
  id: string;
  category: 'ALERT' | 'ANNOUNCEMENT' | 'NOTIFICATION' | 'REMINDER';
  title: string;
  message: string;
  timestamp: string;
  href?: string;
  ctaLabel?: string;
}

const READ_IDS_STORAGE_KEY = 'manga_patient_read_comms_v1';

export function PatientNotificationsBell({ enabled = true }: { enabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: announcements = [] } = usePlatformAnnouncements(enabled);
  const { data: dashboard } = usePatientDashboard(enabled);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(READ_IDS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setReadIds(parsed.map(String));
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [open]);

  const items = useMemo<PatientCommItem[]>(() => {
    const list: PatientCommItem[] = [];

    if (Array.isArray(announcements)) {
      for (const a of announcements) {
        const rawType = String(a?.type || 'ANNOUNCEMENT').toUpperCase();
        const category: PatientCommItem['category'] =
          rawType === 'ALERT'
            ? 'ALERT'
            : rawType === 'NOTIFICATION'
            ? 'NOTIFICATION'
            : 'ANNOUNCEMENT';
        list.push({
          id: `ann-${a.id}`,
          category,
          title: a.title || 'Platform Notice',
          message: a.message || '',
          timestamp: a.created_at || new Date().toISOString(),
        });
      }
    }

    const reminders = Array.isArray(dashboard?.followup_reminders)
      ? dashboard.followup_reminders
      : [];
    for (const r of reminders) {
      list.push({
        id: `rem-${r.id || r.consultation_id || r.title}`,
        category: 'REMINDER',
        title: r.title || 'Clinical Follow-Up Reminder',
        message:
          r.message ||
          `You have an active follow-up eligibility window${
            r.doctor_name ? ` with ${r.doctor_name}` : ''
          }.`,
        timestamp: r.due_at || r.created_at || new Date().toISOString(),
        href: '/patient/book',
        ctaLabel: 'Book Follow-Up',
      });
    }

    const upcoming = Array.isArray(dashboard?.upcoming_bookings)
      ? dashboard.upcoming_bookings
      : [];
    for (const b of upcoming) {
      list.push({
        id: `bkg-${b.id}`,
        category: 'REMINDER',
        title: `Upcoming Consultation (${b.status})`,
        message: b.doctor
          ? `Session with ${b.doctor.name} (${b.doctor.public_id})`
          : 'You are in the Instant Consultation Lobby Queue.',
        timestamp: b.slot?.start_time || b.created_at || new Date().toISOString(),
        href: `/patient/consultation/${encodeURIComponent(b.consultation?.id || b.id)}`,
        ctaLabel: 'Open Room',
      });
    }

    return list.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  }, [announcements, dashboard]);

  const unreadCount = useMemo(
    () => items.filter((item) => !readIds.includes(item.id)).length,
    [items, readIds],
  );

  const markAllRead = () => {
    const nextIds = Array.from(new Set([...readIds, ...items.map((i) => i.id)]));
    setReadIds(nextIds);
    try {
      window.localStorage.setItem(READ_IDS_STORAGE_KEY, JSON.stringify(nextIds));
    } catch {
      // ignore
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Platform Notifications and Communications"
        aria-expanded={open}
        title="View announcements, alerts, and personal reminders"
        className="relative w-9 h-9 rounded-full bg-[var(--surface-canvas)] border border-[var(--border-mist)] flex items-center justify-center text-[var(--ink-deep)] hover:border-[#4865ff]/50 transition cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff643b] text-white text-[10px] font-bold flex items-center justify-center leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Communications Overlay"
          className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-11 z-50 w-[calc(100vw-24px)] sm:w-96 rounded-2xl bg-[var(--surface-paper)] border border-[var(--border-mist)] shadow-2xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[var(--border-mist)] flex items-center justify-between bg-[var(--surface-canvas)]/60">
            <div>
              <strong className="text-xs font-semibold text-[var(--ink-deep)] block">
                Notifications &amp; Communications
              </strong>
              <span className="text-[10px] text-[var(--ink-body-gray)]">
                Announcements, alerts, and your clinical reminders
              </span>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-[10px] font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1"
                >
                  <CheckCheck className="w-3 h-3" />
                  <span>Mark read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="w-7 h-7 rounded-full hover:bg-neutral-100 flex items-center justify-center text-[var(--ink-body-gray)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-[var(--border-mist)]">
            {items.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <Bell className="w-5 h-5 text-[var(--ink-body-gray)] mx-auto opacity-60" />
                <p className="text-xs font-medium text-[var(--ink-deep)]">
                  No new communications yet
                </p>
                <p className="text-[11px] text-[var(--ink-body-gray)]">
                  Platform announcements, emergency advisories, and consultation reminders will
                  appear here.
                </p>
              </div>
            ) : (
              items.map((item) => {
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
                    className={`p-4 space-y-1.5 transition ${
                      isUnread ? 'bg-[#f8f3eb]/50' : 'bg-[var(--surface-paper)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${badgeClass}`}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{item.category}</span>
                      </span>
                      <span className="text-[10px] text-[var(--ink-body-gray)]">
                        {new Date(item.timestamp).toLocaleDateString()}
                      </span>
                    </div>

                    <strong className="text-xs text-[var(--ink-deep)] block">
                      {item.title}
                    </strong>
                    <p className="text-[11px] text-[var(--ink-body-gray)] leading-relaxed">
                      {item.message}
                    </p>

                    {item.href && (
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="inline-block pt-0.5 text-[11px] font-semibold text-[#4865ff] hover:underline"
                      >
                        {item.ctaLabel || 'View Details'} &rarr;
                      </Link>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[var(--border-mist)] bg-[var(--surface-canvas)]/40 flex items-center justify-between text-[11px]">
            <span className="text-[var(--ink-body-gray)]">{items.length} item(s)</span>
            <Link
              href="/patient/settings"
              onClick={() => setOpen(false)}
              className="font-semibold text-[#0a3922] hover:underline"
            >
              Notification Settings
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
