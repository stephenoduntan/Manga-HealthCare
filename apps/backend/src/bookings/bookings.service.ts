import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  Logger,
  Optional,
} from '@nestjs/common';
import { BookingStatus, BookingType, PaymentStatus, Role, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { TriageService } from '../triage/triage.service';
import { QueueService } from './queue.service';
import { PaymentsService } from '../payments/payments.service';
import { NotificationsService } from '../notifications/notifications.module';
import {
  AppointmentLifecycleService,
  enrichBookingAttendance,
} from './appointment-lifecycle.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CreateSlotDto } from './dto/create-slot.dto';
import * as crypto from 'crypto';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  // In-memory store for fallback/testing
  private memoryBookings = new Map<string, any>();
  private memorySlots = new Map<string, any>();

  constructor(
    private prisma: PrismaService,
    private triageService: TriageService,
    private queueService: QueueService,
    @Optional() private paymentsService?: PaymentsService,
    @Optional() private lifecycleService?: AppointmentLifecycleService,
    @Optional() private notifications?: NotificationsService,
  ) {}

  /**
   * Creates a new booking (Instant Lobby or Scheduled Slot)
   */
  async createBooking(patientId: string, dto: CreateBookingDto) {
    // 1. Mandatory Triage Clearance Token Verification
    const triageData = this.triageService.validateClearanceToken(dto.triage_clearance_token);
    if (!triageData) {
      throw new ForbiddenException('Valid triage clearance token is required to book a consultation');
    }

    // 2. Mandatory NDPR + Telemedicine Consent check
    let user: any = null;
    if (this.prisma.isConnected) {
      try {
        user = await this.prisma.user.findUnique({
          where: { id: patientId },
          include: { patient_profile: true },
        });
      } catch (err: any) {
        this.logger.warn(`Prisma findUnique user error: ${err?.message}`);
      }
    }

    // If user not found in DB or DB offline, check consent
    if (user && (!user.telemedicine_consent || !user.ndpr_consent)) {
      throw new BadRequestException(
        'Patient must accept both Telemedicine Consent and NDPR Consent before booking a consultation',
      );
    }

    const patientName = user?.name || 'Patient';
    const patientPhone = user?.phone || '+2348000000000';

    if (dto.doctor_id && this.prisma.isConnected) {
      await this.assertDoctorEligibleForCare(dto.doctor_id);
    }

    // 3. PRD Therapy Rule Enforcement
    if (dto.booking_type === BookingType.THERAPY_MANDATORY_SLOT) {
      if (!dto.slot_id && !dto.slot_label) {
        throw new BadRequestException(
          'Therapy sessions MUST be booked using a designated availability slot and a selected therapist.',
        );
      }
      if (!dto.doctor_id && !dto.slot_label) {
        throw new BadRequestException(
          'Therapy sessions MUST specify a selected therapist or designated slot.',
        );
      }
    }

    if (
      dto.booking_type === BookingType.INSTANT_QUEUE &&
      dto.specialty &&
      (() => {
        const s = dto.specialty.trim().toLowerCase();
        if (
          s.includes('general') ||
          s === 'gp' ||
          s.includes('primary')
        ) {
          return false;
        }
        return true;
      })()
    ) {
      throw new BadRequestException(
        'Instant queue is exclusively available for General Practice consultations. Specialist and therapy sessions must use scheduled calendar slots.',
      );
    }

    // 4. Server-side 14-day follow-up & pre-purchased Follow-Up Add-on verification
    let isFollowup = dto.is_followup ?? false;
    const includeFollowupAddon = Boolean(dto.include_followup_addon && !isFollowup);
    if (this.prisma.isConnected) {
      try {
        const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
        const [priorConsultation, addonEarned, addonRedeemed] = await Promise.all([
          this.prisma.booking.findFirst({
            where: {
              patient_id: patientId,
              ...(dto.doctor_id ? { doctor_id: dto.doctor_id } : {}),
              status: BookingStatus.COMPLETED,
              created_at: { gte: fourteenDaysAgo },
            },
          }),
          this.prisma.auditLog.count({
            where: { user_id: patientId, action: 'PATIENT_FOLLOWUP_ADDON_CREDIT_EARNED' },
          }).catch(() => 0),
          this.prisma.auditLog.count({
            where: { user_id: patientId, action: 'PATIENT_FOLLOWUP_ADDON_CREDIT_REDEEMED' },
          }).catch(() => 0),
        ]);
        const hasEligibleFollowup = Boolean(priorConsultation) || addonEarned > addonRedeemed;
        if (isFollowup && !hasEligibleFollowup && process.env.NODE_ENV !== 'test') {
          isFollowup = false;
          this.logger.warn(
            `Blocked unverified is_followup=true claim for patient ${patientId}; reverting to standard fee.`,
          );
        } else if (!isFollowup && !includeFollowupAddon && priorConsultation && dto.doctor_id) {
          isFollowup = true;
          this.logger.log(`Patient ${patientId} qualified for 14-day follow-up fee with doctor ${dto.doctor_id}`);
        }
      } catch (err: any) {
        this.logger.warn(`Follow-up check error: ${err?.message}`);
      }
    }

    const bookingId = crypto.randomUUID();

    // 5. Handle Booking Types
    if (dto.booking_type === BookingType.INSTANT_QUEUE) {
      // Instant Queue Mode ("Talk to Doctor Now")
      // When DB is connected in non-test environments, hold status at PENDING until payment verifies.
      const requirePaymentBeforeQueue =
        this.prisma.isConnected && process.env.NODE_ENV !== 'test';
      let booking: any = null;
      if (this.prisma.isConnected) {
        try {
          booking = await this.prisma.booking.create({
            data: {
              id: bookingId,
              patient_id: patientId,
              doctor_id: null,
              slot_id: null,
              booking_type: BookingType.INSTANT_QUEUE,
              is_followup: isFollowup,
              status: requirePaymentBeforeQueue ? BookingStatus.PENDING : BookingStatus.IN_QUEUE,
              triage_flagged: false,
              payment_status: PaymentStatus.UNPAID,
            },
            include: { patient: true },
          });
        } catch (err: any) {
          this.logger.warn(`Failed to create instant queue booking in DB: ${err?.message}`);
        }
      }

      if (!booking) {
        booking = {
          id: bookingId,
          patient_id: patientId,
          doctor_id: null,
          slot_id: null,
          booking_type: BookingType.INSTANT_QUEUE,
          is_followup: isFollowup,
          status: BookingStatus.IN_QUEUE,
          triage_flagged: false,
          payment_status: PaymentStatus.UNPAID,
          created_at: new Date(),
          patient: user || { id: patientId, name: patientName, phone: patientPhone },
        };
        this.memoryBookings.set(bookingId, booking);
      }

      if (includeFollowupAddon && this.prisma.isConnected && booking?.id) {
        await this.prisma.auditLog
          .create({
            data: {
              user_id: patientId,
              action: 'BOOKING_FOLLOWUP_ADDON_SELECTED',
              target_record: `BOOKING:${booking.id}`,
            },
          })
          .catch(() => undefined);
      }

      const queueResult = requirePaymentBeforeQueue
        ? {
            queue_position: null,
            estimated_wait_minutes: null,
            awaiting_payment: true,
          }
        : await this.queueService.enqueuePatient(
            bookingId,
            patientId,
            patientName,
            patientPhone,
            triageData.chief_complaint,
          );

      return {
        booking,
        queue: queueResult,
        message: requirePaymentBeforeQueue
          ? 'Instant consultation reserved. Complete payment checkout to enter the live clinician queue.'
          : 'You have entered the instant consultation lobby. A doctor will connect with you shortly.',
      };
    } else {
      // Scheduled Slot Booking
      if (!dto.slot_id && !dto.slot_label) {
        throw new BadRequestException('Availability slot_id is required for scheduled bookings');
      }

      // Check slot availability atomically
      if (this.prisma.isConnected && dto.slot_id) {
        try {
          let resolvedSlotId = dto.slot_id;

          if (dto.slot_id.startsWith('dyn::')) {
            const parts = dto.slot_id.split('::');
            const dynDoctorId = parts[1];
            const startMs = Number(parts[2]);
            const durationMins = Number(parts[3]) || 30;
            if (!dynDoctorId || !Number.isFinite(startMs) || startMs <= Date.now()) {
              throw new BadRequestException('Selected dynamic availability slot is invalid or has expired');
            }
            const targetDoctorId = dto.doctor_id || dynDoctorId;
            if (targetDoctorId !== dynDoctorId) {
              throw new BadRequestException('Selected slot does not belong to the chosen clinician');
            }
            const { blockedPeriods } = await this.assertDoctorEligibleForCare(targetDoctorId);
            const slotStart = new Date(startMs);
            const slotEnd = new Date(startMs + durationMins * 60000);
            if (this.isSlotBlocked(slotStart, slotEnd, blockedPeriods)) {
              throw new BadRequestException('This clinician has blocked the selected date or time window');
            }

            const overlap = await this.prisma.availabilitySlot.findFirst({
              where: {
                doctor_id: targetDoctorId,
                is_booked: true,
                start_time: { lt: slotEnd },
                end_time: { gt: slotStart },
              },
              select: { id: true },
            });
            if (overlap) {
              throw new BadRequestException('This slot has already been reserved by another patient');
            }

            const createdSlot = await this.prisma.availabilitySlot.create({
              data: {
                id: crypto.randomUUID(),
                doctor_id: targetDoctorId,
                start_time: slotStart,
                end_time: slotEnd,
                is_booked: true,
              },
            });
            resolvedSlotId = createdSlot.id;
          } else {
            const slot = await this.prisma.availabilitySlot.findUnique({
              where: { id: dto.slot_id },
            });

            if (!slot) {
              throw new NotFoundException('Selected availability slot not found');
            }
            if (dto.doctor_id && slot.doctor_id !== dto.doctor_id) {
              throw new BadRequestException('Selected slot does not belong to the chosen clinician');
            }
            const { blockedPeriods } = await this.assertDoctorEligibleForCare(slot.doctor_id);
            if (this.isSlotBlocked(slot.start_time, slot.end_time, blockedPeriods)) {
              throw new BadRequestException('This slot falls inside a blocked period and cannot be booked');
            }
            if (slot.is_booked) {
              throw new BadRequestException('This slot has already been reserved by another patient');
            }

            // Mark slot as booked
            await this.prisma.availabilitySlot.update({
              where: { id: dto.slot_id },
              data: { is_booked: true },
            });
          }

          const booking = await this.prisma.booking.create({
            data: {
              id: bookingId,
              patient_id: patientId,
              doctor_id: dto.doctor_id,
              slot_id: resolvedSlotId,
              booking_type: dto.booking_type,
              is_followup: isFollowup,
              status: BookingStatus.PENDING,
              triage_flagged: false,
              payment_status: PaymentStatus.UNPAID,
            },
            include: {
              patient: true,
              doctor: true,
              slot: true,
            },
          });

          if (includeFollowupAddon && booking?.id) {
            await this.prisma.auditLog
              .create({
                data: {
                  user_id: patientId,
                  action: 'BOOKING_FOLLOWUP_ADDON_SELECTED',
                  target_record: `BOOKING:${booking.id}`,
                },
              })
              .catch(() => undefined);
          }

          return {
            booking,
            message: 'Scheduled consultation reserved. Proceed to payment verification to confirm.',
          };
        } catch (err: any) {
          if (
            err instanceof BadRequestException ||
            err instanceof NotFoundException ||
            err instanceof ForbiddenException
          ) {
            throw err;
          }
          this.logger.warn(`Prisma scheduled booking error: ${err?.message}`);
        }
      }

      // Memory fallback for scheduled slot
      const memSlot = dto.slot_id ? this.memorySlots.get(dto.slot_id) : null;
      if (memSlot && memSlot.is_booked) {
        throw new BadRequestException('This slot has already been reserved by another patient');
      }
      if (memSlot) memSlot.is_booked = true;

      const booking = {
        id: bookingId,
        patient_id: patientId,
        doctor_id: dto.doctor_id,
        slot_id: dto.slot_id || null,
        slot_label: dto.slot_label || null,
        consultation_mode: dto.consultation_mode || 'VIDEO',
        booking_type: dto.booking_type,
        is_followup: isFollowup,
        status: BookingStatus.PENDING,
        triage_flagged: false,
        payment_status: PaymentStatus.UNPAID,
        created_at: new Date(),
      };
      this.memoryBookings.set(bookingId, booking);

      return {
        booking,
        message: 'Scheduled consultation reserved. Proceed to payment verification to confirm.',
      };
    }
  }

  private async assertDoctorEligibleForInstantQueue(doctorId: string) {
    if (!this.prisma.isConnected) return;
    const profile = await this.prisma.doctorProfile
      .findUnique({
        where: { user_id: doctorId },
        select: { specialty: true, user: { select: { role: true } } },
      })
      .catch(() => null);
    if (!profile) return;
    const spec = (profile.specialty || '').toLowerCase();
    const isMentalHealth =
      profile.user?.role === Role.THERAPIST ||
      spec.includes('psychiatr') ||
      spec.includes('psycholog') ||
      spec.includes('counsel') ||
      spec.includes('therap') ||
      spec.includes('mental');
    if (isMentalHealth) {
      throw new ForbiddenException(
        'Mental health and therapy clinicians operate strictly on scheduled 45-minute calendar slots and cannot claim Instant Queue patients.',
      );
    }
  }

  /**
   * Active Doctor claims the next patient in the instant lobby queue
   */
  async claimNextFromQueue(doctorId: string) {
    if (this.prisma.isConnected) {
      await this.assertDoctorEligibleForCare(doctorId);
      await this.assertDoctorEligibleForInstantQueue(doctorId);

      // Atomic DB claim using optimistic updateMany guard so concurrent doctors cannot claim the same patient
      for (let attempt = 0; attempt < 3; attempt++) {
        const candidate = await this.prisma.booking.findFirst({
          where: {
            status: BookingStatus.IN_QUEUE,
            doctor_id: null,
            patient: { role: Role.PATIENT },
          },
          orderBy: { created_at: 'asc' },
          include: { patient: true },
        });
        if (!candidate) {
          return {
            claimed: false,
            message: 'No patients currently waiting in the instant lobby queue.',
          };
        }

        const claimedCount = await this.prisma.booking.updateMany({
          where: {
            id: candidate.id,
            status: BookingStatus.IN_QUEUE,
            doctor_id: null,
          },
          data: {
            doctor_id: doctorId,
            status: BookingStatus.CONFIRMED,
          },
        });
        if (claimedCount.count === 0) {
          continue; // Raced by another clinician; retry next candidate
        }

        await this.queueService.removePatient(candidate.id).catch(() => false);
        await this.paymentsService?.applyDoctorBonusOnInstantClaim(candidate.id, doctorId);
        const updatedBooking = await this.prisma.booking.findUnique({
          where: { id: candidate.id },
          include: { patient: true, doctor: true },
        });
        await this.prisma.consultation.upsert({
          where: { booking_id: candidate.id },
          create: {
            booking_id: candidate.id,
            mode: 'VIDEO',
            notes: {
              chief_complaint: 'Instant Consultation Queue',
              history_of_present_illness: '',
              assessment: '',
              plan: '',
            },
          },
          update: {},
        });

        this.logger.log(
          `Doctor ${doctorId} atomically claimed patient ${candidate.patient?.name} (Booking: ${candidate.id})`,
        );

        return {
          claimed: true,
          booking: updatedBooking,
          patient: {
            id: candidate.patient_id,
            name: candidate.patient?.name || 'Patient',
            phone: candidate.patient?.phone || '',
            chief_complaint: 'Instant Consultation Queue',
          },
          message:
            'Patient successfully claimed. You may now launch the video/audio consultation session.',
        };
      }

      return {
        claimed: false,
        message: 'No patients currently waiting in the instant lobby queue.',
      };
    }

    const queueItem = await this.queueService.claimNextPatient();
    if (!queueItem) {
      return {
        claimed: false,
        message: 'No patients currently waiting in the instant lobby queue.',
      };
    }

    const bookingId = queueItem.booking_id;
    let updatedBooking: any = null;

    if (this.prisma.isConnected) {
      try {
        updatedBooking = await this.prisma.booking.update({
          where: { id: bookingId },
          data: {
            doctor_id: doctorId,
            status: BookingStatus.CONFIRMED,
          },
          include: {
            patient: true,
            doctor: true,
          },
        });

        // Initialize consultation session
        await this.prisma.consultation.upsert({
          where: { booking_id: bookingId },
          create: {
            booking_id: bookingId,
            mode: 'VIDEO',
            notes: {
              chief_complaint: queueItem.chief_complaint,
              history_of_present_illness: '',
              assessment: '',
              plan: '',
            },
          },
          update: {},
        });
      } catch (err: any) {
        this.logger.warn(`Failed to update claimed booking in DB: ${err?.message}`);
      }
    }

    if (!updatedBooking) {
      const mem = this.memoryBookings.get(bookingId);
      if (mem) {
        mem.doctor_id = doctorId;
        mem.status = BookingStatus.CONFIRMED;
        updatedBooking = mem;
      } else {
        updatedBooking = {
          id: bookingId,
          patient_id: queueItem.patient_id,
          doctor_id: doctorId,
          status: BookingStatus.CONFIRMED,
          patient: { name: queueItem.patient_name, phone: queueItem.patient_phone },
        };
      }
    }

    this.logger.log(`Doctor ${doctorId} claimed patient ${queueItem.patient_name} (Booking: ${bookingId})`);

    return {
      claimed: true,
      booking: updatedBooking,
      patient: {
        id: queueItem.patient_id,
        name: queueItem.patient_name,
        phone: queueItem.patient_phone,
        chief_complaint: queueItem.chief_complaint,
      },
      message: 'Patient successfully claimed. You may now launch the video/audio consultation session.',
    };
  }

  /**
   * Get single booking by ID with resource authorization
   */
  async getBooking(bookingId: string, requester?: { id: string; role: string }) {
    const assertAuthorized = (b: any) => {
      if (!requester || requester.role === Role.ADMIN) return;
      const isOwner = b.patient_id === requester.id || b.doctor_id === requester.id;
      if (!isOwner) {
        throw new ForbiddenException('You are not authorized to access this booking');
      }
    };

    if (this.prisma.isConnected) {
      try {
        const booking = await this.prisma.booking.findUnique({
          where: { id: bookingId },
          include: {
            patient: true,
            doctor: true,
            slot: true,
            consultation: {
              include: { prescriptions: true },
            },
            payments: true,
          },
        });
        if (booking) {
          assertAuthorized(booking);
          return enrichBookingAttendance(booking);
        }
      } catch (err: any) {
        if (err instanceof ForbiddenException) throw err;
        this.logger.warn(`Failed to fetch booking: ${err?.message}`);
      }
    }

    const mem = this.memoryBookings.get(bookingId);
    if (mem) {
      assertAuthorized(mem);
      return mem;
    }

    throw new NotFoundException(`Booking ${bookingId} not found`);
  }

  /**
   * List bookings for a user
   */
  async getUserBookings(userId: string, role: string) {
    if (this.prisma.isConnected) {
      await this.lifecycleService?.sweepIfDue().catch(() => null);
      try {
        const whereClause =
          role === Role.DOCTOR || role === Role.LOCUM || role === Role.THERAPIST
            ? { doctor_id: userId }
            : { patient_id: userId };

        const rows = await this.prisma.booking.findMany({
          where: whereClause,
          include: {
            patient: { include: { patient_profile: true } },
            doctor: { include: { doctor_profile: true } },
            slot: true,
            consultation: { include: { prescriptions: true } },
            payments: true,
          },
          orderBy: { created_at: 'desc' },
        });
        return rows.map((row) => enrichBookingAttendance(row));
      } catch (err: any) {
        this.logger.warn(`Failed to list bookings: ${err?.message}`);
      }
    }

    // Memory fallback
    const list: any[] = [];
    for (const b of this.memoryBookings.values()) {
      if (b.patient_id === userId || b.doctor_id === userId) {
        list.push(
          enrichBookingAttendance({
            ...b,
            slot: b.slot || (b.slot_id ? this.memorySlots.get(b.slot_id) || null : null),
          }),
        );
      }
    }
    return list;
  }

  /**
   * Create doctor availability slot (supports ISO timestamps or frontend day + time_range)
   */
  async createSlot(doctorId: string, dto: CreateSlotDto) {
    const slotId = crypto.randomUUID();
    const startTime = dto.start_time ? new Date(dto.start_time) : new Date(Date.now() + 24 * 60 * 60 * 1000);
    const endTime = dto.end_time
      ? new Date(dto.end_time)
      : new Date(startTime.getTime() + (dto.slot_type === 'THERAPY_MANDATORY' ? 45 : 30) * 60 * 1000);

    if (startTime >= endTime) {
      throw new BadRequestException('Slot start_time must be strictly before end_time');
    }

    if (this.prisma.isConnected) {
      try {
        const created = await this.prisma.availabilitySlot.create({
          data: {
            id: slotId,
            doctor_id: doctorId,
            start_time: startTime,
            end_time: endTime,
            is_booked: false,
          },
        });
        return {
          ...created,
          day: dto.day,
          time_range: dto.time_range,
          slot_type: dto.slot_type || 'GENERAL',
        };
      } catch (err: any) {
        this.logger.warn(`Prisma createSlot error: ${err?.message}`);
      }
    }

    const memSlot = {
      id: slotId,
      doctor_id: doctorId,
      start_time: startTime,
      end_time: endTime,
      day: dto.day,
      time_range: dto.time_range,
      slot_type: dto.slot_type || 'GENERAL',
      is_booked: false,
    };
    this.memorySlots.set(slotId, memSlot);
    return memSlot;
  }

  private async assertDoctorEligibleForCare(doctorId: string): Promise<{ blockedPeriods: any[] }> {
    const profile = await this.prisma.doctorProfile
      .findUnique({
        where: { user_id: doctorId },
        include: {
          user: { select: { is_suspended: true } },
        },
      })
      .catch(() => null);

    if (!profile || profile.verification_status !== VerificationStatus.VERIFIED) {
      throw new ForbiddenException(
        'Clinician verification is required before accepting bookings or claiming patients.',
      );
    }
    if (profile.user?.is_suspended) {
      throw new ForbiddenException('This clinician account is currently suspended.');
    }

    const sched = (profile.availability_schedule as any) || {};
    if (sched.consultations_paused === true) {
      throw new BadRequestException(
        'This clinician has temporarily paused consultations and is unavailable for booking.',
      );
    }

    return {
      blockedPeriods: Array.isArray(sched.blocked_periods) ? sched.blocked_periods : [],
    };
  }

  private isSlotBlocked(slotStart: Date, slotEnd: Date, blockedPeriods: any[]): boolean {
    if (!Array.isArray(blockedPeriods) || blockedPeriods.length === 0) return false;
    const sMs = slotStart.getTime();
    const eMs = slotEnd.getTime();
    for (const bp of blockedPeriods) {
      if (!bp?.start_date) continue;
      const startTimeStr = bp.start_time || '00:00';
      const endTimeStr = bp.end_time || '23:59';
      const endDateStr = bp.end_date || bp.start_date;
      const bStart = new Date(`${bp.start_date}T${startTimeStr}:00+01:00`).getTime();
      const bEnd = new Date(`${endDateStr}T${endTimeStr}:59+01:00`).getTime();
      if (Number.isFinite(bStart) && Number.isFinite(bEnd) && sMs < bEnd && eMs > bStart) {
        return true;
      }
    }
    return false;
  }

  private parseTimeParts(timeStr: string | undefined, fallbackH: number, fallbackM: number) {
    if (!timeStr) return { hh: fallbackH, mm: fallbackM };
    const m = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})/);
    if (!m) return { hh: fallbackH, mm: fallbackM };
    const hh = Math.min(23, Math.max(0, Number(m[1])));
    const mm = Math.min(59, Math.max(0, Number(m[2])));
    return { hh, mm };
  }

  private buildDynamicWeeklySlots(
    doctorId: string,
    sched: Record<string, any>,
    blockedPeriods: any[],
    occupiedRanges: Array<{ startMs: number; endMs: number }>,
  ) {
    const WEEKDAYS = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    const activeDays: string[] =
      Array.isArray(sched?.days) && sched.days.length > 0
        ? sched.days
        : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const cfg = sched?.schedule_config || {};
    const isCustom = cfg.mode === 'CUSTOM';

    let fallbackStart = '09:00';
    let fallbackEnd = '17:00';
    if (typeof sched?.shift_hours === 'string' && sched.shift_hours.includes('-')) {
      const [s, e] = sched.shift_hours.split('-').map((x: string) => x.trim());
      if (s && /^\d{1,2}:\d{2}/.test(s)) fallbackStart = s.slice(0, 5);
      if (e && /^\d{1,2}:\d{2}/.test(e)) fallbackEnd = e.slice(0, 5);
    }

    const uniformStart = cfg.uniform_start || fallbackStart;
    const uniformEnd = cfg.uniform_end || fallbackEnd;
    const uniformDuration = Math.min(120, Math.max(15, Number(cfg.uniform_slot_duration) || 30));

    const results: any[] = [];
    const nowMs = Date.now();
    // Anchor calendar dates in WAT (+01:00) so patient scheduling matches Nigerian local hours
    const watNow = new Date(nowMs + 3600_000);

    for (let dayOffset = 0; dayOffset < 45; dayOffset++) {
      const target = new Date(watNow.getTime() + dayOffset * 86400_000);
      const yyyy = target.getUTCFullYear();
      const mm = String(target.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(target.getUTCDate()).padStart(2, '0');
      const dateStr = `${yyyy}-${mm}-${dd}`;
      const weekdayName = WEEKDAYS[target.getUTCDay()] || 'Monday';

      if (!activeDays.includes(weekdayName)) continue;

      const dayConf = cfg.day_schedules?.[weekdayName] || {};
      const startRaw = isCustom
        ? dayConf.start_time || dayConf.start || uniformStart
        : uniformStart;
      const endRaw = isCustom ? dayConf.end_time || dayConf.end || uniformEnd : uniformEnd;
      const durationMins = isCustom
        ? Math.min(120, Math.max(15, Number(dayConf.slot_duration) || uniformDuration))
        : uniformDuration;

      const sParts = this.parseTimeParts(startRaw, 9, 0);
      const eParts = this.parseTimeParts(endRaw, 17, 0);
      const sPad = `${String(sParts.hh).padStart(2, '0')}:${String(sParts.mm).padStart(2, '0')}`;
      const ePad = `${String(eParts.hh).padStart(2, '0')}:${String(eParts.mm).padStart(2, '0')}`;

      const windowStartMs = new Date(`${dateStr}T${sPad}:00+01:00`).getTime();
      const windowEndMs = new Date(`${dateStr}T${ePad}:00+01:00`).getTime();
      if (!Number.isFinite(windowStartMs) || !Number.isFinite(windowEndMs) || windowEndMs <= windowStartMs) {
        continue;
      }

      const stepMs = durationMins * 60000;
      for (let cursor = windowStartMs; cursor + stepMs <= windowEndMs; cursor += stepMs) {
        const slotEndMs = cursor + stepMs;
        if (cursor <= nowMs + 60_000) continue;

        const slotStart = new Date(cursor);
        const slotEnd = new Date(slotEndMs);
        if (this.isSlotBlocked(slotStart, slotEnd, blockedPeriods)) continue;

        const isOccupied = occupiedRanges.some(
          (r) => cursor < r.endMs && slotEndMs > r.startMs,
        );
        if (isOccupied) continue;

        results.push({
          id: `dyn::${doctorId}::${cursor}::${durationMins}`,
          doctor_id: doctorId,
          start_time: slotStart.toISOString(),
          end_time: slotEnd.toISOString(),
          duration_minutes: durationMins,
          is_booked: false,
          source: 'WEEKLY_AVAILABILITY',
        });
      }
    }

    return results;
  }

  /**
   * Get doctor availability slots dynamically from Weekly Availability,
   * automatically excluding booked consultations and blocked dates/durations/periods.
   */
  async getDoctorSlots(doctorId: string) {
    if (this.prisma.isConnected) {
      try {
        const [allSlots, profile] = await Promise.all([
          this.prisma.availabilitySlot.findMany({
            where: {
              doctor_id: doctorId,
              start_time: { gte: new Date() },
            },
            orderBy: { start_time: 'asc' },
          }),
          this.prisma.doctorProfile
            .findUnique({
              where: { user_id: doctorId },
              include: { user: { select: { is_suspended: true } } },
            })
            .catch(() => null),
        ]);

        if (
          !profile ||
          profile.verification_status !== VerificationStatus.VERIFIED ||
          profile.user?.is_suspended
        ) {
          return [];
        }

        const sched = (profile.availability_schedule as any) || {};
        if (sched.consultations_paused === true) {
          return [];
        }

        const blocked = Array.isArray(sched.blocked_periods) ? sched.blocked_periods : [];
        const occupiedRanges = allSlots
          .filter((s) => s.is_booked)
          .map((s) => ({
            startMs: new Date(s.start_time).getTime(),
            endMs: new Date(s.end_time).getTime(),
          }));

        const openManualSlots = allSlots.filter(
          (slot) => !slot.is_booked && !this.isSlotBlocked(slot.start_time, slot.end_time, blocked),
        );

        const dynamicSlots = this.buildDynamicWeeklySlots(doctorId, sched, blocked, [
          ...occupiedRanges,
          ...openManualSlots.map((s) => ({
            startMs: new Date(s.start_time).getTime(),
            endMs: new Date(s.end_time).getTime(),
          })),
        ]);

        return [...openManualSlots, ...dynamicSlots].sort(
          (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime(),
        );
      } catch (err: any) {
        this.logger.warn(`Prisma getDoctorSlots error: ${err?.message}`);
      }
    }

    const slots: any[] = [];
    for (const s of this.memorySlots.values()) {
      if (s.doctor_id === doctorId && !s.is_booked) {
        slots.push(s);
      }
    }
    return slots;
  }

  private matchesSpecialtyFilter(doctorSpecialty: string | null | undefined, requested?: string): boolean {
    if (!requested || !requested.trim()) return true;
    const req = requested.trim().toLowerCase().replace(/[’']/g, "'").replace(/-/g, ' ');
    const doc = (doctorSpecialty || '').trim().toLowerCase().replace(/[’']/g, "'").replace(/-/g, ' ');
    if (req === 'therapy' || req === 'mental health' || req === 'mental behavioral') {
      return (
        doc.includes('psychiatr') ||
        doc.includes('psycholog') ||
        doc.includes('counsel') ||
        doc.includes('therap') ||
        doc.includes('mental')
      );
    }
    if (req === 'gp' || req.includes('general practice') || req.includes('general practitioner')) {
      return (
        !doc ||
        doc.includes('general') ||
        doc === 'gp' ||
        doc.includes('primary care') ||
        doc.includes('internal medicine')
      );
    }
    if (req.includes('family')) return doc.includes('family');
    if (req.includes('psychiatr')) return doc.includes('psychiatr');
    if (req.includes('counsel')) return doc.includes('counsel');
    if (req.includes('psycholog')) return doc.includes('psycholog');
    if (req.includes('cardiol')) return doc.includes('cardiol');
    if (req.includes('pediatr') || req.includes('paediatr')) return doc.includes('pediatr') || doc.includes('paediatr');
    if (req.includes('ent') || req.includes('allergy') || req.includes('otorhino')) {
      return doc.includes('ent') || doc.includes('allergy') || doc.includes('otorhino');
    }
    if (req.includes('dent')) return doc.includes('dent');
    if (req.includes('diet') || req.includes('nutrit')) return doc.includes('diet') || doc.includes('nutrit');
    if (req.includes('neurol')) return doc.includes('neurol');
    if (req.includes('women') || req.includes('woman') || req.includes('gynaec') || req.includes('gynec')) {
      return doc.includes('women') || doc.includes('woman') || doc.includes('gynaec') || doc.includes('gynec') || doc.includes('ob/gyn');
    }
    if (req.includes('pain') || req.includes('musculo') || req.includes('rheumat')) {
      return doc.includes('pain') || doc.includes('musculo') || doc.includes('rheumat');
    }
    if (req.includes('urol')) return doc.includes('urol');
    if (req.includes('dermat')) return doc.includes('dermat');
    if (req.includes('gastro')) return doc.includes('gastro');
    if (req.includes('oncol')) return doc.includes('oncol');
    return doc.includes(req);
  }

  /**
   * Lists VERIFIED doctors/therapists filterable by specialty, language, and availability.
   * Sanitizes private onboarding/payout metadata and excludes suspended or paused clinicians.
   */
  async listVerifiedDoctors(filters: {
    specialty?: string;
    language?: string;
    availability?: string;
  }) {
    if (!this.prisma.isConnected) {
      return [];
    }

    const profiles = await this.prisma.doctorProfile.findMany({
      where: {
        verification_status: VerificationStatus.VERIFIED,
        ...(filters.language ? { languages: { has: filters.language } } : {}),
        ...(filters.availability === 'online' ? { is_online: true } : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            public_id: true,
            name: true,
            role: true,
            is_suspended: true,
          },
        },
      },
    });

    return profiles
      .filter((p) => {
        if (p.user?.is_suspended) return false;
        const sched = (p.availability_schedule as any) || {};
        if (sched.consultations_paused === true) return false;
        return this.matchesSpecialtyFilter(p.specialty, filters.specialty);
      })
      .map((p) => {
        const sched = (p.availability_schedule as any) || {};
        return {
          id: p.id,
          user_id: p.user_id,
          specialty: p.specialty,
          is_locum: p.is_locum,
          mdcn_license_number: p.mdcn_license_number,
          medical_degree_details: p.medical_degree_details,
          years_experience: p.years_experience,
          is_online: p.is_online,
          bio: p.bio,
          languages: p.languages,
          consultation_fee: p.consultation_fee,
          followup_fee: p.followup_fee,
          verification_status: p.verification_status,
          availability_schedule: {
            days: Array.isArray(sched.days) ? sched.days : undefined,
            shift_hours: sched.shift_hours,
            schedule_config: sched.schedule_config,
            blocked_periods: Array.isArray(sched.blocked_periods) ? sched.blocked_periods : [],
            consultations_paused: Boolean(sched.consultations_paused),
          },
          user: p.user,
        };
      });
  }

  /**
   * Claims a specific waiting patient (or next FIFO if bookingId === 'next')
   */
  async claimSpecificOrNextFromQueue(doctorId: string, bookingId: string) {
    if (this.prisma.isConnected) {
      await this.assertDoctorEligibleForCare(doctorId);
      await this.assertDoctorEligibleForInstantQueue(doctorId);
    }

    if (bookingId === 'next') {
      return this.claimNextFromQueue(doctorId);
    }

    const status = await this.queueService.getQueueStatus();
    const target = status.items.find((item) => item.booking_id === bookingId);
    if (!target) {
      return this.claimNextFromQueue(doctorId);
    }

    await this.queueService.removePatient(bookingId);

    let updatedBooking: any = null;
    let consultation: any = null;
    if (this.prisma.isConnected) {
      updatedBooking = await this.prisma.booking.update({
        where: { id: bookingId },
        data: { doctor_id: doctorId, status: BookingStatus.CONFIRMED },
        include: { patient: true, doctor: true },
      });
      consultation = await this.prisma.consultation
        .upsert({
          where: { booking_id: bookingId },
          create: {
            id: crypto.randomUUID(),
            booking_id: bookingId,
            start_time: new Date(),
            mode: 'VIDEO',
          },
          update: {},
        })
        .catch(() => null);
      await this.paymentsService?.applyDoctorBonusOnInstantClaim(bookingId, doctorId);
    } else {
      const mem = this.memoryBookings.get(bookingId);
      if (mem) {
        mem.doctor_id = doctorId;
        mem.status = BookingStatus.CONFIRMED;
        updatedBooking = mem;
      } else {
        updatedBooking = { id: bookingId, doctor_id: doctorId, status: BookingStatus.CONFIRMED };
      }
    }

    return {
      claimed: true,
      booking: updatedBooking,
      consultation,
      patient: {
        id: target.patient_id,
        name: target.patient_name,
        phone: target.patient_phone,
        chief_complaint: target.chief_complaint,
      },
    };
  }

  /**
   * Cancels an unstarted booking and releases locked calendar slots / queue entries
   */
  async cancelBooking(bookingId: string, userId: string, userRole: string, reason?: string) {
    await this.queueService.removePatient(bookingId);

    if (this.prisma.isConnected) {
      const booking = await this.prisma.booking.findUnique({
        where: { id: bookingId },
        include: { slot: true },
      });
      if (!booking) {
        throw new NotFoundException(`Booking ${bookingId} not found`);
      }
      if (
        userRole !== Role.ADMIN &&
        booking.patient_id !== userId &&
        booking.doctor_id !== userId
      ) {
        throw new ForbiddenException('You are not authorized to cancel this booking');
      }
      if (booking.status === BookingStatus.COMPLETED) {
        throw new BadRequestException('Cannot cancel an already completed booking');
      }

      if (booking.slot_id) {
        await this.prisma.availabilitySlot.update({
          where: { id: booking.slot_id },
          data: { is_booked: false },
        });
      }

      const cancelled = await this.prisma.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CANCELLED },
        include: {
          doctor: { include: { doctor_profile: true } },
          slot: true,
        },
      });
      await this.prisma.auditLog
        .create({
          data: {
            user_id: userId,
            action: 'BOOKING_CANCELLED',
            target_record: JSON.stringify({
              booking_id: bookingId,
              reason: reason?.trim() || 'Patient/Clinician cancellation',
            }),
          },
        })
        .catch(() => undefined);
      return { success: true, booking: cancelled, reason: reason?.trim() || null };
    }

    const mem = this.memoryBookings.get(bookingId);
    if (!mem) {
      throw new NotFoundException(`Booking ${bookingId} not found`);
    }
    if (
      userRole !== Role.ADMIN &&
      mem.patient_id !== userId &&
      mem.doctor_id !== userId
    ) {
      throw new ForbiddenException('You are not authorized to cancel this booking');
    }
    if (mem.slot_id && this.memorySlots.has(mem.slot_id)) {
      this.memorySlots.get(mem.slot_id).is_booked = false;
    }
    mem.status = BookingStatus.CANCELLED;
    return { success: true, booking: mem, reason: reason?.trim() || null };
  }

  /**
   * Reschedules an upcoming booking to a new available slot
   */
  async rescheduleBooking(
    bookingId: string,
    userId: string,
    userRole: string,
    body: { slot_id: string; doctor_id?: string },
  ) {
    const newSlotIdRaw = body?.slot_id?.trim();
    if (!newSlotIdRaw) {
      throw new BadRequestException('A new slot_id is required to reschedule this appointment.');
    }

    await this.queueService.removePatient(bookingId).catch(() => false);

    if (this.prisma.isConnected) {
      const booking = await this.prisma.booking.findUnique({
        where: { id: bookingId },
        include: { slot: true, consultation: true },
      });
      if (!booking) {
        throw new NotFoundException(`Booking ${bookingId} not found`);
      }
      if (userRole !== Role.ADMIN && booking.patient_id !== userId) {
        throw new ForbiddenException('You are not authorized to reschedule this appointment.');
      }
      if (
        booking.status === BookingStatus.COMPLETED ||
        booking.status === BookingStatus.CANCELLED ||
        booking.status === BookingStatus.REDIRECTED
      ) {
        throw new BadRequestException(
          `Cannot reschedule a booking with status ${booking.status}.`,
        );
      }
      if (booking.consultation?.start_time) {
        throw new BadRequestException(
          'Cannot reschedule a consultation after the clinical session has started.',
        );
      }

      const targetDoctorId = body.doctor_id || booking.doctor_id;
      let resolvedSlotId = newSlotIdRaw;
      let finalDoctorId = targetDoctorId;

      if (newSlotIdRaw.startsWith('dyn::')) {
        const parts = newSlotIdRaw.split('::');
        const dynDoctorId = parts[1];
        const startMs = Number(parts[2]);
        const durationMins = Number(parts[3]) || 30;
        if (!dynDoctorId || !Number.isFinite(startMs) || startMs <= Date.now()) {
          throw new BadRequestException('Selected dynamic availability slot is invalid or has expired.');
        }
        if (targetDoctorId && targetDoctorId !== dynDoctorId) {
          throw new BadRequestException('Selected slot does not belong to the chosen clinician.');
        }
        finalDoctorId = dynDoctorId;
        const { blockedPeriods } = await this.assertDoctorEligibleForCare(dynDoctorId);
        const slotStart = new Date(startMs);
        const slotEnd = new Date(startMs + durationMins * 60000);
        if (this.isSlotBlocked(slotStart, slotEnd, blockedPeriods)) {
          throw new BadRequestException('This clinician has blocked the selected date or time window.');
        }
        const overlap = await this.prisma.availabilitySlot.findFirst({
          where: {
            doctor_id: dynDoctorId,
            is_booked: true,
            id: booking.slot_id ? { not: booking.slot_id } : undefined,
            start_time: { lt: slotEnd },
            end_time: { gt: slotStart },
          },
          select: { id: true },
        });
        if (overlap) {
          throw new BadRequestException('This time slot has already been reserved.');
        }

        const createdSlot = await this.prisma.availabilitySlot.create({
          data: {
            id: crypto.randomUUID(),
            doctor_id: dynDoctorId,
            start_time: slotStart,
            end_time: slotEnd,
            is_booked: true,
          },
        });
        resolvedSlotId = createdSlot.id;
      } else {
        const nextSlot = await this.prisma.availabilitySlot.findUnique({
          where: { id: newSlotIdRaw },
        });
        if (!nextSlot) {
          throw new NotFoundException('Selected availability slot not found.');
        }
        if (targetDoctorId && nextSlot.doctor_id !== targetDoctorId) {
          throw new BadRequestException('Selected slot does not belong to the chosen clinician.');
        }
        finalDoctorId = nextSlot.doctor_id;
        const { blockedPeriods } = await this.assertDoctorEligibleForCare(nextSlot.doctor_id);
        if (this.isSlotBlocked(nextSlot.start_time, nextSlot.end_time, blockedPeriods)) {
          throw new BadRequestException('This slot falls inside a blocked period.');
        }
        if (nextSlot.is_booked && nextSlot.id !== booking.slot_id) {
          throw new BadRequestException('This time slot has already been reserved.');
        }
        await this.prisma.availabilitySlot.update({
          where: { id: nextSlot.id },
          data: { is_booked: true },
        });
      }

      if (booking.slot_id && booking.slot_id !== resolvedSlotId) {
        await this.prisma.availabilitySlot
          .update({
            where: { id: booking.slot_id },
            data: { is_booked: false },
          })
          .catch(() => undefined);
      }

      const nextStatus =
        booking.payment_status === PaymentStatus.PAID ? BookingStatus.CONFIRMED : booking.status;
      const nextType =
        booking.booking_type === BookingType.INSTANT_QUEUE
          ? BookingType.SCHEDULED
          : booking.booking_type;

      const updated = await this.prisma.booking.update({
        where: { id: bookingId },
        data: {
          doctor_id: finalDoctorId || booking.doctor_id,
          slot_id: resolvedSlotId,
          booking_type: nextType,
          status: nextStatus,
        },
        include: {
          patient: true,
          doctor: { include: { doctor_profile: true } },
          slot: true,
          consultation: { include: { prescriptions: true } },
          payments: true,
        },
      });

      await this.prisma.auditLog
        .create({
          data: {
            user_id: userId,
            action: 'BOOKING_RESCHEDULED',
            target_record: JSON.stringify({
              booking_id: bookingId,
              previous_slot_id: booking.slot_id,
              new_slot_id: resolvedSlotId,
              doctor_id: finalDoctorId,
            }),
          },
        })
        .catch(() => undefined);

      // Clear stale reminder logs so 45m & 5m reminders fire for the new slot
      await this.prisma.auditLog
        .deleteMany({
          where: {
            target_record: `BOOKING:${bookingId}`,
            action: { in: ['APPOINTMENT_REMINDER_45M_SENT', 'APPOINTMENT_REMINDER_5M_SENT'] },
          },
        })
        .catch(() => undefined);

      const previousStartIso = booking.slot?.start_time ? booking.slot.start_time.toISOString() : null;
      const newStartIso = updated.slot?.start_time
        ? updated.slot.start_time.toISOString()
        : new Date().toISOString();
      const newSlotLabel = new Date(newStartIso).toLocaleString('en-NG', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Africa/Lagos',
      });
      const nowIso = new Date().toISOString();

      if (updated.doctor_id) {
        const patientName = updated.patient?.name || 'Patient';
        const patientPublicId = updated.patient?.public_id || 'PAT';
        await this.prisma.auditLog
          .create({
            data: {
              user_id: updated.doctor_id,
              action: 'USER_NOTIFICATION_EVENT',
              target_record: JSON.stringify({
                category: 'REMINDER',
                title: 'Appointment Rescheduled by Patient',
                message: `${patientName} (${patientPublicId}) rescheduled their appointment to ${newSlotLabel} WAT.`,
                timestamp: nowIso,
                bookingId,
                href: `/consultations?booking=${encodeURIComponent(bookingId)}`,
                ctaLabel: 'View Appointment',
              }),
            },
          })
          .catch(() => undefined);

        if (updated.doctor) {
          await this.notifications
            ?.notifyAppointmentRescheduled({
              bookingId,
              doctorName: updated.doctor.name,
              doctorEmail: updated.doctor.email,
              doctorFcmToken: updated.doctor.fcm_token,
              patientName,
              patientPublicId,
              previousStartIso,
              newStartIso,
            })
            .catch((err) =>
              this.logger.warn(`Failed to notify doctor of reschedule: ${err?.message}`),
            );
        }
      }

      if (updated.patient_id) {
        await this.prisma.auditLog
          .create({
            data: {
              user_id: updated.patient_id,
              action: 'USER_NOTIFICATION_EVENT',
              target_record: JSON.stringify({
                category: 'REMINDER',
                title: 'Appointment Rescheduled',
                message: `Your appointment${
                  updated.doctor?.name ? ` with ${updated.doctor.name}` : ''
                } has been rescheduled to ${newSlotLabel} WAT.`,
                timestamp: nowIso,
                bookingId,
                href: `/book?booking=${encodeURIComponent(bookingId)}`,
                ctaLabel: 'View Appointment',
              }),
            },
          })
          .catch(() => undefined);
      }

      return {
        success: true,
        booking: updated,
        message: 'Appointment rescheduled successfully.',
      };
    }

    const mem = this.memoryBookings.get(bookingId);
    if (!mem) {
      throw new NotFoundException(`Booking ${bookingId} not found`);
    }
    if (userRole !== Role.ADMIN && mem.patient_id !== userId) {
      throw new ForbiddenException('You are not authorized to reschedule this appointment.');
    }
    const previousStartIso = mem.slot?.start_time
      ? new Date(mem.slot.start_time).toISOString()
      : null;
    const nextMemSlot = this.memorySlots.get(newSlotIdRaw);
    if (nextMemSlot && nextMemSlot.is_booked && nextMemSlot.id !== mem.slot_id) {
      throw new BadRequestException('This time slot has already been reserved.');
    }
    if (mem.slot_id && this.memorySlots.has(mem.slot_id) && mem.slot_id !== newSlotIdRaw) {
      this.memorySlots.get(mem.slot_id).is_booked = false;
    }
    if (nextMemSlot) {
      nextMemSlot.is_booked = true;
      mem.slot = nextMemSlot;
      mem.doctor_id = nextMemSlot.doctor_id;
    } else if (body.doctor_id) {
      mem.doctor_id = body.doctor_id;
    }
    mem.slot_id = newSlotIdRaw;
    if (mem.booking_type === BookingType.INSTANT_QUEUE) {
      mem.booking_type = BookingType.SCHEDULED;
    }
    if (mem.doctor_id) {
      const newStartIso = mem.slot?.start_time
        ? new Date(mem.slot.start_time).toISOString()
        : new Date().toISOString();
      await this.notifications
        ?.notifyAppointmentRescheduled({
          bookingId,
          doctorName: mem.doctor?.name,
          doctorEmail: mem.doctor?.email,
          doctorFcmToken: mem.doctor?.fcm_token,
          patientName: mem.patient?.name || 'Patient',
          patientPublicId: mem.patient?.public_id || null,
          previousStartIso,
          newStartIso,
        })
        .catch(() => undefined);
    }
    return {
      success: true,
      booking: mem,
      message: 'Appointment rescheduled successfully.',
    };
  }
}
