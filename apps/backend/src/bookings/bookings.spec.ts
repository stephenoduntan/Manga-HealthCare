import { Test, TestingModule } from '@nestjs/testing';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';
import { BookingsService } from './bookings.service';
import { QueueService } from './queue.service';
import { AppointmentLifecycleService } from './appointment-lifecycle.service';
import { TriageService } from '../triage/triage.service';
import { RedisService } from '../common/redis/redis.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { BookingStatus, BookingType, PaymentProvider, PaymentRecordStatus, PaymentStatus } from '@prisma/client';
import { ForbiddenException, BadRequestException } from '@nestjs/common';

describe('BookingsService & QueueService (Instant Lobby & Therapy Rules)', () => {
  let bookingsService: BookingsService;
  let queueService: QueueService;
  let triageService: TriageService;
  let redisService: RedisService;
  let validClearanceToken: string;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        JwtModule.register({
          secret: 'test-booking-jwt-secret-2026',
          signOptions: { expiresIn: '30m' },
        }),
      ],
      providers: [
        BookingsService,
        QueueService,
        TriageService,
        RedisService,
        {
          provide: PrismaService,
          useValue: {
            isConnected: false,
          },
        },
      ],
    }).compile();

    bookingsService = module.get<BookingsService>(BookingsService);
    queueService = module.get<QueueService>(QueueService);
    triageService = module.get<TriageService>(TriageService);
    redisService = module.get<RedisService>(RedisService);

    await redisService.onModuleInit();

    // Generate a valid clearance token
    const triageRes = await triageService.evaluate({
      patient_id: 'patient-uuid-101',
      selected_red_flags: [],
      chief_complaint: 'Non-emergency rash and headache',
    });
    validClearanceToken = triageRes.triage_clearance_token!;
  });

  it('should block booking creation if triage clearance token is missing or invalid', async () => {
    await expect(
      bookingsService.createBooking('patient-uuid-101', {
        triage_clearance_token: 'invalid-or-fake-token',
        booking_type: BookingType.INSTANT_QUEUE,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should push patient into Instant Lobby Queue ("Talk to Doctor Now") and calculate wait time', async () => {
    const res: any = await bookingsService.createBooking('patient-uuid-101', {
      triage_clearance_token: validClearanceToken,
      booking_type: BookingType.INSTANT_QUEUE,
    });

    expect(res.booking).toBeDefined();
    expect(res.queue).toBeDefined();
    expect(res.queue.queue_position).toBeGreaterThanOrEqual(1);
    expect(res.queue.estimated_wait_minutes).toBe(res.queue.queue_position * 4);
  });

  it('should trigger LOCUM_SURGE_ALERT when queue wait exceeds 7 minutes or queue spikes (>3)', async () => {
    // Add multiple patients into queue to simulate surge
    for (let i = 1; i <= 4; i++) {
      const triage = await triageService.evaluate({
        patient_id: `patient-surge-${i}`,
        selected_red_flags: [],
        chief_complaint: `General malaise ${i}`,
      });
      await bookingsService.createBooking(`patient-surge-${i}`, {
        triage_clearance_token: triage.triage_clearance_token!,
        booking_type: BookingType.INSTANT_QUEUE,
      });
    }

    const queueStatus = await queueService.getQueueStatus();
    expect(queueStatus.queue_length).toBeGreaterThanOrEqual(4);
    expect(queueStatus.estimated_wait_minutes).toBeGreaterThan(7);
    expect(queueStatus.is_surge).toBe(true);

    const alerts = queueService.getSurgeAlerts();
    expect(alerts.active_surge).toBeDefined();
    expect(alerts.active_surge?.message).toContain('LOCUM_SURGE_ALERT');
  });

  it('should allow an active doctor to claim the next patient from queue', async () => {
    // First ensure a patient is in the queue
    await bookingsService.createBooking('patient-to-claim', {
      triage_clearance_token: validClearanceToken,
      booking_type: BookingType.INSTANT_QUEUE,
    });

    const claimRes = await bookingsService.claimNextFromQueue('doctor-uuid-999');
    expect(claimRes.claimed).toBe(true);
    expect(claimRes.booking).toBeDefined();
    expect(claimRes.booking.doctor_id).toBe('doctor-uuid-999');
  });

  it('PRD Therapy Rule: should reject instant queue for therapy sessions and enforce scheduled slots', async () => {
    // Attempting INSTANT_QUEUE for therapy
    await expect(
      bookingsService.createBooking('patient-uuid-therapy', {
        triage_clearance_token: validClearanceToken,
        booking_type: BookingType.INSTANT_QUEUE,
        specialty: 'Mental Health & Therapy',
      }),
    ).rejects.toThrow(BadRequestException);

    // Attempting THERAPY_MANDATORY_SLOT without slot_id
    await expect(
      bookingsService.createBooking('patient-uuid-therapy', {
        triage_clearance_token: validClearanceToken,
        booking_type: BookingType.THERAPY_MANDATORY_SLOT,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should reschedule an upcoming scheduled booking and release the previous slot', async () => {
    const slot1 = await bookingsService.createSlot('doc-resched-01', {
      start_time: new Date(Date.now() + 2 * 3600_000).toISOString(),
      end_time: new Date(Date.now() + 2.5 * 3600_000).toISOString(),
    });
    const slot2 = await bookingsService.createSlot('doc-resched-01', {
      start_time: new Date(Date.now() + 4 * 3600_000).toISOString(),
      end_time: new Date(Date.now() + 4.5 * 3600_000).toISOString(),
    });

    const created: any = await bookingsService.createBooking('pat-resched-01', {
      triage_clearance_token: validClearanceToken,
      booking_type: BookingType.SCHEDULED,
      doctor_id: 'doc-resched-01',
      slot_id: slot1.id,
    });

    expect(slot1.is_booked).toBe(true);
    expect(slot2.is_booked).toBe(false);

    const resched: any = await bookingsService.rescheduleBooking(
      created.booking.id,
      'pat-resched-01',
      'PATIENT',
      { slot_id: slot2.id, doctor_id: 'doc-resched-01' },
    );

    expect(resched.success).toBe(true);
    expect(resched.booking.slot_id).toBe(slot2.id);
    expect(slot1.is_booked).toBe(false);
    expect(slot2.is_booked).toBe(true);
  });

  it('dispatches 45m/5m reminders and settles +1h No-Attendance refunds, penalties & bonuses across all default scenarios', async () => {
    const sentReminders: Array<{ recipientRole: string; minutesBefore: number }> = [];
    const refundsIssued: Array<{ reference: string; amountNaira?: number }> = [];

    const lifecycle = new AppointmentLifecycleService(
      { isConnected: false } as any,
      {
        sendAppointmentReminder: async (p: any) => {
          sentReminders.push({ recipientRole: p.recipientRole, minutesBefore: p.minutesBefore });
        },
        sendNoAttendanceSettlementNotice: async () => undefined,
      } as any,
      {
        refundTransaction: async (p: any) => {
          refundsIssued.push({ reference: p.reference, amountNaira: p.amountNaira });
          return { refunded: true, live: false, status: 'processed_sandbox' };
        },
      } as any,
    );

    const startMs = Date.UTC(2026, 11, 15, 9, 0, 0);
    const endMs = Date.UTC(2026, 11, 15, 9, 30, 0);

    const makeScheduledBooking = (id: string, att: Record<string, any>) => ({
      id,
      patient_id: `pat-${id}`,
      doctor_id: `doc-${id}`,
      booking_type: BookingType.SCHEDULED,
      status: BookingStatus.CONFIRMED,
      payment_status: PaymentStatus.PAID,
      patient: { id: `pat-${id}`, name: 'Patient Test', email: 'pat@test.com' },
      doctor: { id: `doc-${id}`, name: 'Dr. Test', email: 'doc@test.com' },
      slot: { start_time: new Date(startMs).toISOString(), end_time: new Date(endMs).toISOString() },
      payments: [
        {
          id: `pay-${id}`,
          provider: PaymentProvider.PAYSTACK,
          provider_reference: `ref-${id}`,
          amount: 10000,
          status: PaymentRecordStatus.SUCCESS,
        },
      ],
      consultation: { id: `con-${id}`, notes: { _attendance: att } },
    });

    // 1. 45-min and 5-min reminder checks
    const reminderBooking = makeScheduledBooking('rem1', {});
    await lifecycle.runLifecycleSweep(new Date(startMs - 40 * 60_000), {
      bookings: [reminderBooking],
      consultations: new Map(),
    });
    expect(sentReminders).toEqual([
      { recipientRole: 'PATIENT', minutesBefore: 45 },
      { recipientRole: 'DOCTOR', minutesBefore: 45 },
    ]);

    await lifecycle.runLifecycleSweep(new Date(startMs - 4 * 60_000), {
      bookings: [reminderBooking],
      consultations: new Map(),
    });
    expect(sentReminders).toEqual([
      { recipientRole: 'PATIENT', minutesBefore: 45 },
      { recipientRole: 'DOCTOR', minutesBefore: 45 },
      { recipientRole: 'PATIENT', minutesBefore: 5 },
      { recipientRole: 'DOCTOR', minutesBefore: 5 },
    ]);

    // 2. Inside +1h grace window (10:00am for 9:00-9:30am slot): still active, NOT closed
    const patDefault = makeScheduledBooking('pat-default', {
      doctor_joined_at: new Date(startMs).toISOString(),
      doctor_active_seconds: 650,
    });
    const graceCheck = await lifecycle.runLifecycleSweep(new Date(endMs + 45 * 60_000), {
      bookings: [patDefault],
      consultations: new Map(),
    });
    expect(graceCheck.noAttendanceSettled).toBe(0);
    expect(patDefault.status).toBe(BookingStatus.CONFIRMED);

    // 3. Past +1h grace window (10:35am): Patient defaulted + Doctor >=10 mins -> 95% refund + 2% doctor bonus
    const docDefault = makeScheduledBooking('doc-default', {
      patient_joined_at: new Date(startMs).toISOString(),
      patient_active_seconds: 700,
    });
    const bothDefault = makeScheduledBooking('both-default', {});

    const settled = await lifecycle.runLifecycleSweep(new Date(endMs + 65 * 60_000), {
      bookings: [patDefault, docDefault, bothDefault],
      consultations: new Map(),
    });
    expect(settled.noAttendanceSettled).toBe(3);

    expect((patDefault as any).effective_status).toBe('NO_ATTENDANCE');
    expect((patDefault as any).no_attendance_resolution).toMatchObject({
      fault: 'PATIENT_DEFAULT',
      refund_amount_ngn: 9500,
      patient_penalty_ngn: 500,
      doctor_bonus_percent_awarded: 2,
    });

    expect((docDefault as any).effective_status).toBe('NO_ATTENDANCE');
    expect((docDefault as any).no_attendance_resolution).toMatchObject({
      fault: 'DOCTOR_DEFAULT',
      refund_amount_ngn: 10000,
      doctor_penalty_ngn: 800,
      patient_discount_percent_awarded: 5,
    });

    expect((bothDefault as any).effective_status).toBe('NO_ATTENDANCE');
    expect((bothDefault as any).no_attendance_resolution).toMatchObject({
      fault: 'BOTH_DEFAULT',
      refund_amount_ngn: 9500,
      patient_penalty_ngn: 500,
      doctor_penalty_ngn: 800,
      doctor_bonus_percent_awarded: 0,
      patient_discount_percent_awarded: 0,
    });

    expect(refundsIssued).toEqual([
      { reference: 'ref-pat-default', amountNaira: 9500 },
      { reference: 'ref-doc-default', amountNaira: 10000 },
      { reference: 'ref-both-default', amountNaira: 9500 },
    ]);
  });

  it('should notify the assigned doctor promptly when a patient reschedules an appointment', async () => {
    const notified: any[] = [];
    const mockNotifications: any = {
      notifyAppointmentRescheduled: async (payload: any) => {
        notified.push(payload);
      },
    };

    const customBookings = new BookingsService(
      { isConnected: false } as any,
      triageService,
      queueService,
      undefined,
      undefined,
      mockNotifications,
    );

    const oldStart = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const oldEnd = new Date(oldStart.getTime() + 30 * 60_000);
    const newStart = new Date(Date.now() + 26 * 60 * 60 * 1000);
    const newEnd = new Date(newStart.getTime() + 30 * 60_000);

    (customBookings as any).memorySlots.set('slot-old', {
      id: 'slot-old',
      doctor_id: 'doc-1',
      start_time: oldStart,
      end_time: oldEnd,
      is_booked: true,
    });
    (customBookings as any).memorySlots.set('slot-new', {
      id: 'slot-new',
      doctor_id: 'doc-1',
      start_time: newStart,
      end_time: newEnd,
      is_booked: false,
    });
    (customBookings as any).memoryBookings.set('booking-resched-1', {
      id: 'booking-resched-1',
      patient_id: 'pat-1',
      doctor_id: 'doc-1',
      slot_id: 'slot-old',
      slot: (customBookings as any).memorySlots.get('slot-old'),
      booking_type: BookingType.SCHEDULED,
      status: BookingStatus.CONFIRMED,
      patient: { name: 'Ada Patient', public_id: 'PAT-1001' },
      doctor: { name: 'Dr. Bello', email: 'bello@example.com', fcm_token: 'fcm-doc-1' },
    });

    const result: any = await customBookings.rescheduleBooking(
      'booking-resched-1',
      'pat-1',
      'PATIENT',
      { slot_id: 'slot-new', doctor_id: 'doc-1' },
    );

    expect(result.success).toBe(true);
    expect(result.booking.slot_id).toBe('slot-new');
    expect((customBookings as any).memorySlots.get('slot-old').is_booked).toBe(false);
    expect((customBookings as any).memorySlots.get('slot-new').is_booked).toBe(true);
    expect(notified).toHaveLength(1);
    expect(notified[0]).toMatchObject({
      bookingId: 'booking-resched-1',
      doctorEmail: 'bello@example.com',
      doctorFcmToken: 'fcm-doc-1',
      patientName: 'Ada Patient',
      previousStartIso: oldStart.toISOString(),
      newStartIso: newStart.toISOString(),
    });
  });
});
