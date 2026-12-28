'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  PhoneOff,
  MessageSquare,
  Upload,
  Image as ImageIcon,
  Send,
  ShieldCheck,
  Clock,
  ExternalLink,
  Lock,
  ArrowLeft,
  Calendar,
  CalendarPlus,
  X,
} from 'lucide-react';
import { EmptyStateCard, WarmSkeleton } from '@manga/design-system';
import { authorizedApiFetch, getApiBaseUrl } from '@manga/portal-core/lib/api-client';
import { useConsultationDetail } from '@manga/portal-core/hooks/use-portal-queries';
import { useConsultationRealtime } from '@manga/portal-core/hooks/use-consultation-realtime';
import { ConsultationClosingAlert } from '@manga/portal-core/components/ConsultationClosingAlert';

export default function PatientConsultationRoomPage() {
  const params = useParams();
  const router = useRouter();
  const encounterId = String(params?.id || '');

  const { data: consultation, isLoading, refetch } = useConsultationDetail(encounterId || undefined);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [roomLockMessage, setRoomLockMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const scheduledStartIso = consultation?.booking?.slot?.start_time || null;
  const scheduledStartMs = scheduledStartIso ? new Date(scheduledStartIso).getTime() : null;
  const scheduledEndMs = consultation?.booking?.slot?.end_time
    ? new Date(consultation.booking.slot.end_time).getTime()
    : scheduledStartMs
    ? scheduledStartMs +
      (consultation?.booking?.booking_type === 'THERAPY_MANDATORY_SLOT' ? 45 : 30) * 60_000
    : null;
  const graceDeadlineMs = scheduledEndMs ? scheduledEndMs + 60 * 60_000 : null;
  const isScheduledBooking =
    Boolean(consultation?.booking?.booking_type) &&
    consultation.booking.booking_type !== 'INSTANT_QUEUE';
  const isTimeLocked = Boolean(
    isScheduledBooking && scheduledStartMs && Number.isFinite(scheduledStartMs) && nowMs < scheduledStartMs,
  );
  const attState = consultation?.notes?._attendance || {};
  const isGraceExpired = Boolean(
    isScheduledBooking &&
      graceDeadlineMs &&
      Number.isFinite(graceDeadlineMs) &&
      nowMs > graceDeadlineMs &&
      consultation?.booking?.status !== 'COMPLETED' &&
      (!attState?.patient_joined_at || !attState?.doctor_joined_at),
  );
  const isNoAttendanceBooking =
    consultation?.notes?.attendance_outcome === 'NO_ATTENDANCE' || isGraceExpired;
  const isCancelledBooking =
    consultation?.booking?.status === 'CANCELLED' || isNoAttendanceBooking;

  const { messages: chatMessages, sendMessage } = useConsultationRealtime(
    !isTimeLocked && !isCancelledBooking && !roomLockMessage
      ? consultation?.id || encounterId || undefined
      : undefined,
  );

  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [roomMode, setRoomMode] = useState<'VIDEO' | 'AUDIO' | 'CHAT'>('VIDEO');
  const [callDuration, setCallDuration] = useState(0);
  const [isCallActive, setIsCallActive] = useState(true);
  const [showFollowUpPrompt, setShowFollowUpPrompt] = useState(false);
  const [endReason, setEndReason] = useState<'LEFT' | 'TIME_UP' | 'CONCLUDED'>('LEFT');
  const [roomUrl, setRoomUrl] = useState<string | null>(null);
  const [authenticatedRoomUrl, setAuthenticatedRoomUrl] = useState<string | null>(null);
  const [liveVideo, setLiveVideo] = useState(false);
  const [newInputText, setNewInputText] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!encounterId || isLoading || !consultation) return;
    if (isTimeLocked || isCancelledBooking) return;

    const targetStartId = consultation?.booking_id || consultation?.booking?.id || encounterId;
    void authorizedApiFetch(`/api/v1/consultations/${encodeURIComponent(targetStartId)}/start`, {
      method: 'POST',
      body: JSON.stringify({ mode: consultation?.mode || 'VIDEO' }),
    }).then((res) => {
      if (!res.ok) {
        if (res.status === 403 || res.status === 400) {
          setRoomLockMessage(
            res.errorMessage || 'This consultation room is not available at this time.',
          );
        }
        return;
      }
      setRoomLockMessage(null);
      if (res.data?.session_credentials) {
        const creds = res.data.session_credentials;
        if (creds.room_url) setRoomUrl(creds.room_url);
        if (creds.authenticated_room_url) setAuthenticatedRoomUrl(creds.authenticated_room_url);
        setLiveVideo(Boolean(creds.live_video));
      }
      void refetch();
    });
  }, [encounterId, isLoading, consultation?.id, consultation?.booking_id, isTimeLocked, isCancelledBooking, refetch]);

  // 30-second attendance heartbeat & leave ping
  useEffect(() => {
    const activeId = consultation?.id || encounterId;
    if (!activeId || isLoading || !consultation || isTimeLocked || isCancelledBooking || roomLockMessage) {
      return;
    }
    const interval = setInterval(() => {
      void authorizedApiFetch(`/api/v1/consultations/${encodeURIComponent(activeId)}/heartbeat`, {
        method: 'POST',
      });
    }, 30_000);
    return () => {
      clearInterval(interval);
    };
  }, [consultation?.id, encounterId, isLoading, consultation, isTimeLocked, isCancelledBooking, roomLockMessage]);

  useEffect(() => {
    if (!isCallActive) return;
    const interval = setInterval(() => setCallDuration((prev) => prev + 1), 1000);
    return () => clearInterval(interval);
  }, [isCallActive]);

  // Poll consultation status so if the clinician concludes the call remotely, patient sees the follow-up prompt
  useEffect(() => {
    const activeId = consultation?.id || encounterId;
    if (!activeId || !isCallActive || isTimeLocked || isCancelledBooking || roomLockMessage) {
      return;
    }
    const poll = setInterval(() => {
      void refetch();
    }, 15_000);
    return () => clearInterval(poll);
  }, [
    consultation?.id,
    encounterId,
    isCallActive,
    isTimeLocked,
    isCancelledBooking,
    roomLockMessage,
    refetch,
  ]);

  useEffect(() => {
    if (!consultation || showFollowUpPrompt || isTimeLocked || isCancelledBooking || roomLockMessage) {
      return;
    }
    const isEnded =
      Boolean(consultation.end_time) || consultation.booking?.status === 'COMPLETED';
    if (isEnded && isCallActive) {
      setIsCallActive(false);
      setEndReason('CONCLUDED');
      setShowFollowUpPrompt(true);
    }
  }, [
    consultation,
    isCallActive,
    showFollowUpPrompt,
    isTimeLocked,
    isCancelledBooking,
    roomLockMessage,
  ]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInputText.trim()) return;
    const ok = await sendMessage(newInputText.trim());
    if (ok) setNewInputText('');
  };

  const handlePhotoUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeId = consultation?.id || encounterId;
    if (!activeId || !selectedFile) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append('image', selectedFile);
    const uploadRes = await authorizedApiFetch(
      `/api/v1/consultations/${encodeURIComponent(activeId)}/attachments`,
      { method: 'POST', body: formData },
    );
    if (uploadRes.ok && photoCaption.trim()) {
      await sendMessage(`[Attachment note] ${photoCaption.trim()}`);
    }
    setPhotoCaption('');
    setSelectedFile(null);
    setIsUploading(false);
    void refetch();
  };

  const triggerLeaveAndFollowUp = useCallback(
    (reason: 'LEFT' | 'TIME_UP' | 'CONCLUDED') => {
      const activeId = consultation?.id || encounterId;
      if (activeId) {
        void authorizedApiFetch(`/api/v1/consultations/${encodeURIComponent(activeId)}/leave`, {
          method: 'POST',
        });
      }
      setIsCallActive(false);
      setEndReason(reason);
      setShowFollowUpPrompt(true);
    },
    [consultation?.id, encounterId],
  );

  const handleLeaveRoom = () => {
    triggerLeaveAndFollowUp('LEFT');
  };

  const handleSessionTimeExpired = useCallback(() => {
    triggerLeaveAndFollowUp('TIME_UP');
  }, [triggerLeaveAndFollowUp]);

  const navigateToFollowUpBooking = () => {
    const docId = consultation?.booking?.doctor?.id || consultation?.booking?.doctor_id;
    const docSpecialty = consultation?.booking?.doctor?.doctor_profile?.specialty;
    const qs = new URLSearchParams({ new: '1', followup: '1' });
    if (docId) qs.set('doctorId', String(docId));
    if (docSpecialty) qs.set('specialty', String(docSpecialty));
    router.push(`/book?${qs.toString()}`);
  };

  if (isLoading) {
    return <WarmSkeleton variant="table" count={4} />;
  }

  if (isTimeLocked || isCancelledBooking || roomLockMessage) {
    const attendingDoc = consultation?.booking?.doctor;
    const msLeft = scheduledStartMs ? Math.max(0, scheduledStartMs - nowMs) : 0;
    const minsLeft = Math.ceil(msLeft / 60000);
    const hoursLeft = Math.floor(minsLeft / 60);
    const remMins = minsLeft % 60;
    return (
      <div className="w-full max-w-2xl mx-auto py-8">
        <div className="bg-white rounded-2xl p-8 border border-[#efeeeb] shadow-xs text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#ebf0f8] text-[#4865ff] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-3xl text-[#080331] font-normal">
              {isNoAttendanceBooking
                ? 'Consultation Closed: No Attendance'
                : isCancelledBooking
                ? 'Consultation Cancelled'
                : 'Consultation Room Locked Until Scheduled Time'}
            </h1>
            <p className="text-sm text-[#747679] max-w-md mx-auto">
              {isNoAttendanceBooking
                ? 'The 1-hour grace window after the scheduled end time has elapsed. View the Past Consultations tab for automatic refund or goodwill credit details.'
                : isCancelledBooking
                ? 'This booking was cancelled and the consultation room is closed.'
                : roomLockMessage ||
                  'Scheduled appointments cannot be entered before their booked date and time. Please return when your slot opens.'}
            </p>
          </div>

          {!isCancelledBooking && scheduledStartIso && (
            <div className="p-4 rounded-xl bg-[#f8f3eb] border border-[#efeeeb] space-y-1.5 text-xs">
              <div className="inline-flex items-center gap-1.5 font-semibold text-[#080331]">
                <Calendar className="w-4 h-4 text-[#0a3922]" />
                <span>
                  Booked Window: {new Date(scheduledStartIso).toLocaleString()}
                  {consultation?.booking?.slot?.end_time
                    ? ` – ${new Date(consultation.booking.slot.end_time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : ''}
                </span>
              </div>
              {attendingDoc?.name && (
                <p className="text-[#747679]">
                  Clinician: {attendingDoc.name} ({attendingDoc.public_id || 'DOC'})
                </p>
              )}
              {minsLeft > 0 && (
                <p className="font-mono font-semibold text-[#0a3922]">
                  Opens in {hoursLeft > 0 ? `${hoursLeft}h ${remMins}m` : `${remMins}m`}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push('/book')}
              className="px-6 py-3 rounded-full bg-[#0a3922] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Consultations</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const uploadedPhotos: string[] = Array.isArray(consultation?.uploaded_images)
    ? consultation.uploaded_images
    : [];
  const attendingDoctor = consultation?.booking?.doctor;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className="bg-white rounded-lg p-4 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-[#31ce01]" />
          <div>
            <h1 className="font-serif text-xl text-[#080331] font-normal">
              {attendingDoctor
                ? `Consultation with ${attendingDoctor.name} (${attendingDoctor.public_id})`
                : 'Live Telemedicine Waiting & Consultation Room'}
            </h1>
            <p className="text-xs text-[#747679]">
              Encounter ID: <span className="font-mono">{encounterId.slice(0, 12)}</span> • Mode:{' '}
              {consultation?.mode || 'VIDEO'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ConsultationClosingAlert
            consultation={consultation}
            isActive={isCallActive}
            role="PATIENT"
            onTimeExpired={handleSessionTimeExpired}
          />
          {/* <div className="font-mono text-xs bg-[#e1f4df] text-[#0f3e17] px-3 py-1.5 rounded-full font-bold inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{formatTimer(callDuration)}</span>
          </div> */}
          {/* {authenticatedRoomUrl && (
            <a
              href={authenticatedRoomUrl}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-1.5 rounded-full bg-[#4865ff] text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <span>Open Daily Video</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )} */}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-[#080331] text-white rounded-xl p-6 min-h-[340px] flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#31ce01]" /> End-to-End Encrypted WebRTC
              </span>
              <div className="inline-flex items-center gap-1 bg-white/10 p-1 rounded-full">
                {(['VIDEO', 'AUDIO', 'CHAT'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setRoomMode(m);
                      setIsVideoOn(m === 'VIDEO');
                    }}
                    className={`px-3 py-1 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                      roomMode === m
                        ? 'bg-[#e1f4df] text-[#0a3922]'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {m === 'VIDEO' ? 'HD Video' : m === 'AUDIO' ? 'Audio Only' : '3G Chat'}
                  </button>
                ))}
              </div>
            </div>

            {liveVideo && authenticatedRoomUrl && roomMode !== 'CHAT' ? (
              <div className="relative">
                <iframe
                  src={authenticatedRoomUrl}
                  title="Manga Healthcare Live Consultation Video"
                  allow="camera; microphone; fullscreen; display-capture; autoplay"
                  className={`w-full rounded-xl border-0 bg-black transition-all ${
                    roomMode === 'AUDIO' ? 'h-[64px] opacity-85' : 'h-[320px] my-1'
                  }`}
                />
                {roomMode === 'AUDIO' && (
                  <p className="text-center text-xs text-[#d2f2e3] pt-3">
                    Low-bandwidth Audio Only active — voice stays connected while camera streaming is minimized.
                  </p>
                )}
              </div>
            ) : (
              <div className="text-center py-8 space-y-2">
                <p className="font-serif text-2xl font-normal">
                  {attendingDoctor
                    ? `Connected with ${attendingDoctor.name}`
                    : 'Waiting in Lobby for Clinician Claim'}
                </p>
                <p className="text-xs text-white/70">
                  {roomMode === 'CHAT'
                    ? '3G Low-Bandwidth Chat mode active — continue messaging and uploading photos cleanly.'
                    : 'Your structured bio-data and severe allergy alerts are shared securely under NDPR rules.'}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsMicOn((v) => !v)}
                className="p-3 rounded-full bg-white/15 hover:bg-white/25 transition"
                title={isMicOn ? 'Mute mic' : 'Unmute mic'}
              >
                {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5 text-[#ff643b]" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !isVideoOn;
                  setIsVideoOn(next);
                  setRoomMode(next ? 'VIDEO' : 'AUDIO');
                }}
                className="p-3 rounded-full bg-white/15 hover:bg-white/25 transition"
                title={isVideoOn ? 'Switch to Audio Only' : 'Turn Camera On'}
              >
                {isVideoOn ? (
                  <VideoIcon className="w-5 h-5" />
                ) : (
                  <VideoOff className="w-5 h-5 text-[#ff643b]" />
                )}
              </button>
              {authenticatedRoomUrl && (
                <a
                  href={authenticatedRoomUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Full Room</span>
                </a>
              )}
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="px-5 py-3 rounded-full bg-[#ff643b] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <PhoneOff className="w-4 h-4" />
                <span>Leave Room</span>
              </button>
            </div>
          </div>

          <form
            onSubmit={handlePhotoUpload}
            className="bg-white rounded-xl p-6 border border-[#efeeeb] space-y-4"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#080331]">
              <ImageIcon className="w-4 h-4 text-[#4865ff]" />
              <span>Share Symptom Photo or Lab Attachment</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="text-xs border border-neutral-200 rounded-xl px-3 py-2"
              />
              <input
                type="text"
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                placeholder="Optional note on rash/symptom..."
                className="text-xs border border-neutral-200 rounded-xl px-3 py-2"
              />
            </div>

            <button
              type="submit"
              disabled={isUploading || !selectedFile}
              className="px-5 py-2 rounded-full bg-[#0a3922] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploading ? 'Uploading...' : 'Attach Image'}</span>
            </button>

            {uploadedPhotos.length === 0 ? (
              <p className="text-xs text-[#747679]">No clinical photos uploaded yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {uploadedPhotos.map((url, idx) => (
                  <a
                    key={idx}
                    href={url.startsWith('http') ? url : `${getApiBaseUrl()}${url}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono px-3 py-1.5 rounded-full bg-[#ebf0f8] text-[#4865ff]"
                  >
                    Attachment #{idx + 1}
                  </a>
                ))}
              </div>
            )}
          </form>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl p-6 border border-[#efeeeb] flex flex-col justify-between min-h-[420px]">
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 text-xs font-semibold uppercase text-[#080331]">
              <MessageSquare className="w-4 h-4 text-[#4865ff]" />
              <span>Live Consultation Chat</span>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {chatMessages.length === 0 ? (
                <EmptyStateCard
                  title="No messages yet"
                  description="Send a message to your attending clinician below."
                />
              ) : (
                chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-lg text-xs ${
                      msg.sender_role === 'PATIENT'
                        ? 'bg-[#e1f4df] text-[#0f3e17] ml-6'
                        : msg.sender_role === 'SYSTEM'
                        ? 'bg-[#ebf0f8] text-[#080331]'
                        : 'bg-[#f8f3eb] text-[#080331] mr-6'
                    }`}
                  >
                    <div className="flex justify-between text-[10px] font-semibold opacity-70 mb-1">
                      <span>{msg.sender_name || msg.sender_role}</span>
                      <span>
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p>{msg.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <form onSubmit={handleSendMessage} className="flex gap-2 pt-4 border-t border-neutral-100">
            <input
              type="text"
              value={newInputText}
              onChange={(e) => setNewInputText(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 text-xs border border-neutral-200 rounded-full px-4 py-2.5"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-full bg-[#0a3922] text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* Post-Consultation Follow-Up Session Prompt Modal */}
      {showFollowUpPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Book a Follow-Up Session"
          className="fixed inset-0 z-50 bg-[#080331]/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#efeeeb] shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-3.5">
              {/* <div className="w-11 h-11 rounded-xl bg-[#e1f4df] text-[#0f3e17] flex items-center justify-center shrink-0">
                <CalendarPlus className="w-5 h-5" />
              </div> */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0f3e17] block">
                  {endReason === 'TIME_UP'
                    ? 'Allotted Consultation Time Ended'
                    : endReason === 'CONCLUDED'
                    ? 'Session Concluded by Clinician'
                    : 'Consultation Session Ended'}
                </span>
                <h2 className="font-serif text-2xl text-[#080331] font-normal">
                  Book a Follow-Up Session?
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowFollowUpPrompt(false)}
                aria-label="Close follow-up session prompt"
                className="p-2 rounded-full bg-white border border-neutral-200 text-[#080331] hover:bg-neutral-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[#5a5c63] leading-relaxed">
              {endReason === 'TIME_UP'
                ? 'Your allotted consultation window has run out.'
                : endReason === 'CONCLUDED'
                ? 'Your clinician has ended this consultation session.'
                : 'You have left the consultation room.'}{' '}
              Would you like to schedule a follow-up visit with{' '}
              <strong className="text-[#080331]">
                {attendingDoctor?.name || 'your attending clinician'}
              </strong>{' '}
              using Manga Healthcare&apos;s optional 14-day Follow-Up continuity fee (₦5,000 Medical / ₦7,500 Therapy)?
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={navigateToFollowUpBooking}
                className="flex-1 px-5 py-3 rounded-full bg-[#ff643b] text-white text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition inline-flex items-center justify-center gap-1.5"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Book Follow-Up Session</span>
              </button>
              <button
                type="button"
                onClick={() => router.push('/book')}
                className="px-5 py-3 rounded-full border border-neutral-200 bg-white text-xs font-semibold text-[#080331] hover:bg-[#f8f3eb] transition"
              >
                Not Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
