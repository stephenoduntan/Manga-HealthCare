'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Headset,
  Mail,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { authorizedApiFetch } from '@manga/portal-core/lib/api-client';
import type { MarketingSurface } from './SubdomainMarketingNavbar';

const ADMIN_EMAIL = 'admin@mangahealthcare.com';

const DEFAULT_TOPIC_BY_SURFACE: Record<MarketingSurface, string> = {
  marketing: 'Patient Care & Billing',
  doctor: 'Doctor / Therapist Onboarding',
  partner: 'Pharmacy / Lab Partnership',
  help: 'General Inquiry',
  blog: 'General Inquiry',
  legal: 'Compliance & NDPR',
};

const TOPIC_OPTIONS = [
  'Patient Care & Billing',
  'Doctor / Therapist Onboarding',
  'Pharmacy / Lab Partnership',
  'Compliance & NDPR',
  'Careers & Press',
  'General Inquiry',
];

export function GroundcoverContactView({
  surface = 'marketing',
}: {
  surface?: MarketingSurface;
}) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [topic, setTopic] = useState(DEFAULT_TOPIC_BY_SURFACE[surface] || 'General Inquiry');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setFeedback(null);

    const res = await authorizedApiFetch<{
      success?: boolean;
      message?: string;
      recipient?: string;
    }>('/api/v1/marketing/contact', {
      method: 'POST',
      body: JSON.stringify({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        organization: organization.trim() || undefined,
        role_or_topic: topic,
        portal_surface: surface,
        message: message.trim(),
      }),
    });

    if (!res.ok) {
      setStatus('error');
      setFeedback(
        res.errorMessage ||
          `We could not reach the mail service right now. You can send your message directly to ${ADMIN_EMAIL}.`,
      );
      return;
    }

    setStatus('success');
    setFeedback(
      res.data?.message ||
        `Your message has been sent to ${ADMIN_EMAIL}. We will get in touch with you shortly.`,
    );
  };

  const resetForm = () => {
    setFullName('');
    setEmail('');
    setPhone('');
    setOrganization('');
    setMessage('');
    setStatus('idle');
    setFeedback(null);
  };

  const mailtoFallbackHref = `mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent(
    `[Manga Contact] ${topic} — ${fullName || 'Inquiry'}`,
  )}&body=${encodeURIComponent(
    `Name: ${fullName}\nEmail: ${email}\nPhone: ${phone}\nOrganization: ${organization}\n\n${message}`,
  )}`;

  return (
    <div className="w-full pt-28 sm:pt-36 pb-20 sm:pb-24 px-4 sm:px-6 lg:px-8">
      {/* Compact Emergency Notice Pill */}
      {/* <div className="max-w-[1180px] mx-auto mb-8">
        <div className="rounded-2xl bg-[#ffede8] border border-[#ff643b]/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start sm:items-center gap-2.5 text-[#080331]">
            <AlertTriangle className="w-4 h-4 text-[#ff643b] shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong>Medical emergency?</strong> Do not use this form. Call <strong>112</strong> or <strong>767</strong> or go to the nearest emergency room immediately.
            </span>
          </div>
          <a
            href="tel:112"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full bg-[#ff643b] text-white font-semibold shrink-0 w-fit hover:brightness-110 transition"
          >
            <PhoneCall className="w-3.5 h-3.5" /> Call 112
          </a>
        </div>
      </div> */}

      {/* Groundcover-Style 2-Column Section: Quick Links (Left) + Form over Artwork (Right) */}
      <section className="max-w-[1180px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-x-10 xl:gap-x-14 gap-y-12 items-stretch">
        {/* Left Column */}
        <div className="flex flex-col justify-between gap-y-10 sm:gap-y-12">
          {/* Top Shield Emblem + Heading */}
          <div className="flex flex-col gap-y-5">
            {/* <div className="w-[76px] h-[76px] rounded-2xl bg-[#e1f4df] border border-[#0a3922]/15 flex items-center justify-center shadow-[0_8px_20px_rgba(10,57,34,0.06)]">
              <ShieldCheck className="w-9 h-9 text-[#0a3922]" strokeWidth={1.6} />
            </div> */}
            <div className="flex flex-col gap-y-2.5">
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[52px] font-normal text-[#080331] leading-[1.06] tracking-[-0.03em]">
                Chat with the team
              </h1>
              <p className="text-base text-[#5a5c63] leading-relaxed max-w-md">
                Feel free to reach out about consultations, clinician verification, or facility partnerships. We&apos;d love to connect.
              </p>
            </div>
          </div>

          {/* 2×2 Quick Links Grid (matching Groundcover bg-[#f9f4f2] tiles) */}
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <li className="flex flex-col justify-between gap-y-5 rounded-[10px] bg-[#f4efe6] border border-[#ebe4d7] pt-4 pr-4 pb-5 pl-5">
              <div className="flex justify-start sm:justify-end">
                <span className="w-9 h-9 rounded-lg bg-white border border-[#e6e3dc] flex items-center justify-center text-[#0a3922]">
                  <Mail className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-[16px] font-sans font-semibold text-[#080331] leading-[1.15]">
                  Email us
                </h3>
                <a
                  href={`mailto:${ADMIN_EMAIL}`}
                  className="inline-flex items-center gap-1.5 text-sm text-[#0f3e17] hover:underline break-all"
                >
                  <span>{ADMIN_EMAIL}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </li>

            <li className="flex flex-col justify-between gap-y-5 rounded-[10px] bg-[#f4efe6] border border-[#ebe4d7] pt-4 pr-4 pb-5 pl-5">
              <div className="flex justify-start sm:justify-end">
                <span className="w-9 h-9 rounded-lg bg-white border border-[#e6e3dc] flex items-center justify-center text-[#4865ff]">
                  <Headset className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-[16px] font-sans font-semibold text-[#080331] leading-[1.15]">
                  Get support
                </h3>
                <PortalLink
                  portal="help"
                  path="/"
                  target="_blank"
                  className="inline-flex items-center gap-1.5 text-sm text-[#0f3e17] hover:underline"
                >
                  <span>Visit Help Centre</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </PortalLink>
              </div>
            </li>

            <li className="flex flex-col justify-between gap-y-5 rounded-[10px] bg-[#f4efe6] border border-[#ebe4d7] pt-4 pr-4 pb-5 pl-5">
              <div className="flex justify-start sm:justify-end">
                <span className="w-9 h-9 rounded-lg bg-white border border-[#e6e3dc] flex items-center justify-center text-[#0a3922]">
                  <Building2 className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-[16px] font-sans font-semibold text-[#080331] leading-[1.15]">
                  Operations
                </h3>
                <p className="text-sm text-[#5a5c63]">Lagos &amp; Abuja, Nigeria</p>
              </div>
            </li>

            <li className="flex flex-col justify-between gap-y-5 rounded-[10px] bg-[#f4efe6] border border-[#ebe4d7] pt-4 pr-4 pb-5 pl-5">
              <div className="flex justify-start sm:justify-end">
                <span className="w-9 h-9 rounded-lg bg-white border border-[#e6e3dc] flex items-center justify-center text-[#ff643b]">
                  <PhoneCall className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-[16px] font-sans font-semibold text-[#080331] leading-[1.15]">
                  Emergency line
                </h3>
                <a
                  href="tel:112"
                  className="inline-flex items-center gap-1.5 text-sm text-[#0f3e17] hover:underline"
                >
                  <span>Dial 112 / 767 EMS</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </li>
          </ul>
        </div>

        {/* Right Column: Decorative Artwork Backdrop + Floating White Form Card */}
        <div className="relative flex min-h-[580px] flex-col justify-center overflow-hidden rounded-[20px] bg-[#dceee2] px-4 py-8 sm:px-7 sm:py-10 border border-[#c6e0ce]">
          {/* Subtle Groundcover-Inspired Line-Art Cloud & Botanical Vector Backdrop */}
          <svg
            aria-hidden="true"
            viewBox="0 0 570 627"
            fill="none"
            className="pointer-events-none select-none absolute inset-0 size-full object-cover opacity-90"
            preserveAspectRatio="xMidYMid slice"
          >
            <path
              d="M40 70C80 30 145 25 185 55C210 20 265 18 295 50C325 82 315 135 270 155C230 172 175 162 150 135C110 165 55 160 28 130C5 105 10 98 40 70Z"
              fill="#f1f8f3"
              stroke="#0a3922"
              strokeOpacity="0.18"
              strokeWidth="1.2"
            />
            <path
              d="M360 110C398 78 460 72 496 104C530 92 570 105 588 138C605 170 582 212 542 222C502 232 458 214 438 190C402 210 352 200 336 168C324 146 334 132 360 110Z"
              fill="#edf6ef"
              stroke="#0a3922"
              strokeOpacity="0.16"
              strokeWidth="1.2"
            />
            <circle cx="95" cy="520" r="110" fill="#e1f4df" stroke="#0a3922" strokeOpacity="0.12" strokeWidth="1.2" />
            <circle cx="490" cy="490" r="130" fill="#f3efe7" stroke="#0a3922" strokeOpacity="0.12" strokeWidth="1.2" />
            <path
              d="M-20 430Q120 350 260 440T590 410"
              stroke="#0a3922"
              strokeOpacity="0.12"
              strokeWidth="1.4"
              strokeDasharray="6 6"
            />
            <path
              d="M-10 280Q170 210 320 290T580 260"
              stroke="#0a3922"
              strokeOpacity="0.1"
              strokeWidth="1.2"
            />
          </svg>

          {/* Elevated White Card */}
          <div className="relative z-10 mx-auto flex w-full max-w-[500px] flex-col rounded-xl bg-white p-6 sm:p-7 shadow-[0_44px_26px_rgba(0,0,0,0.05),0_19px_19px_rgba(0,0,0,0.08),0_5px_11px_rgba(0,0,0,0.09)]">
            {status === 'success' ? (
              <div
                role="status"
                className="min-h-[430px] flex flex-col items-center justify-center text-center gap-4 px-4 py-8"
              >
                <div className="w-14 h-14 rounded-2xl bg-[#e1f4df] text-[#0a3922] flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#080331] leading-tight">
                  Done!
                </h2>
                <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed max-w-sm">
                  {feedback || `Your message has been delivered to ${ADMIN_EMAIL}. We'll get in touch with you shortly.`}
                </p>
                <button
                  type="button"
                  onClick={resetForm}
                  className="mt-2 px-6 py-2.5 rounded-full bg-[#f8f3eb] border border-[#e6e3dc] text-xs font-semibold text-[#080331] hover:bg-[#e1f4df] transition cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-full-name"
                      className="text-xs font-semibold text-[#080331] block"
                    >
                      Full name <span className="text-[#ff643b]">*</span>
                    </label>
                    <input
                      id="contact-full-name"
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Adaeze Okafor"
                      className="w-full rounded-lg border border-[#d9d6cf] bg-white px-3.5 py-2.5 text-sm text-[#080331] placeholder:text-[#8f9196] focus:outline-none focus:border-[#0a3922]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-email"
                      className="text-xs font-semibold text-[#080331] block"
                    >
                      Email address <span className="text-[#ff643b]">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-[#d9d6cf] bg-white px-3.5 py-2.5 text-sm text-[#080331] placeholder:text-[#8f9196] focus:outline-none focus:border-[#0a3922]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-phone"
                      className="text-xs font-semibold text-[#080331] block"
                    >
                      Phone number
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full rounded-lg border border-[#d9d6cf] bg-white px-3.5 py-2.5 text-sm text-[#080331] placeholder:text-[#8f9196] focus:outline-none focus:border-[#0a3922]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-topic"
                      className="text-xs font-semibold text-[#080331] block"
                    >
                      How can we route this?
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full rounded-lg border border-[#d9d6cf] bg-white px-3 py-2.5 text-sm text-[#080331] focus:outline-none focus:border-[#0a3922]"
                    >
                      {TOPIC_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-org"
                    className="text-xs font-semibold text-[#080331] block"
                  >
                    Organization / Facility (optional)
                  </label>
                  <input
                    id="contact-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Pharmacy, clinic, lab, or hospital name"
                    className="w-full rounded-lg border border-[#d9d6cf] bg-white px-3.5 py-2.5 text-sm text-[#080331] placeholder:text-[#8f9196] focus:outline-none focus:border-[#0a3922]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-message"
                    className="text-xs font-semibold text-[#080331] block"
                  >
                    Message <span className="text-[#ff643b]">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    minLength={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us how our team can help..."
                    className="w-full rounded-lg border border-[#d9d6cf] bg-white px-3.5 py-2.5 text-sm text-[#080331] placeholder:text-[#8f9196] focus:outline-none focus:border-[#0a3922] resize-y"
                  />
                </div>

                {status === 'error' && feedback && (
                  <div className="rounded-xl bg-[#ffede8] border border-[#ff643b]/35 p-3 text-xs text-[#b03012] space-y-1.5">
                    <p className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{feedback}</span>
                    </p>
                    <a
                      href={mailtoFallbackHref}
                      className="inline-flex items-center gap-1 font-semibold underline text-[#080331]"
                    >
                      Open pre-filled email to {ADMIN_EMAIL}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="mt-1 w-full rounded-lg bg-[#0a3922] hover:bg-[#0f3e17] text-white py-3 px-6 text-sm font-semibold transition disabled:opacity-60 cursor-pointer"
                >
                  {status === 'submitting' ? 'Sending message...' : 'Send message'}
                </button>

                <p className="text-xs text-[#5a5c63] leading-relaxed">
                  By submitting this form you agree to our{' '}
                  <PortalLink portal="legal" path="/ndpr-privacy" target="_blank" className="underline text-[#080331]">
                    privacy policy
                  </PortalLink>
                  .
                </p>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
