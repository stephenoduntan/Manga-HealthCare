'use client';

import React, { useState } from 'react';
import { WarmSkeleton, EmptyStateCard } from '@manga/design-system';
import {
  Megaphone,
  Send,
  Bell,
  AlertTriangle,
  Info,
  Mail,
  Trash2,
  Power,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  useAdminCommunications,
  useAdminCreateCommunication,
  useAdminUpdateCommunication,
  useAdminDeleteCommunication,
} from '@/hooks/use-admin-queries';

const AUDIENCE_FILTERS = [
  { key: 'ALL_FILTER', label: 'All Broadcasts' },
  { key: 'ALL', label: 'All Users' },
  { key: 'PATIENT', label: 'Patients Only' },
  { key: 'DOCTOR', label: 'Doctors & Locums' },
  { key: 'PARTNER', label: 'Partners Only' },
] as const;

export default function AdminCommunicationsPage() {
  const [audienceFilter, setAudienceFilter] = useState<string>('ALL_FILTER');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  // Composer state
  const [commType, setCommType] = useState<'ANNOUNCEMENT' | 'ALERT' | 'NOTIFICATION'>(
    'ANNOUNCEMENT',
  );
  const [audience, setAudience] = useState<'ALL' | 'PATIENT' | 'DOCTOR' | 'PARTNER'>('ALL');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const { data: items = [], isLoading, error, refetch } = useAdminCommunications(
    audienceFilter,
    typeFilter,
  );
  const createMutation = useAdminCreateCommunication();
  const updateMutation = useAdminUpdateCommunication();
  const deleteMutation = useAdminDeleteCommunication();

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setFeedback(null);

    try {
      const res: any = await createMutation.mutateAsync({
        title: title.trim(),
        message: message.trim(),
        type: commType,
        target_audience: audience,
        send_email: sendEmail,
        is_active: true,
      });
      setFeedback({
        type: 'success',
        message: res?.message || 'Platform communication published successfully.',
      });
      setTitle('');
      setMessage('');
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to publish platform communication.',
      });
    }
  };

  const handleToggleActive = async (item: any) => {
    setFeedback(null);
    try {
      await updateMutation.mutateAsync({ id: item.id, is_active: !item.is_active });
      setFeedback({
        type: 'success',
        message: `"${item.title}" ${!item.is_active ? 'activated' : 'archived'}.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to update communication status.',
      });
    }
  };

  const handleDelete = async (item: any) => {
    setFeedback(null);
    try {
      await deleteMutation.mutateAsync(item.id);
      setFeedback({
        type: 'success',
        message: `Removed broadcast "${item.title}".`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to delete communication.',
      });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-2">
        <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          Broadcasts, Alerts &amp; Notices
        </span>
        <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
          Platform Communications Center
        </h1>
        <p className="text-xs sm:text-sm text-[#747679]">
          Publish operational announcements, urgent system alerts, or targeted notices to a specific user portal (Patients, Doctors, Partners) or the entire platform.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="font-medium">{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Broadcast Composer */}
        <form
          onSubmit={handlePublish}
          className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 border border-[#efeeeb] shadow-xs space-y-4 text-xs"
        >
          <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
            <Megaphone className="w-4 h-4 text-[#0a3922]" />
            <h2 className="font-serif text-xl text-[#080331] font-normal">
              Compose New Communication
            </h2>
          </div>

          <div>
            <label className="block font-semibold text-[#080331] mb-1.5">
              Communication Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['ANNOUNCEMENT', 'ALERT', 'NOTIFICATION'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setCommType(t)}
                  className={`py-2 px-2 rounded-xl border font-semibold transition flex items-center justify-center gap-1 ${
                    commType === t
                      ? 'bg-[#0a3922] text-white border-[#0a3922]'
                      : 'bg-[#f8f3eb]/50 text-[#080331] border-neutral-200'
                  }`}
                >
                  {t === 'ALERT' ? (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  ) : t === 'NOTIFICATION' ? (
                    <Bell className="w-3.5 h-3.5" />
                  ) : (
                    <Info className="w-3.5 h-3.5" />
                  )}
                  <span className="text-[10px]">{t}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#080331] mb-1.5">
              Target Audience
            </label>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as any)}
              className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-white font-semibold"
            >
              <option value="ALL">All Platform Users (Patients, Doctors &amp; Partners)</option>
              <option value="PATIENT">Patients Portal Only</option>
              <option value="DOCTOR">Doctors, Therapists &amp; Locums Only</option>
              <option value="PARTNER">Partner Pharmacies &amp; Diagnostic Labs Only</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#080331] mb-1">
              Headline / Subject *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Scheduled Telehealth Maintenance / New Biweekly Payout Window"
              className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#080331] mb-1">Message Body *</label>
            <textarea
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the full announcement, alert, or operational instructions..."
              className="w-full border border-neutral-200 rounded-2xl p-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[#080331] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(e) => setSendEmail(e.target.checked)}
              className="accent-[#0a3922]"
            />
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Mail className="w-3.5 h-3.5 text-[#4865ff]" />
              Also email this broadcast via Resend to matching active users
            </span>
          </label>

          <button
            type="submit"
            disabled={createMutation.isPending}
            className="w-full bg-[#0a3922] text-white py-3 rounded-full font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 hover:bg-[#0f3e17] transition disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5 text-[#e1f4df]" />
            <span>{createMutation.isPending ? 'Broadcasting...' : 'Publish Broadcast'}</span>
          </button>
        </form>

        {/* Published Broadcasts List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-3xl p-4 border border-[#efeeeb] shadow-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {AUDIENCE_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setAudienceFilter(f.key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                    audienceFilter === f.key
                      ? 'bg-[#0a3922] text-white border-[#0a3922]'
                      : 'bg-[#f8f3eb]/60 text-[#080331] border-neutral-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="text-xs border border-neutral-200 rounded-xl px-2.5 py-1.5 bg-white font-semibold"
            >
              <option value="ALL">All Types</option>
              <option value="ANNOUNCEMENT">Announcement</option>
              <option value="ALERT">Alert</option>
              <option value="NOTIFICATION">Notification</option>
            </select>
          </div>

          {isLoading ? (
            <WarmSkeleton variant="cards" count={3} />
          ) : error ? (
            <EmptyStateCard
              title="Unable to load platform communications"
              description={(error as Error).message}
              actionLabel="Retry"
              onAction={() => void refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyStateCard
              title="No broadcasts published yet"
              description="Use the composer on the left to share an announcement, alert, or notification with one user type or all users."
            />
          ) : (
            <div className="space-y-3">
              {items.map((item: any) => (
                <div
                  key={item.id}
                  className={`bg-white rounded-3xl p-5 border shadow-xs space-y-3 transition ${
                    item.is_active ? 'border-[#efeeeb]' : 'border-neutral-200 opacity-65'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full ${
                            item.type === 'ALERT'
                              ? 'bg-[#ffede8] text-[#ff643b]'
                              : item.type === 'NOTIFICATION'
                              ? 'bg-[#ebf0f8] text-[#4865ff]'
                              : 'bg-[#e1f4df] text-[#0f3e17]'
                          }`}
                        >
                          {item.type}
                        </span>
                        <span className="text-[10px] font-mono font-bold bg-[#f8f3eb] text-[#080331] px-2 py-0.5 rounded border border-neutral-200">
                          Audience: {item.target_audience}
                        </span>
                        <span className="text-[10px] font-mono text-[#747679]">
                          • {item.delivered_count || 0} recipient(s)
                        </span>
                      </div>
                      <h3 className="font-serif text-lg text-[#080331] font-normal">
                        {item.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 text-xs">
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(item)}
                        className={`px-3 py-1 rounded-full font-semibold inline-flex items-center gap-1 ${
                          item.is_active
                            ? 'bg-[#e1f4df] text-[#0f3e17]'
                            : 'bg-neutral-200 text-neutral-600'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        <span>{item.is_active ? 'Active' : 'Archived'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item)}
                        title="Delete communication"
                        className="p-1.5 rounded-full text-[#ff643b] hover:bg-[#ffede8] transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-[#222326] whitespace-pre-line leading-relaxed">
                    {item.message}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-[#747679] pt-1 border-t border-neutral-100">
                    <span>
                      {item.send_email ? 'Dispatched via Portal & Email' : 'Portal Broadcast'}
                    </span>
                    <span className="font-mono">
                      {item.created_at ? new Date(item.created_at).toLocaleString() : '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
