import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import {
  BookingStatus,
  BookingType,
  PaymentProvider,
  PaymentRecordStatus,
  PaymentStatus,
} from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.module';
import { PaystackAdapter } from '../integrations/paystack.adapter';
import { PaymentsService } from '../payments/payments.service';
import * as crypto from 'crypto';

export function enrichBookingAttendance(booking: any) {
  if (!booking) return booking;
  const notes =
    booking?.consultation?.notes && typeof booking.consultation.notes === 'object'
      ? booking.consultation.notes
      : null;
  const isNoAttendance = notes?.attendance_outcome === 'NO_ATTENDANCE';
  const startIso = booking?.slot?.start_time;
  let graceDeadline: string | null = null;
  if (startIso && booking.booking_type !== BookingType.INSTANT_QUEUE) {
    const startMs = new Date(startIso).getTime();
    const durationMins =
      booking.booking_type === BookingType.THERAPY_MANDATORY_SLOT ? 45 : 30;
    const endMs = booking?.slot?.end_time
      ? new Date(booking.slot.end_time).getTime()
      : startMs + durationMins * 60_000;
    if (Number.isFinite(endMs)) {
      graceDeadline = new Date(endMs + 60 * 60_000).toISOString();
    }
  }
  return {
    ...booking,
    attendance_status: isNoAttendance ? 'NO_ATTENDANCE' : null,
    effective_status: isNoAttendance ? 'NO_ATTENDANCE' : booking.status,
    no_attendance_resolution: notes?.no_attendance_resolution || null,
    grace_deadline: graceDeadline,
  };
}

