'use client';

import React, { useMemo, useState } from 'react';
import { WarmSkeleton, EmptyStateCard } from '@manga/design-system';
import {
  Inbox,
  Search,
  RefreshCw,
  Mail,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import {
  useAdminSupportTickets,
  useAdminReplySupportTicket,
} from '@/hooks/use-admin-queries';

const STATUS_PILLS = ['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'] as const;

export default function AdminSupportInboxPage() {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const [replyMessage, setReplyMessage] = useState('');
  const [replyStatus, setReplyStatus] = useState<'IN_PROGRESS' | 'RESOLVED'>('RESOLVED');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const { data: tickets = [], isLoading, isFetching, error, refetch } = useAdminSupportTickets(
    statusFilter,
    searchInput,
  );
  const replyMutation = useAdminReplySupportTicket();

  const selectedTicket = useMemo(() => {
    if (!Array.isArray(tickets) || tickets.length === 0) return null;
    if (selectedTicketId) {
      return tickets.find((t: any) => t.id === selectedTicketId) || tickets[0];
    }
    return tickets[0];
  }, [tickets, selectedTicketId]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;
    setFeedback(null);

    try {
      const res: any = await replyMutation.mutateAsync({
        ticketId: selectedTicket.id,
        message: replyMessage.trim(),
        status: replyStatus,
      });
      setFeedback({
        type: 'success',
        message: res?.message || 'Feedback sent to user email.',
      });
      setReplyMessage('');
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to send support ticket response.',
      });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Cross-Portal Support Desk
          </span>
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Support &amp; Help Request Inbox
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Review support tickets submitted from Patient, Doctor, and Partner portals and email resolution feedback directly.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#efeeeb] bg-[#f8f3eb] text-xs font-semibold text-[#080331] hover:bg-neutral-200 transition shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>{isFetching ? 'Syncing...' : 'Refresh Inbox'}</span>
        </button>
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

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-3xl p-5 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {STATUS_PILLS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                statusFilter === st
                  ? 'bg-[#0a3922] text-white border-[#0a3922]'
                  : 'bg-[#f8f3eb]/60 text-[#080331] border-neutral-200 hover:bg-[#f8f3eb]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search tickets, user ID, email..."
            className="w-full text-xs border border-neutral-200 rounded-xl pl-10 pr-3 py-2 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
          />
        </div>
      </div>

      {isLoading ? (
        <WarmSkeleton variant="cards" count={3} />
      ) : error ? (
        <EmptyStateCard
          title="Unable to load support tickets"
          description={(error as Error).message}
          actionLabel="Retry"
          onAction={() => void refetch()}
        />
      ) : tickets.length === 0 ? (
        <EmptyStateCard
          title="No support tickets in this queue"
          description="Support requests submitted by Patients, Doctors, or Partners will appear here automatically."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Ticket List */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#efeeeb] shadow-xs divide-y divide-[#efeeeb] overflow-hidden">
            {tickets.map((t: any) => {
              const active = selectedTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSelectedTicketId(t.id);
                    setReplyMessage('');
                  }}
                  className={`w-full text-left p-4 space-y-1.5 transition ${
                    active ? 'bg-[#f8f3eb]' : 'hover:bg-[#f8f3eb]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold bg-white px-2 py-0.5 rounded border border-neutral-200 text-[#080331]">
                      {t.portal_role} • {t.category}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        t.status === 'RESOLVED'
                          ? 'bg-[#e1f4df] text-[#0f3e17]'
                          : t.status === 'IN_PROGRESS'
                          ? 'bg-[#ebf0f8] text-[#4865ff]'
                          : 'bg-[#ffede8] text-[#ff643b]'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#080331] truncate">{t.subject}</p>
                  <p className="text-[11px] text-[#747679] truncate">
                    {t.user?.name || 'User'} ({t.user?.public_id || '—'}) •{' '}
                    {new Date(t.created_at).toLocaleDateString()}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Ticket Detail & Reply Panel */}
          {selectedTicket && (
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#4865ff] font-semibold">
                    Ticket #{selectedTicket.id.slice(0, 8).toUpperCase()} • {selectedTicket.category}
                  </span>
                  <h2 className="font-serif text-2xl text-[#080331] font-normal">
                    {selectedTicket.subject}
                  </h2>
                  <p className="text-xs text-[#747679]">
                    From <strong>{selectedTicket.user?.name || 'Member'}</strong> (
                    <span className="font-mono">{selectedTicket.user?.public_id || '—'}</span> •{' '}
                    {selectedTicket.portal_role}) •{' '}
                    {selectedTicket.user?.email || 'No email on file'}
                  </p>
                </div>

                <span className="text-xs font-mono text-[#747679] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(selectedTicket.created_at).toLocaleString()}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#f8f3eb]/70 border border-[#efeeeb] text-xs text-[#222326] whitespace-pre-line leading-relaxed">
                {selectedTicket.message}
              </div>

              {selectedTicket.admin_reply && (
                <div className="p-4 rounded-2xl bg-[#e1f4df]/70 border border-[#b1dbb8] space-y-1 text-xs">
                  <strong className="text-[#0f3e17] block">
                    Latest Admin Feedback Sent
                    {selectedTicket.replied_at
                      ? ` (${new Date(selectedTicket.replied_at).toLocaleString()})`
                      : ''}
                    :
                  </strong>
                  <p className="text-[#222326] whitespace-pre-line">{selectedTicket.admin_reply}</p>
                </div>
              )}

              <form onSubmit={handleSendReply} className="space-y-3 pt-2 border-t border-neutral-100 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-semibold text-[#080331] inline-flex items-center gap-1.5">
                    <Inbox className="w-4 h-4 text-[#0a3922]" />
                    <span>Respond to User Email</span>
                  </label>
                  <select
                    value={replyStatus}
                    onChange={(e) => setReplyStatus(e.target.value as 'IN_PROGRESS' | 'RESOLVED')}
                    className="border border-neutral-200 rounded-xl px-3 py-1.5 bg-white font-semibold"
                  >
                    <option value="IN_PROGRESS">Mark In Progress</option>
                    <option value="RESOLVED">Mark Resolved</option>
                  </select>
                </div>

                <textarea
                  rows={4}
                  required
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder={`Write feedback for ${selectedTicket.user?.name || 'the user'}... This will be emailed to ${selectedTicket.user?.email || 'their account email'}.`}
                  className="w-full border border-neutral-200 rounded-2xl p-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={replyMutation.isPending}
                    className="bg-[#0a3922] text-white px-6 py-2.5 rounded-full font-semibold inline-flex items-center gap-2 hover:bg-[#0f3e17] transition disabled:opacity-50"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#e1f4df]" />
                    <span>
                      {replyMutation.isPending ? 'Sending Reply...' : 'Send Email Response'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
