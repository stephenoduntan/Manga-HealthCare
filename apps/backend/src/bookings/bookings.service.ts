import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { BookingStatus, BookingType, PaymentStatus, Role, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { TriageService } from '../triage/triage.service';
import { QueueService } from './queue.service';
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
      (dto.specialty?.toLowerCase().includes('therap') || dto.specialty?.toLowerCase().includes('mental'))
    ) {
      throw new BadRequestException(
        'Therapy sessions require in-depth clinical intake and must use scheduled calendar slots (THERAPY_MANDATORY_SLOT). Instant queue is not permitted for therapy.',
      );
    }

    // 4. Check for 14-day follow-up discount eligibility
    let isFollowup = dto.is_followup ?? false;
    if (!isFollowup && dto.doctor_id && this.prisma.isConnected) {
      try {
        const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
        const priorConsultation = await this.prisma.booking.findFirst({
          where: {
            patient_id: patientId,
            doctor_id: dto.doctor_id,
            status: BookingStatus.COMPLETED,
            created_at: { gte: fourteenDaysAgo },
          },
        });
        if (priorConsultation) {
          isFollowup = true;
          this.logger.log(`Patient ${patientId} qualified for reduced follow-up fee with doctor ${dto.doctor_id}`);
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

  /**
   * Active Doctor claims the next patient in the instant lobby queue
   */
  async claimNextFromQueue(doctorId: string) {
    if (this.prisma.isConnected) {
      await this.assertDoctorEligibleForCare(doctorId);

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
          return booking;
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
      try {
        const whereClause =
          role === Role.DOCTOR || role === Role.LOCUM || role === Role.THERAPIST
            ? { doctor_id: userId }
            : { patient_id: userId };

        return await this.prisma.booking.findMany({
          where: whereClause,
          include: {
            patient: true,
            doctor: true,
            slot: true,
            consultation: true,
            payments: true,
          },
          orderBy: { created_at: 'desc' },
        });
      } catch (err: any) {
        this.logger.warn(`Failed to list bookings: ${err?.message}`);
      }
    }

    // Memory fallback
    const list: any[] = [];
    for (const b of this.memoryBookings.values()) {
      if (b.patient_id === userId || b.doctor_id === userId) {
        list.push(b);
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

    for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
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

  /**
   * Lists VERIFIED doctors/therapists filterable by specialty, language, and availability
   * Excludes clinicians who have paused consultations or blocked all today's slots.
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
        ...(filters.specialty
          ? { specialty: { contains: filters.specialty, mode: 'insensitive' } }
          : {}),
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

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    return profiles.filter((p) => {
      if (p.user?.is_suspended) return false;
      const sched = (p.availability_schedule as any) || {};
      if (sched.consultations_paused === true) return false;
      const blocked = Array.isArray(sched.blocked_periods) ? sched.blocked_periods : [];
      const blockedFullDayToday = blocked.some(
        (bp: any) =>
          bp?.start_date &&
          bp.start_date <= todayStr &&
          (bp.end_date || bp.start_date) >= todayStr &&
          !bp.start_time &&
          !bp.end_time,
      );
      return !blockedFullDayToday;
    });
  }

  /**
   * Claims a specific waiting patient (or next FIFO if bookingId === 'next')
   */
  async claimSpecificOrNextFromQueue(doctorId: string, bookingId: string) {
    if (this.prisma.isConnected) {
      await this.assertDoctorEligibleForCare(doctorId);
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
    if (this.prisma.isConnected) {
      updatedBooking = await this.prisma.booking.update({
        where: { id: bookingId },
        data: { doctor_id: doctorId, status: BookingStatus.CONFIRMED },
        include: { patient: true, doctor: true },
      });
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
  async cancelBooking(bookingId: string, userId: string, userRole: string) {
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
      });
      return { success: true, booking: cancelled };
    }

    const mem = this.memoryBookings.get(bookingId);
    if (!mem) {
      throw new NotFoundException(`Booking ${bookingId} not found`);
    }
    if (mem.slot_id && this.memorySlots.has(mem.slot_id)) {
      this.memorySlots.get(mem.slot_id).is_booked = false;
    }
    mem.status = BookingStatus.CANCELLED;
    return { success: true, booking: mem };
  }
}