@Injectable()
export class AppointmentLifecycleService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AppointmentLifecycleService.name);
  private intervalHandle: NodeJS.Timeout | null = null;
  private lastSweepAt = 0;
  private isSweeping = false;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly notifications?: NotificationsService,
    @Optional() private readonly paystack?: PaystackAdapter,
    @Optional() private readonly paymentsService?: PaymentsService,
  ) {}

  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    this.intervalHandle = setInterval(() => {
      void this.sweepIfDue();
    }, 60_000);
    if (typeof this.intervalHandle.unref === 'function') {
      this.intervalHandle.unref();
    }
  }

  onModuleDestroy() {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
  }

  async sweepIfDue(force = false) {
    const now = Date.now();
    if (!force && (this.isSweeping || now - this.lastSweepAt < 30_000)) {
      return null;
    }
    this.isSweeping = true;
    try {
      const res = await this.runLifecycleSweep(new Date(now));
      this.lastSweepAt = Date.now();
      return res;
    } catch (err: any) {
      this.logger.warn(`Lifecycle sweep failed: ${err?.message}`);
      return null;
    } finally {
      this.isSweeping = false;
    }
  }

  private async logUserNotification(
    userId: string | null | undefined,
    payload: {
      category: 'REMINDER' | 'ALERT' | 'NOTIFICATION';
      title: string;
      message: string;
      href?: string;
      ctaLabel?: string;
      bookingId?: string;
      eventKey?: string;
    },
  ) {
    if (!userId || !this.prisma.isConnected) return;
    await this.prisma.auditLog
      .create({
        data: {
          user_id: userId,
          action: 'USER_NOTIFICATION_EVENT',
          target_record: JSON.stringify({
            ...payload,
            timestamp: new Date().toISOString(),
          }),
        },
      })
      .catch(() => undefined);
  }

  private getGraceWindow(booking: any) {
    const startMs = booking?.slot?.start_time ? new Date(booking.slot.start_time).getTime() : NaN;
    if (!Number.isFinite(startMs)) return null;
    const defaultDurationMins =
      booking.booking_type === BookingType.THERAPY_MANDATORY_SLOT ? 45 : 30;
    const endMs = booking?.slot?.end_time
      ? new Date(booking.slot.end_time).getTime()
      : startMs + defaultDurationMins * 60_000;
    const graceDeadlineMs = endMs + 60 * 60_000;
    return { startMs, endMs, graceDeadlineMs };
  }

  async runLifecycleSweep(
    now = new Date(),
    memoryContext?: { bookings: any[]; consultations: Map<string, any> },
  ) {
    const nowMs = now.getTime();
    let remindersSent = 0;
    let noAttendanceSettled = 0;

    let candidates: any[] = [];
    if (this.prisma.isConnected && !memoryContext) {
      candidates = await this.prisma.booking
        .findMany({
          where: {
            booking_type: { in: [BookingType.SCHEDULED, BookingType.THERAPY_MANDATORY_SLOT] },
            status: { in: [BookingStatus.CONFIRMED, BookingStatus.PENDING] },
            slot_id: { not: null },
          },
          include: {
            slot: true,
            patient: true,
            doctor: true,
            consultation: true,
            payments: true,
          },
          take: 100,
        })
        .catch(() => []);
    } else if (memoryContext) {
      candidates = memoryContext.bookings.filter(
        (b) =>
          (b.booking_type === BookingType.SCHEDULED ||
            b.booking_type === BookingType.THERAPY_MANDATORY_SLOT) &&
          (b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.PENDING) &&
          Boolean(b.slot?.start_time),
      );
    }

    for (const b of candidates) {
      const window = this.getGraceWindow(b);
      if (!window) continue;

      const msUntilStart = window.startMs - nowMs;

      // 1. 45-minute and 5-minute reminders for confirmed bookings
      if (b.status === BookingStatus.CONFIRMED && msUntilStart > 0 && msUntilStart <= 45 * 60_000) {
        const bucket: 45 | 5 = msUntilStart <= 5 * 60_000 ? 5 : 45;
        const actionName = `APPOINTMENT_REMINDER_${bucket}M_SENT`;
        const alreadySent = this.prisma.isConnected && !memoryContext
          ? await this.prisma.auditLog
              .findFirst({
                where: { action: actionName, target_record: `BOOKING:${b.id}` },
                select: { id: true },
              })
              .catch(() => null)
          : Boolean(b[`_rem_${bucket}m`]);

        if (!alreadySent) {
          const startIso = new Date(window.startMs).toISOString();
          await Promise.all([
            b.patient
              ? this.notifications?.sendAppointmentReminder({
                  bookingId: b.id,
                  minutesBefore: bucket,
                  recipientRole: 'PATIENT',
                  recipientName: b.patient.name,
                  email: b.patient.email,
                  fcmToken: b.patient.fcm_token,
                  counterpartName: b.doctor?.name,
                  startTimeIso: startIso,
                })
              : Promise.resolve(),
            b.doctor
              ? this.notifications?.sendAppointmentReminder({
                  bookingId: b.id,
                  minutesBefore: bucket,
                  recipientRole: 'DOCTOR',
                  recipientName: b.doctor.name,
                  email: b.doctor.email,
                  fcmToken: b.doctor.fcm_token,
                  counterpartName: b.patient?.name,
                  startTimeIso: startIso,
                })
              : Promise.resolve(),
          ]).catch(() => undefined);

          if (this.prisma.isConnected && !memoryContext) {
            await this.prisma.auditLog
              .create({
                data: {
                  user_id: b.patient_id,
                  action: actionName,
                  target_record: `BOOKING:${b.id}`,
                },
              })
              .catch(() => undefined);

            const labelTime = new Date(window.startMs).toLocaleString('en-NG', {
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: 'Africa/Lagos',
            });
            await Promise.all([
              this.logUserNotification(b.patient_id, {
                category: 'REMINDER',
                title:
                  bucket === 5
                    ? 'Consultation Starts in 5 Minutes'
                    : 'Upcoming Consultation in 45 Minutes',
                message: `Your scheduled session with ${
                  b.doctor?.name || 'your clinician'
                } starts at ${labelTime} WAT.`,
                href: `/book?booking=${encodeURIComponent(b.id)}`,
                ctaLabel: 'View Appointment',
                bookingId: b.id,
                eventKey: `${actionName}:PAT`,
              }),
              this.logUserNotification(b.doctor_id, {
                category: 'REMINDER',
                title:
                  bucket === 5
                    ? 'Patient Consultation in 5 Minutes'
                    : 'Upcoming Consultation in 45 Minutes',
                message: `Your scheduled session with ${
                  b.patient?.name || 'Patient'
                } starts at ${labelTime} WAT.`,
                href: `/consultations?booking=${encodeURIComponent(b.id)}`,
                ctaLabel: 'View Appointment',
                bookingId: b.id,
                eventKey: `${actionName}:DOC`,
              }),
            ]);
          } else {
            b[`_rem_${bucket}m`] = true;
          }
          remindersSent += 1;
        }
      }

      // 2. +1 hour grace period expiry check -> transition to Past (NO_ATTENDANCE)
      if (nowMs >= window.graceDeadlineMs) {
        const memConsult = memoryContext?.consultations.get(b.id);
        const notesObj =
          b.consultation?.notes || memConsult?.notes || {};
        if (notesObj?.attendance_outcome === 'NO_ATTENDANCE') continue;

        const att = notesObj?._attendance || {};
        const patientJoined = Boolean(att.patient_joined_at);
        const doctorJoined = Boolean(att.doctor_joined_at);

        // If both joined cleanly, leave normal encounter workflow intact
        if (patientJoined && doctorJoined) continue;

        const patientSeconds = Number(att.patient_active_seconds || 0);
        const doctorSeconds = Number(att.doctor_active_seconds || 0);
        const fault: 'PATIENT_DEFAULT' | 'DOCTOR_DEFAULT' | 'BOTH_DEFAULT' =
          !patientJoined && !doctorJoined
            ? 'BOTH_DEFAULT'
            : !patientJoined
            ? 'PATIENT_DEFAULT'
            : 'DOCTOR_DEFAULT';

        const paidPayment = Array.isArray(b.payments)
          ? b.payments.find((p: any) => p.status === PaymentRecordStatus.SUCCESS)
          : null;
        const paidFee = paidPayment ? Number(paidPayment.amount || 0) : 0;
        let penaltyFeeBase = paidFee;
        if (!penaltyFeeBase && this.paymentsService) {
          const split = await this.paymentsService.calculateFeeAndSplit(b.id).catch(() => null);
          penaltyFeeBase = Number(split?.base_fee || split?.total_amount || 0);
        }
        if (!penaltyFeeBase) {
          penaltyFeeBase =
            b.booking_type === BookingType.THERAPY_MANDATORY_SLOT ? 15000 : 10000;
        }

        let patientPenaltyNgn = 0;
        let doctorPenaltyNgn = 0;
        let refundAmountNgn = 0;
        let doctorBonusAwarded = 0;
        let patientDiscountAwarded = 0;

        if (fault === 'PATIENT_DEFAULT') {
          patientPenaltyNgn = Math.round(paidFee * 0.05 * 100) / 100;
          refundAmountNgn = Math.round(paidFee * 0.95 * 100) / 100;
          if (doctorSeconds >= 600 && b.doctor_id) {
            doctorBonusAwarded = 2;
          }
        } else if (fault === 'DOCTOR_DEFAULT') {
          refundAmountNgn = paidFee;
          doctorPenaltyNgn = Math.round(penaltyFeeBase * 0.08 * 100) / 100;
          if (patientSeconds >= 600 && b.patient_id) {
            patientDiscountAwarded = 5;
          }
        } else {
          patientPenaltyNgn = Math.round(paidFee * 0.05 * 100) / 100;
          refundAmountNgn = Math.round(paidFee * 0.95 * 100) / 100;
          doctorPenaltyNgn = Math.round(penaltyFeeBase * 0.08 * 100) / 100;
        }

        let refundGatewayStatus = refundAmountNgn > 0 ? 'PENDING' : 'NOT_APPLICABLE';
        if (
          refundAmountNgn > 0 &&
          paidPayment &&
          paidPayment.provider === PaymentProvider.PAYSTACK &&
          this.paystack
        ) {
          const refRes = await this.paystack.refundTransaction({
            reference: paidPayment.provider_reference,
            amountNaira: refundAmountNgn,
            customerNote:
              fault === 'DOCTOR_DEFAULT'
                ? '100% refund due to clinician non-attendance.'
                : '95% refund (after 5% no-attendance fee) for missed scheduled consultation.',
            merchantNote: `Auto settlement for booking ${b.id} (${fault})`,
          });
          refundGatewayStatus = refRes.status;
        } else if (refundAmountNgn > 0) {
          refundGatewayStatus = 'PROCESSED_INTERNAL';
        }

        const resolution = {
          fault,
          resolved_at: now.toISOString(),
          grace_deadline: new Date(window.graceDeadlineMs).toISOString(),
          paid_fee_ngn: paidFee,
          refund_amount_ngn: refundAmountNgn,
          refund_status: refundGatewayStatus,
          patient_penalty_ngn: patientPenaltyNgn,
          doctor_penalty_ngn: doctorPenaltyNgn,
          doctor_bonus_percent_awarded: doctorBonusAwarded,
          patient_discount_percent_awarded: patientDiscountAwarded,
          patient_attended_seconds: patientSeconds,
          doctor_attended_seconds: doctorSeconds,
        };

        const mergedNotes = {
          ...(notesObj || {}),
          attendance_outcome: 'NO_ATTENDANCE',
          no_attendance_resolution: resolution,
        };

        if (this.prisma.isConnected && !memoryContext) {
          if (b.slot_id) {
            await this.prisma.availabilitySlot
              .update({
                where: { id: b.slot_id },
                data: { is_booked: false },
              })
              .catch(() => undefined);
          }

          await this.prisma.booking
            .update({
              where: { id: b.id },
              data: {
                status: BookingStatus.CANCELLED,
                ...(refundAmountNgn > 0 && paidPayment
                  ? { payment_status: PaymentStatus.REFUNDED }
                  : {}),
              },
            })
            .catch(() => undefined);

          if (paidPayment) {
            await this.prisma.payment
              .update({
                where: { id: paidPayment.id },
                data: {
                  status:
                    refundAmountNgn > 0 ? PaymentRecordStatus.REFUNDED : paidPayment.status,
                  doctor_accrued_fee: 0,
                  platform_commission: patientPenaltyNgn,
                },
              })
              .catch(() => undefined);
          }

          await this.prisma.consultation
            .upsert({
              where: { booking_id: b.id },
              create: {
                id: crypto.randomUUID(),
                booking_id: b.id,
                notes: mergedNotes,
              },
              update: {
                notes: mergedNotes,
              },
            })
            .catch(() => undefined);

          if (doctorPenaltyNgn > 0 && b.doctor_id) {
            await this.prisma.auditLog
              .create({
                data: {
                  user_id: b.doctor_id,
                  action: 'DOCTOR_NO_SHOW_PENALTY',
                  target_record: JSON.stringify({
                    booking_id: b.id,
                    penalty_ngn: doctorPenaltyNgn,
                    fault,
                  }),
                },
              })
              .catch(() => undefined);
          }

          if (doctorBonusAwarded > 0 && b.doctor_id) {
            await this.prisma.auditLog
              .create({
                data: {
                  user_id: b.doctor_id,
                  action: 'DOCTOR_NEXT_CONSULTATION_BONUS_EARNED',
                  target_record: JSON.stringify({
                    booking_id: b.id,
                    bonus_percent: doctorBonusAwarded,
                  }),
                },
              })
              .catch(() => undefined);
          }

          if (patientDiscountAwarded > 0 && b.patient_id) {
            await this.prisma.auditLog
              .create({
                data: {
                  user_id: b.patient_id,
                  action: 'PATIENT_NEXT_CONSULTATION_DISCOUNT_EARNED',
                  target_record: JSON.stringify({
                    booking_id: b.id,
                    discount_percent: patientDiscountAwarded,
                  }),
                },
              })
              .catch(() => undefined);
          }

          const patMsg =
            fault === 'DOCTOR_DEFAULT'
              ? `Your clinician did not join within the 1-hour grace window. ${
                  refundAmountNgn > 0
                    ? `A full refund of ₦${refundAmountNgn.toLocaleString()} has been initiated.`
                    : ''
                }${
                  patientDiscountAwarded > 0
                    ? ' Because you waited at least 10 minutes in the room, a 5% discount has been credited to your next consultation.'
                    : ''
                }`.trim()
              : `Your scheduled appointment closed as No Attendance after the 1-hour grace period. ${
                  refundAmountNgn > 0
                    ? `After deducting the 5% penalty fee (₦${patientPenaltyNgn.toLocaleString()}), ₦${refundAmountNgn.toLocaleString()} has been refunded.`
                    : ''
                }`.trim();

          const docMsg =
            fault === 'PATIENT_DEFAULT'
              ? `The patient did not join within the 1-hour grace window (status: No Attendance).${
                  doctorBonusAwarded > 0
                    ? ' Since you waited at least 10 minutes in the room, you earned a 2% commission reduction bonus on your next consultation.'
                    : ''
                }`
              : `Scheduled appointment closed as No Attendance after the 1-hour grace window. An 8% clinician no-attendance penalty (₦${doctorPenaltyNgn.toLocaleString()}) has been applied to your ledger.`;

          await Promise.all([
            this.logUserNotification(b.patient_id, {
              category: 'NOTIFICATION',
              title: 'Consultation Closed: No Attendance',
              message: patMsg,
              href: `/book?booking=${encodeURIComponent(b.id)}`,
              ctaLabel: 'View Appointment',
              bookingId: b.id,
            }),
            b.doctor_id
              ? this.logUserNotification(b.doctor_id, {
                  category: 'NOTIFICATION',
                  title: 'Consultation Closed: No Attendance',
                  message: docMsg,
                  href: `/consultations?booking=${encodeURIComponent(b.id)}`,
                  ctaLabel: 'View Appointment',
                  bookingId: b.id,
                })
              : Promise.resolve(),
            b.patient
              ? this.notifications?.sendNoAttendanceSettlementNotice({
                  bookingId: b.id,
                  recipientRole: 'PATIENT',
                  recipientName: b.patient.name,
                  email: b.patient.email,
                  fcmToken: b.patient.fcm_token,
                  title: 'Consultation Closed: No Attendance',
                  message: patMsg,
                })
              : Promise.resolve(),
            b.doctor
              ? this.notifications?.sendNoAttendanceSettlementNotice({
                  bookingId: b.id,
                  recipientRole: 'DOCTOR',
                  recipientName: b.doctor.name,
                  email: b.doctor.email,
                  fcmToken: b.doctor.fcm_token,
                  title: 'Consultation Closed: No Attendance',
                  message: docMsg,
                })
              : Promise.resolve(),
          ]).catch(() => undefined);
        } else {
          // Memory mode update for unit testing
          b.status = BookingStatus.CANCELLED;
          if (refundAmountNgn > 0 && paidPayment) {
            b.payment_status = PaymentStatus.REFUNDED;
            paidPayment.status = PaymentRecordStatus.REFUNDED;
          }
          if (!b.consultation) {
            b.consultation = { id: crypto.randomUUID(), booking_id: b.id, notes: mergedNotes };
          } else {
            b.consultation.notes = mergedNotes;
          }
          if (memConsult) {
            memConsult.notes = mergedNotes;
          }
          b.attendance_status = 'NO_ATTENDANCE';
          b.effective_status = 'NO_ATTENDANCE';
          b.no_attendance_resolution = resolution;
        }

        noAttendanceSettled += 1;
      }
    }

    return { remindersSent, noAttendanceSettled };
  }
}
