'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Lock,
  Search,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { adminApiFetch } from '@/lib/api-client';

interface EmergencyRedirectRow {
  id: string;
  timestamp: string;
  patientLabel: string;
  symptomsFlagged: string[];
  actionTaken: string;
  notes: string;
}

interface AuditLogRow {
  id: string;
  timestamp: string;
  actorLabel: string;
  actorRole: string;
  action: string;
  targetRecord: string;
}

export default function AdminRedirectsLogPage() {
  const [activeTab, setActiveTab] = useState<'REDIRECTS' | 'NDPR_AUDIT'>('REDIRECTS');
  const [filterQuery, setFilterQuery] = useState('');
  const [redirectLogs, setRedirectLogs] = useState<EmergencyRedirectRow[]>([]);
  const [ndprLogs, setNdprLogs] = useState<AuditLogRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadCompliance = useCallback(async () => {
    setIsLoading(true);
    const [redirectsRes, auditRes] = await Promise.all([
      adminApiFetch<any[]>('/api/v1/admin/compliance/emergency-redirects'),
      adminApiFetch<any[]>('/api/v1/admin/compliance/audit-trail?limit=100'),
    ]);
    setIsLoading(false);

    if (!redirectsRes.ok && !auditRes.ok) {
      setErrorMessage(
        redirectsRes.errorMessage || auditRes.errorMessage || 'Failed to load compliance logs.',
      );
      return;
    }

    setErrorMessage(null);

    const redirectItems = Array.isArray(redirectsRes.data) ? redirectsRes.data : [];
    setRedirectLogs(
      redirectItems.map((item: any) => ({
        id: item.id || 'ERL-LIVE',
        timestamp: item.timestamp
          ? new Date(item.timestamp).toLocaleString()
          : item.created_at
          ? new Date(item.created_at).toLocaleString()
          : 'Recent',
        patientLabel: item.patient?.public_id
          ? `${item.patient.public_id}${item.patient.name ? ` (${item.patient.name})` : ''}`
          : item.raw_patient_id || item.patient_id || 'PATIENT',
        symptomsFlagged: Array.isArray(item.symptoms_flagged)
          ? item.symptoms_flagged
          : ['EMERGENCY_RED_FLAG'],
        actionTaken: item.action_taken || 'REDIRECTED_TO_EMERGENCY_AMBULANCE_112',
        notes: [
          item.ambiguous_input ? `Complaint: ${item.ambiguous_input}` : null,
          item.clarification_response ? `Clarification: ${item.clarification_response}` : null,
        ]
          .filter(Boolean)
          .join(' • ') || 'Emergency triage safety gate enforced.',
      })),
    );

    const auditItems = Array.isArray(auditRes.data) ? auditRes.data : [];
    setNdprLogs(
      auditItems.map((item: any) => ({
        id: item.id || 'AUD-LIVE',
        timestamp: item.timestamp ? new Date(item.timestamp).toLocaleString() : 'Recent',
        actorLabel: item.user?.public_id
          ? `${item.user.public_id}${item.user.name ? ` (${item.user.name})` : ''}`
          : item.user_id || 'SYSTEM',
        actorRole: item.user?.role || 'SYSTEM',
        action: item.action || 'AUDIT_EVENT',
        targetRecord: item.target_record || 'Clinical Record',
      })),
    );
  }, []);

  useEffect(() => {
    void loadCompliance();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadCompliance();
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [loadCompliance]);

  const handleExportCsv = () => {
    const rows =
      activeTab === 'REDIRECTS'
        ? [
            ['id', 'timestamp', 'patient', 'symptoms_flagged', 'action_taken', 'notes'],
            ...redirectLogs.map((r) => [
              r.id,
              r.timestamp,
              r.patientLabel,
              r.symptomsFlagged.join('; '),
              r.actionTaken,
              r.notes,
            ]),
          ]
        : [
            ['id', 'timestamp', 'actor', 'role', 'action', 'target_record'],
            ...ndprLogs.map((l) => [
              l.id,
              l.timestamp,
              l.actorLabel,
              l.actorRole,
              l.action,
              l.targetRecord,
            ]),
          ];

    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      activeTab === 'REDIRECTS'
        ? `manga-emergency-redirects-${new Date().toISOString().slice(0, 10)}.csv`
        : `manga-ndpr-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const q = filterQuery.trim().toLowerCase();
  const filteredRedirects = redirectLogs.filter(
    (r) =>
      !q ||
      r.id.toLowerCase().includes(q) ||
      r.patientLabel.toLowerCase().includes(q) ||
      r.symptomsFlagged.join(' ').toLowerCase().includes(q),
  );
  const filteredAudit = ndprLogs.filter(
    (l) =>
      !q ||
      l.id.toLowerCase().includes(q) ||
      l.actorLabel.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.targetRecord.toLowerCase().includes(q),
  );

  const canExport =
    activeTab === 'REDIRECTS' ? filteredRedirects.length > 0 : filteredAudit.length > 0;

  return (
    <div className="w-full space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            PRD Section 1.0 &amp; Section 6.0 Compliance Logs
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
            Emergency Divert &amp; NDPR Audit Ledgers
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Live database trail documenting emergency triage halts and NDPR access events across all portals.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadCompliance()}
            className="bg-white border border-neutral-200 text-[#080331] px-4 py-2.5 rounded-full text-xs font-semibold hover:bg-[#f8f3eb] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={!canExport}
            onClick={handleExportCsv}
            className="bg-[#0a3922] text-white px-4 py-2.5 rounded-full text-xs font-semibold hover:bg-[#0f3e17] transition disabled:opacity-40"
          >
            Export Live CSV
          </button>
          <a
            href={`${process.env.NEXT_PUBLIC_MARKETING_ORIGIN || 'http://localhost:3000'}/legal/ndpr-privacy`}
            className="bg-white text-[#4865ff] border border-[#4865ff]/30 px-4 py-2.5 rounded-full text-xs font-semibold hover:bg-[#ebf0f8] transition"
          >
            legal.mangahealthcare.com →
          </a>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Tab Selector + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-neutral-200 shadow-xs w-full sm:w-auto sm:min-w-[360px]">
          <button
            type="button"
            onClick={() => setActiveTab('REDIRECTS')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider transition ${
              activeTab === 'REDIRECTS'
                ? 'bg-[#ff643b] text-white shadow-xs'
                : 'text-[#747679] hover:bg-neutral-50'
            }`}
          >
            Emergency Redirects ({redirectLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('NDPR_AUDIT')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider transition ${
              activeTab === 'NDPR_AUDIT'
                ? 'bg-[#0a3922] text-white shadow-xs'
                : 'text-[#747679] hover:bg-neutral-50'
            }`}
          >
            NDPR Audit Log ({ndprLogs.length})
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter by ID, user, action, or red flag..."
            className="w-full text-xs border border-neutral-200 rounded-full pl-9 pr-4 py-2.5 bg-white"
          />
        </div>
      </div>

      {/* TAB 1: Emergency Redirect Log */}
      {activeTab === 'REDIRECTS' && (
        <div className="bg-[#ffede8] rounded-3xl p-6 sm:p-8 border border-[#ff643b]/20 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#ff643b]/20">
            <div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#ff643b]" />
                <h2 className="font-serif text-2xl text-[#080331] font-normal">
                  Halted Booking Events (<code className="font-mono text-base">emergency_redirect_log</code>)
                </h2>
              </div>
              <p className="text-xs text-[#222326] mt-0.5">
                Every acute emergency triage event halted by the safety gate is logged here.
              </p>
            </div>
            <span className="text-xs font-mono font-semibold bg-white text-[#ff643b] px-3 py-1 rounded-full border border-[#ff643b]/30">
              {filteredRedirects.length} Event(s)
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-[#ff643b]/20 overflow-x-auto shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8f3eb] text-[#747679] font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3.5">Log ID / Timestamp</th>
                  <th className="p-3.5">Patient</th>
                  <th className="p-3.5">Symptoms Flagged</th>
                  <th className="p-3.5">Action Taken</th>
                  <th className="p-3.5">Clinical Case Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-[#222326]">
                {filteredRedirects.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-xs text-[#747679]">
                      {isLoading
                        ? 'Loading emergency redirect logs...'
                        : 'No emergency triage redirect events have been recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  filteredRedirects.map((log) => (
                    <tr key={log.id} className="hover:bg-[#ffede8]/30 transition">
                      <td className="p-3.5 font-mono text-[#080331]">
                        <strong>{log.id.slice(0, 12)}</strong>
                        <span className="block text-[10px] text-[#747679] font-normal">
                          {log.timestamp}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono font-bold text-[#080331]">
                        {log.patientLabel}
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1">
                          {log.symptomsFlagged.map((sym) => (
                            <span
                              key={sym}
                              className="bg-[#ffede8] text-[#ff643b] font-semibold text-[10px] px-2 py-0.5 rounded-full"
                            >
                              {sym}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-3.5 font-semibold text-[#0a3922]">{log.actionTaken}</td>
                      <td className="p-3.5 text-[#747679] max-w-xs">{log.notes}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: NDPR Access Audit Log */}
      {activeTab === 'NDPR_AUDIT' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
            <div>
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-[#4865ff]" />
                <h2 className="font-serif text-2xl text-[#080331] font-normal">
                  Immutable Data Access Log (<code className="font-mono text-base">audit_log</code>)
                </h2>
              </div>
              <p className="text-xs text-[#747679] mt-0.5">
                Live reads, writes, OTP authentications, and governance actions captured across the platform.
              </p>
            </div>
            <span className="text-xs font-mono font-semibold bg-[#ebf0f8] text-[#4865ff] px-3 py-1 rounded-full">
              {filteredAudit.length} Record(s)
            </span>
          </div>

          <div className="border border-neutral-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#ebf0f8] text-[#080331] font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3.5">Audit ID</th>
                  <th className="p-3.5">Timestamp</th>
                  <th className="p-3.5">Actor Identity</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Action Executed</th>
                  <th className="p-3.5">Target Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-[#222326]">
                {filteredAudit.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-xs text-[#747679]">
                      {isLoading
                        ? 'Loading NDPR audit entries...'
                        : 'No audit log entries recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  filteredAudit.map((log) => (
                    <tr key={log.id} className="hover:bg-[#f8f3eb]/40 transition">
                      <td className="p-3.5 font-mono font-semibold text-[#080331]">
                        {log.id.slice(0, 12)}
                      </td>
                      <td className="p-3.5 font-mono text-[#747679]">{log.timestamp}</td>
                      <td className="p-3.5 font-medium">{log.actorLabel}</td>
                      <td className="p-3.5 font-mono text-[11px]">{log.actorRole}</td>
                      <td className="p-3.5">
                        <span className="font-mono text-[10px] bg-[#e1f4df] text-[#0f3e17] px-2 py-0.5 rounded font-semibold">
                          {log.action}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-[11px] text-[#080331]">
                        {log.targetRecord}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
