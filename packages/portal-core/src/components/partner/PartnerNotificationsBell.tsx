'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, Megaphone, AlertTriangle, CheckCheck, ShieldCheck, X } from 'lucide-react';
import {
  usePartnerProfile,
  usePlatformAnnouncements,
} from '@manga/portal-core/hooks/use-portal-queries';

interface PartnerCommItem {
  id: string;
  category: 'ALERT' | 'ANNOUNCEMENT' | 'NOTIFICATION';
  title: string;
  message: string;
  timestamp: string;
  href?: string;
  ctaLabel?: string;
}

const READ_IDS_STORAGE_KEY = 'manga_partner_read_comms_v1';

export function PartnerNotificationsBell({ enabled = true }: { enabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: announcements = [] } = usePlatformAnnouncements(enabled);
  const { data: partnerProfile } = usePartnerProfile(enabled);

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

  const items = useMemo<PartnerCommItem[]>(() => {
    const list: PartnerCommItem[] = [];

    if (Array.isArray(announcements)) {
      for (const a of announcements) {
        const rawType = String(a?.type || 'ANNOUNCEMENT').toUpperCase();
        const category: PartnerCommItem['category'] =
          rawType === 'ALERT'
            ? 'ALERT'
            : rawType === 'NOTIFICATION'
            ? 'NOTIFICATION'
            : 'ANNOUNCEMENT';
        list.push({
          id: `ann-${a.id}`,
          category,
          title: a.title || 'Operations Notice',
          message: a.message || '',
          timestamp: a.created_at || new Date().toISOString(),
        });
      }
    }

    const verStatus = partnerProfile?.verification_status || 'PENDING';
    const isComplete = Boolean(partnerProfile?.partner_profile?.profile_completed);

    if (verStatus === 'PENDING') {
      list.push({
        id: `partner-ver-pending-${partnerProfile?.id || 'me'}`,
        category: 'NOTIFICATION',
        title: 'Facility Accreditation Pending Admin Vetting',
        message: isComplete
          ? 'Your facility details and license documents have been submitted to Admin Ops for review.'
          : 'Complete all partner onboarding sections (Facility Info, License, Schedule & Consent) to submit for Admin vetting.',
        timestamp: partnerProfile?.partner_profile?.updated_at || new Date().toISOString(),
        href: '/partner/onboarding',
        ctaLabel: isComplete ? 'Review Submitted Profile' : 'Complete Onboarding',
      });
    } else if (verStatus === 'REJECTED') {
      list.push({
        id: `partner-ver-rejected-${partnerProfile?.id || 'me'}`,
        category: 'ALERT',
        title: 'Facility Accreditation Requires Attention',
        message:
          partnerProfile?.partner_profile?.rejection_reason ||
          'Operations requested clarification on your facility license or details. Please update and re-submit.',
        timestamp: new Date().toISOString(),
        href: '/partner/onboarding',
        ctaLabel: 'Update Credentials',
      });
    }

    return list.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  }, [announcements, partnerProfile]);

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
        aria-label="Partner Notifications and Communications"
        aria-expanded={open}
        title="View platform announcements and accreditation alerts"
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
          aria-label="Partner Communications Overlay"
          className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-11 z-50 w-[calc(100vw-24px)] sm:w-96 rounded-2xl bg-[var(--surface-paper)] border border-[var(--border-mist)] shadow-2xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[var(--border-mist)] flex items-center justify-between bg-[var(--surface-canvas)]/60">
            <div>
              <strong className="text-xs font-semibold text-[var(--ink-deep)] block">
                Partner Communications
              </strong>
              <span className="text-[10px] text-[var(--ink-body-gray)]">
                Platform notices, accreditation updates, and network alerts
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
                <ShieldCheck className="w-5 h-5 text-[#0a3922] mx-auto opacity-70" />
                <p className="text-xs font-medium text-[var(--ink-deep)]">
                  All caught up
                </p>
                <p className="text-[11px] text-[var(--ink-body-gray)]">
                  Operations announcements and accreditation alerts will appear here.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const isUnread = !readIds.includes(item.id);
                const badgeClass =
                  item.category === 'ALERT'
                    ? 'bg-[#ffede8] text-[#ff643b]'
                    : item.category === 'NOTIFICATION'
                    ? 'bg-[#e1f4df] text-[#0f3e17]'
                    : 'bg-[#ebf0f8] text-[#4865ff]';

                const Icon =
                  item.category === 'ALERT' ? AlertTriangle : Megaphone;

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
              href="/partner/settings"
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
