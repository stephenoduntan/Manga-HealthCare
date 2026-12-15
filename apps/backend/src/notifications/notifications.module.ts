import { Global, Injectable, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { TermiiAdapter } from '../integrations/termii.adapter';
import { ResendAdapter } from '../integrations/resend.adapter';
import { FcmAdapter } from '../integrations/fcm.adapter';

export interface OtpDeliveryReport {
  channel: 'SMS' | 'EMAIL' | 'SANDBOX';
  provider: 'termii' | 'resend' | 'sandbox';
  provider_configured: boolean;
  live_delivered: boolean;
  email_id?: string;
  from_address?: string;
  missing_provider_note?: string;
}

/**
 * Centralized notification dispatcher coordinating Termii SMS, Resend SDK (App & Marketing), and Firebase FCM.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly termii: TermiiAdapter,
    private readonly resend: ResendAdapter,
    private readonly fcm: FcmAdapter,
    private readonly configService: ConfigService,
  ) {}

  getOtpProviderReadiness() {
    const termiiConfigured = Boolean(this.configService.get<string>('TERMII_API_KEY')?.trim());
    const resendConfigured = this.resend.isConfigured();
    return {
      sms_otp: {
        provider: 'termii',
        configured: termiiConfigured,
        required_env: ['TERMII_API_KEY', 'TERMII_SENDER_ID'],
      },
      email_otp: {
        provider: 'resend',
        configured: resendConfigured,
        domain_verified: this.resend.isDomainVerified(),
        verified_domains: this.resend.getVerifiedDomains?.() ?? [],
        active_from: this.resend.resolveFromAddress('app'),
        required_env: ['RESEND_API_KEY', 'RESEND_FROM_EMAIL'],
      },
    };
  }

  async dispatchOtp(
    identifier: string,
    otp: string,
    phone?: string | null,
    email?: string | null,
    options?: { flow?: 'LOGIN' | 'SIGNUP'; name?: string | null },
  ): Promise<OtpDeliveryReport> {
    const isEmailIdentifier = identifier.includes('@');
    const targetEmail = email || (isEmailIdentifier ? identifier : null);
    const cleanedPhone = (phone || (!isEmailIdentifier ? identifier : '')).replace(/\s+/g, '');
    const targetPhone =
      cleanedPhone && (cleanedPhone.startsWith('+') || /^0\d{10}$/.test(cleanedPhone))
        ? cleanedPhone
        : null;

    const isSignup = options?.flow === 'SIGNUP';
    const recipientName = options?.name?.trim() || 'there';
    const subject = isSignup
      ? 'Welcome aboard Manga Healthcare — Verify Your Email'
      : 'Welcome back to Manga Healthcare — Your Sign-In Code';
    const htmlBody = isSignup
      ? `<div style="font-family:sans-serif;max-width:520px;margin:auto;color:#222326">
           <h2 style="color:#0a3922">Welcome aboard Manga Healthcare!</h2>
           <p>Hi ${recipientName}, thanks for starting your registration.</p>
           <p>Use the 6-digit verification code below to verify your email address and continue setting up your account:</p>
           <p style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#0a3922;background:#e1f4df;padding:12px 18px;border-radius:12px;display:inline-block">${otp}</p>
           <p style="font-size:12px;color:#747679">This code expires in 10 minutes. If you did not request this, you can safely ignore this email.</p>
         </div>`
      : `<div style="font-family:sans-serif;max-width:520px;margin:auto;color:#222326">
           <h2 style="color:#0a3922">Welcome back${recipientName !== 'there' ? `, ${recipientName}` : ''}!</h2>
           <p>Use the 6-digit verification code below to sign in to your Manga Healthcare dashboard:</p>
           <p style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#0a3922;background:#f8f3eb;padding:12px 18px;border-radius:12px;display:inline-block">${otp}</p>
           <p style="font-size:12px;color:#747679">This code expires in 10 minutes.</p>
         </div>`;

    if (isEmailIdentifier && targetEmail) {
      const otpTemplateId = this.configService.get<string>('RESEND_OTP_TEMPLATE_ID')?.trim();
      const attemptHash = crypto.createHash('sha256').update(`${targetEmail}:${otp}`).digest('hex').slice(0, 16);
      const res = await this.resend.sendEmail({
        to: targetEmail,
        subject,
        ...(otpTemplateId
          ? {
              template: {
                id: otpTemplateId,
                variables: {
                  otp,
                  expires_minutes: 10,
                  flow: isSignup ? 'SIGNUP' : 'LOGIN',
                  name: recipientName,
                },
              },
            }
          : { html: htmlBody }),
        idempotencyKey: `otp-email/${attemptHash}`,
        tags: [{ name: 'category', value: isSignup ? 'otp_signup' : 'otp_login' }],
        purpose: 'app',
      });
      return {
        channel: res.live && res.delivered ? 'EMAIL' : 'SANDBOX',
        provider: res.live ? 'resend' : 'sandbox',
        provider_configured: res.live,
        live_delivered: res.live && res.delivered,
        email_id: res.emailId,
        from_address: res.fromUsed,
        ...(!res.live
          ? { missing_provider_note: 'RESEND_API_KEY is not configured; using sandbox OTP delivery.' }
          : !res.delivered && res.errorMessage
          ? { missing_provider_note: res.errorMessage }
          : {}),
      };
    }

    if (targetPhone && this.configService.get<string>('TERMII_API_KEY')?.trim()) {
      const res = await this.termii.sendOtp(targetPhone, otp);
      return {
        channel: res.live ? 'SMS' : 'SANDBOX',
        provider: res.live ? 'termii' : 'sandbox',
        provider_configured: res.live,
        live_delivered: res.live && res.delivered,
        ...(!res.live
          ? { missing_provider_note: 'TERMII_API_KEY is not configured; using sandbox OTP delivery.' }
          : {}),
      };
    }

    if (targetEmail) {
      const otpTemplateId = this.configService.get<string>('RESEND_OTP_TEMPLATE_ID')?.trim();
      const attemptHash = crypto.createHash('sha256').update(`${targetEmail}:${otp}`).digest('hex').slice(0, 16);
      const res = await this.resend.sendEmail({
        to: targetEmail,
        subject,
        ...(otpTemplateId
          ? {
              template: {
                id: otpTemplateId,
                variables: {
                  otp,
                  expires_minutes: 10,
                  flow: isSignup ? 'SIGNUP' : 'LOGIN',
                  name: recipientName,
                },
              },
            }
          : { html: htmlBody }),
        idempotencyKey: `otp-email/${attemptHash}`,
        tags: [{ name: 'category', value: isSignup ? 'otp_signup' : 'otp_login' }],
        purpose: 'app',
      });
      return {
        channel: res.live && res.delivered ? 'EMAIL' : 'SANDBOX',
        provider: res.live ? 'resend' : 'sandbox',
        provider_configured: res.live,
        live_delivered: res.live && res.delivered,
        email_id: res.emailId,
        from_address: res.fromUsed,
        ...(!res.live
          ? { missing_provider_note: 'RESEND_API_KEY is not configured; using sandbox OTP delivery.' }
          : !res.delivered && res.errorMessage
          ? { missing_provider_note: res.errorMessage }
          : {}),
      };
    }

    if (targetPhone) {
      return {
        channel: 'SANDBOX',
        provider: 'sandbox',
        provider_configured: false,
        live_delivered: false,
        missing_provider_note:
          'SMS OTP requires an external SMS provider (e.g., Termii) or a linked email for Resend delivery; using sandbox OTP.',
      };
    }

    return {
      channel: 'SANDBOX',
      provider: 'sandbox',
      provider_configured: false,
      live_delivered: false,
      missing_provider_note:
        'No external Termii SMS or Resend Email destination/API key configured; using sandbox OTP.',
    };
  }

  async sendWelcomeEmail(params: { userId: string; email?: string | null; name: string; publicId: string }) {
    if (!params.email) return;
    const welcomeTemplateId = this.configService.get<string>('RESEND_WELCOME_TEMPLATE_ID')?.trim();
    await this.resend.sendEmail({
      to: params.email,
      subject: 'Welcome to Manga Healthcare',
      ...(welcomeTemplateId
        ? {
            template: {
              id: welcomeTemplateId,
              variables: { name: params.name, public_id: params.publicId },
            },
          }
        : {
            html: `<p>Welcome to Manga Healthcare, <strong>${params.name}</strong>.</p><p>Your Patient/Clinician ID is <strong>${params.publicId}</strong>.</p>`,
          }),
      idempotencyKey: `welcome-user/${params.userId}`,
      tags: [{ name: 'category', value: 'welcome' }],
      purpose: 'app',
    });
  }

  async notifyBookingConfirmed(params: {
    phone?: string | null;
    email?: string | null;
    fcmToken?: string | null;
    bookingId: string;
    mode: string;
  }) {
    const msg = `Manga Healthcare booking ${params.bookingId.slice(0, 8)} is confirmed (${params.mode}).`;
    if (params.phone) {
      await this.termii.sendSms(params.phone, msg);
    }
    if (params.email) {
      await this.resend.sendEmail({
        to: params.email,
        subject: 'Manga Healthcare Booking Confirmation',
        html: `<p>${msg}</p>`,
        idempotencyKey: `booking-confirm/${params.bookingId}`,
        tags: [{ name: 'category', value: 'booking_receipt' }],
        purpose: 'app',
      });
    }
    await this.fcm.sendPush({
      token: params.fcmToken,
      title: 'Booking Confirmed',
      body: msg,
      data: { booking_id: params.bookingId },
    });
  }

  async notifyDoctorJoined(fcmToken: string | null | undefined, bookingId: string, doctorName: string) {
    await this.fcm.sendPush({
      token: fcmToken,
      title: 'Your doctor has joined the consultation room',
      body: `${doctorName} is ready to see you now.`,
      data: { booking_id: bookingId, event: 'DOCTOR_JOINED' },
    });
  }

  async notifyLocumCredentials(params: {
    name: string;
    phone?: string | null;
    email?: string | null;
    locumId: string;
  }) {
    const msg = `Welcome ${params.name}. Your urgent Locum ID is ${params.locumId}. Log in at doctor.mangahealthcare.com/auth using ${params.locumId} + OTP.`;
    if (params.phone) {
      await this.termii.sendSms(params.phone, msg);
    }
    if (params.email) {
      await this.resend.sendEmail({
        to: params.email,
        subject: `Manga Healthcare Urgent Locum Credentials (${params.locumId})`,
        html: `<p>${msg}</p>`,
        idempotencyKey: `locum-creds/${params.locumId}`,
        tags: [{ name: 'category', value: 'locum_dispatch' }],
        purpose: 'app',
      });
    }
  }

  async alertAdminEmergencyTriage(patientId: string, redFlags: string[]) {
    this.logger.warn(`[ADMIN FCM ALERT] Emergency triage red flag for ${patientId}: ${redFlags.join(', ')}`);
    await this.fcm.sendPush({
      topic: 'admin_emergency_alerts',
      title: 'Emergency Triage Red-Flag Triggered',
      body: `Patient ${patientId} flagged [${redFlags.join(', ')}] and diverted to 112/767.`,
      data: { patient_id: patientId, flags: redFlags.join(',') },
    });
  }

  async scheduleFollowupReminder(params: {
    userId: string;
    fcmToken?: string | null;
    title: string;
    message: string;
    remindAtIso: string;
  }) {
    await this.fcm.sendPush({
      token: params.fcmToken,
      title: params.title,
      body: params.message,
      data: { user_id: params.userId, remind_at: params.remindAtIso, type: 'FOLLOWUP_REMINDER' },
    });
    return {
      scheduled: true,
      user_id: params.userId,
      title: params.title,
      remind_at: params.remindAtIso,
    };
  }

  async sendAdminInviteEmail(params: {
    email: string;
    name: string;
    rbacRole: string;
    permissions: string[];
    invitedByName: string;
    publicId: string;
    loginUrl?: string;
  }) {
    const adminPortalUrl =
      params.loginUrl ||
      this.configService.get<string>('ADMIN_PORTAL_URL')?.trim() ||
      'https://admin.mangahealthcare.com/auth';
    return this.resend.sendEmail({
      to: params.email,
      subject: `You have been invited to Manga Healthcare Admin (${params.rbacRole})`,
      html: `<div style="font-family:sans-serif;max-width:540px;margin:auto;color:#222326">
        <h2 style="color:#0a3922">Welcome to Manga Healthcare Operations</h2>
        <p>Hi <strong>${params.name}</strong>,</p>
        <p><strong>${params.invitedByName}</strong> has invited you to the Manga Healthcare Admin Back Office.</p>
        <div style="background:#f8f3eb;padding:14px 18px;border-radius:12px;margin:16px 0">
          <p style="margin:4px 0"><strong>Staff ID:</strong> ${params.publicId}</p>
          <p style="margin:4px 0"><strong>Assigned Role:</strong> ${params.rbacRole}</p>
          <p style="margin:4px 0"><strong>Permissions:</strong> ${params.permissions.join(', ') || 'Role Default'}</p>
        </div>
        <p>Sign in with this email address using a 6-digit OTP at <a href="${adminPortalUrl}">${adminPortalUrl}</a>.</p>
      </div>`,
      idempotencyKey: `admin-invite/${params.publicId}/${Date.now()}`,
      tags: [{ name: 'category', value: 'admin_invite' }],
      purpose: 'app',
    });
  }

  async sendVerificationStatusEmail(params: {
    email?: string | null;
    name: string;
    entityType: 'DOCTOR' | 'PARTNER';
    status: 'VERIFIED' | 'REJECTED';
    publicId?: string;
    reason?: string;
  }) {
    if (!params.email) return;
    const isVerified = params.status === 'VERIFIED';
    const subject = isVerified
      ? `Approved: Your Manga Healthcare ${params.entityType === 'DOCTOR' ? 'Clinician' : 'Partner'} Profile is Live`
      : `Action Needed: Manga Healthcare ${params.entityType === 'DOCTOR' ? 'Clinician' : 'Partner'} Verification Update`;
    const html = isVerified
      ? `<div style="font-family:sans-serif;max-width:540px;margin:auto;color:#222326">
           <h2 style="color:#0a3922">Congratulations, ${params.name}!</h2>
           <p>Your ${params.entityType === 'DOCTOR' ? 'MDCN practicing credentials' : 'facility accreditation & license'} have been verified by Manga Healthcare Ops.</p>
           ${params.publicId ? `<p><strong>Official ID:</strong> ${params.publicId}</p>` : ''}
           <p>You can now access live features on your dashboard.</p>
         </div>`
      : `<div style="font-family:sans-serif;max-width:540px;margin:auto;color:#222326">
           <h2 style="color:#ff643b">Verification Review Update</h2>
           <p>Hi ${params.name}, our compliance team could not approve your verification request yet.</p>
           <p><strong>Reason:</strong> ${params.reason || 'Documentation requires clarification or re-upload.'}</p>
           <p>Please sign back in and resubmit your updated credentials.</p>
         </div>`;

    await this.resend.sendEmail({
      to: params.email,
      subject,
      html,
      idempotencyKey: `verify-status/${params.entityType}/${params.publicId || params.email}/${params.status}`,
      tags: [{ name: 'category', value: 'verification_status' }],
      purpose: 'app',
    });
  }

  async sendVerificationFeedbackEmail(params: {
    email?: string | null;
    name: string;
    entityType: 'DOCTOR' | 'PARTNER';
    publicId?: string;
    subject?: string;
    message: string;
  }) {
    if (!params.email) {
      return { delivered: false, reason: 'Recipient has no email address on file.' };
    }
    const roleTitle = params.entityType === 'DOCTOR' ? 'Clinician MDCN' : 'Partner Facility';
    const subject =
      params.subject?.trim() ||
      `Action Required: ${roleTitle} Credential Feedback (${params.publicId || 'Application'})`;
    const html = `<div style="font-family:sans-serif;max-width:560px;margin:auto;color:#222326">
      <h2 style="color:#0a3922">Credential Review Feedback</h2>
      <p>Hello <strong>${params.name}</strong>${params.publicId ? ` (${params.publicId})` : ''},</p>
      <p>Our Admin Clinical Verification Desk reviewed your ${roleTitle} submission and sent the feedback below:</p>
      <div style="background:#f8f3eb;border-left:4px solid #ff643b;padding:14px 18px;border-radius:10px;margin:16px 0;white-space:pre-line">${params.message}</div>
      <p style="font-size:13px;color:#747679">Please sign back in to your onboarding portal to update or re-upload any requested credentials.</p>
    </div>`;

    return this.resend.sendEmail({
      to: params.email,
      subject,
      html,
      idempotencyKey: `verify-feedback/${params.entityType}/${params.publicId || params.email}/${Date.now()}`,
      tags: [{ name: 'category', value: 'verification_feedback' }],
      purpose: 'app',
    });
  }

  async sendSupportTicketReplyEmail(params: {
    email?: string | null;
    name: string;
    ticketId: string;
    subject: string;
    originalMessage: string;
    replyMessage: string;
    status: string;
  }) {
    if (!params.email) {
      return { delivered: false, reason: 'User has no email address on file.' };
    }
    const html = `<div style="font-family:sans-serif;max-width:560px;margin:auto;color:#222326">
      <h2 style="color:#0a3922">Manga Healthcare Support Response</h2>
      <p>Hi <strong>${params.name}</strong>,</p>
      <p>We have an update regarding your support request (Ticket <code>#${params.ticketId.slice(0, 8).toUpperCase()}</code> — Status: <strong>${params.status}</strong>):</p>
      <div style="background:#e1f4df;border-left:4px solid #0a3922;padding:14px 18px;border-radius:10px;margin:16px 0;white-space:pre-line">${params.replyMessage}</div>
      <div style="background:#f8f3eb;padding:12px 16px;border-radius:10px;font-size:12px;color:#747679">
        <strong>Your original ticket (${params.subject}):</strong><br/>
        ${params.originalMessage}
      </div>
    </div>`;

    return this.resend.sendEmail({
      to: params.email,
      subject: `Re: [Manga Support #${params.ticketId.slice(0, 8).toUpperCase()}] ${params.subject}`,
      html,
      idempotencyKey: `support-reply/${params.ticketId}/${Date.now()}`,
      tags: [{ name: 'category', value: 'support_reply' }],
      purpose: 'app',
    });
  }

  async sendBroadcastEmail(params: {
    email: string;
    name: string;
    title: string;
    message: string;
    type: string;
    announcementId: string;
  }) {
    const label =
      params.type === 'ALERT'
        ? 'Platform Alert'
        : params.type === 'NOTIFICATION'
        ? 'Platform Notification'
        : 'Manga Healthcare Announcement';

    const accentColor = params.type === 'ALERT' ? '#ff643b' : '#0a3922';

    const html = `<div style="font-family:sans-serif;max-width:560px;margin:auto;color:#222326">
      <span style="display:inline-block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:${accentColor};background:#f8f3eb;padding:4px 10px;border-radius:999px">${label}</span>
      <h2 style="color:#080331;margin-top:12px">${params.title}</h2>
      <p>Hello <strong>${params.name || 'Member'}</strong>,</p>
      <div style="background:#f8f3eb;border-left:4px solid ${accentColor};padding:14px 18px;border-radius:10px;margin:16px 0;white-space:pre-line">${params.message}</div>
      <p style="font-size:12px;color:#747679">Sent by Manga Healthcare Operations Center.</p>
    </div>`;

    return this.resend.sendEmail({
      to: params.email,
      subject: `[${label}] ${params.title}`,
      html,
      idempotencyKey: `broadcast/${params.announcementId}/${params.email}`,
      tags: [{ name: 'category', value: 'platform_broadcast' }],
      purpose: 'app',
    });
  }

  async sendAccountDeletionOtpEmail(params: {
    email?: string | null;
    name?: string | null;
    otp: string;
  }) {
    if (!params.email) {
      return { live: false, delivered: false, errorMessage: 'No email address registered on account.' };
    }
    const html = `<div style="font-family:sans-serif;max-width:540px;margin:auto;color:#222326">
      <h2 style="color:#ff643b">Confirm Permanent Account Deletion</h2>
      <p>Hi <strong>${params.name || 'Patient'}</strong>,</p>
      <p>We received a request to permanently delete your Manga Healthcare account and scrub your personal profile information.</p>
      <p>Enter the 6-digit security verification code below to finalize account deletion:</p>
      <p style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#ff643b;background:#ffede8;padding:12px 18px;border-radius:12px;display:inline-block">${params.otp}</p>
      <p style="font-size:12px;color:#747679">This code expires in 10 minutes. If you did not initiate this request, sign in immediately and revoke other device sessions in Settings.</p>
    </div>`;

    return this.resend.sendEmail({
      to: params.email,
      subject: 'Manga Healthcare — Security Code to Confirm Account Deletion',
      html,
      idempotencyKey: `acct-delete-otp/${params.email}/${params.otp}`,
      tags: [{ name: 'category', value: 'account_deletion_otp' }],
      purpose: 'app',
    });
  }

  async sendAppointmentReminder(params: {
    bookingId: string;
    minutesBefore: 45 | 5;
    recipientRole: 'PATIENT' | 'DOCTOR';
    recipientName?: string | null;
    email?: string | null;
    fcmToken?: string | null;
    counterpartName?: string | null;
    startTimeIso: string;
  }) {
    const startFormatted = new Date(params.startTimeIso).toLocaleString('en-NG', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Africa/Lagos',
    });
    const title =
      params.minutesBefore === 5
        ? 'Consultation Starts in 5 Minutes'
        : 'Upcoming Consultation in 45 Minutes';
    const roleContext =
      params.recipientRole === 'DOCTOR'
        ? `Your scheduled consultation with ${params.counterpartName || 'your patient'} begins in ${params.minutesBefore} minutes (${startFormatted} WAT).`
        : `Your scheduled consultation with ${params.counterpartName || 'your clinician'} begins in ${params.minutesBefore} minutes (${startFormatted} WAT).`;

    if (params.email) {
      await this.resend.sendEmail({
        to: params.email,
        subject: `Manga Healthcare Reminder: ${title}`,
        html: `<div style="font-family:sans-serif;max-width:540px;margin:auto;color:#222326">
          <h2 style="color:#0a3922">${title}</h2>
          <p>Hello <strong>${params.recipientName || 'there'}</strong>,</p>
          <p>${roleContext}</p>
          <p style="font-size:12px;color:#747679">Open your Consultations page in the portal to review full appointment details and enter when the window opens.</p>
        </div>`,
        idempotencyKey: `appt-reminder-${params.minutesBefore}m/${params.bookingId}/${params.recipientRole}`,
        tags: [{ name: 'category', value: `appointment_reminder_${params.minutesBefore}m` }],
        purpose: 'app',
      });
    }

    await this.fcm.sendPush({
      token: params.fcmToken,
      title,
      body: roleContext,
      data: {
        booking_id: params.bookingId,
        minutes_before: String(params.minutesBefore),
        event: `APPOINTMENT_REMINDER_${params.minutesBefore}M`,
      },
    });
  }

  async sendNoAttendanceSettlementNotice(params: {
    bookingId: string;
    recipientRole: 'PATIENT' | 'DOCTOR';
    recipientName?: string | null;
    email?: string | null;
    fcmToken?: string | null;
    title: string;
    message: string;
  }) {
    if (params.email) {
      await this.resend.sendEmail({
        to: params.email,
        subject: `Manga Healthcare: ${params.title}`,
        html: `<div style="font-family:sans-serif;max-width:540px;margin:auto;color:#222326">
          <h2 style="color:#080331">${params.title}</h2>
          <p>Hello <strong>${params.recipientName || 'there'}</strong>,</p>
          <p>${params.message}</p>
        </div>`,
        idempotencyKey: `no-attendance/${params.bookingId}/${params.recipientRole}`,
        tags: [{ name: 'category', value: 'no_attendance_settlement' }],
        purpose: 'app',
      });
    }

    await this.fcm.sendPush({
      token: params.fcmToken,
      title: params.title,
      body: params.message,
      data: {
        booking_id: params.bookingId,
        event: 'BOOKING_NO_ATTENDANCE',
      },
    });
  }

  async notifyAppointmentRescheduled(params: {
    bookingId: string;
    doctorName?: string | null;
    doctorEmail?: string | null;
    doctorFcmToken?: string | null;
    patientName?: string | null;
    patientPublicId?: string | null;
    previousStartIso?: string | null;
    newStartIso: string;
  }) {
    const newFormatted = new Date(params.newStartIso).toLocaleString('en-NG', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Africa/Lagos',
    });
    const prevFormatted = params.previousStartIso
      ? new Date(params.previousStartIso).toLocaleString('en-NG', {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: 'Africa/Lagos',
        })
      : null;

    const patientLabel = `${params.patientName || 'A patient'}${
      params.patientPublicId ? ` (${params.patientPublicId})` : ''
    }`;
    const summaryText = prevFormatted
      ? `${patientLabel} rescheduled your appointment from ${prevFormatted} WAT to ${newFormatted} WAT.`
      : `${patientLabel} rescheduled your appointment to ${newFormatted} WAT.`;

    if (params.doctorEmail) {
      await this.resend.sendEmail({
        to: params.doctorEmail,
        subject: 'Manga Healthcare: Appointment Rescheduled by Patient',
        html: `<div style="font-family:sans-serif;max-width:540px;margin:auto;color:#222326">
          <h2 style="color:#0a3922">Appointment Rescheduled</h2>
          <p>Hello <strong>${params.doctorName || 'Clinician'}</strong>,</p>
          <p>${summaryText}</p>
          <p style="font-size:12px;color:#747679">Open Consultations in your Clinician Portal to view full appointment details. Your automated 45-minute and 5-minute reminders have been updated to the new time.</p>
        </div>`,
        idempotencyKey: `booking-rescheduled/${params.bookingId}/${params.newStartIso}`,
        tags: [{ name: 'category', value: 'booking_rescheduled' }],
        purpose: 'app',
      });
    }

    await this.fcm.sendPush({
      token: params.doctorFcmToken,
      title: 'Appointment Rescheduled',
      body: summaryText,
      data: {
        booking_id: params.bookingId,
        new_start_iso: params.newStartIso,
        event: 'BOOKING_RESCHEDULED',
      },
    });
  }
}

@Global()
@Module({
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
