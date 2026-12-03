import { Test, TestingModule } from '@nestjs/testing';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';
import { AdminService } from '../admin/admin.service';
import { PartnersService } from '../partners/partners.service';
import { TriageService } from '../triage/triage.service';
import { QueueService } from '../bookings/queue.service';
import { RedisService } from '../common/redis/redis.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { Role, VerificationStatus } from '@prisma/client';

describe('Admin & Partners Modules (MDCN Approval, Locum ID & Partner Lookup)', () => {
  let adminService: AdminService;
  let partnersService: PartnersService;
  let triageService: TriageService;
  let queueService: QueueService;
  let redisService: RedisService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        JwtModule.register({ secret: 'test-admin-secret', signOptions: { expiresIn: '1h' } }),
      ],
      providers: [
        AdminService,
        PartnersService,
        TriageService,
        QueueService,
        RedisService,
        {
          provide: PrismaService,
          useValue: {
            isConnected: false,
          },
        },
      ],
    }).compile();

    adminService = module.get<AdminService>(AdminService);
    partnersService = module.get<PartnersService>(PartnersService);
    triageService = module.get<TriageService>(TriageService);
    queueService = module.get<QueueService>(QueueService);
    redisService = module.get<RedisService>(RedisService);

    await redisService.onModuleInit();
  });

  it('should approve a pending locum doctor and automatically issue a LOC-XXXX public ID', async () => {
    const doctorProfileId = 'locum-profile-001';
    const pendingLocum = {
      id: doctorProfileId,
      user_id: 'user-locum-001',
      is_locum: true,
      mdcn_license_number: 'MDCN-LOC-5555',
      verification_status: VerificationStatus.PENDING,
      user: {
        id: 'user-locum-001',
        name: 'Dr. Emeka Onuoha (Locum)',
        public_id: 'PAT-OLD99',
        role: Role.LOCUM,
      },
    };

    (adminService as any).memoryPendingDoctors.set(doctorProfileId, pendingLocum);

    const approval = await adminService.approveDoctor(doctorProfileId, 'admin-user-001');

    expect(approval.success).toBe(true);
    expect(approval.verification_status).toBe(VerificationStatus.VERIFIED);
    expect(approval.is_locum).toBe(true);
    expect(approval.public_id.startsWith('LOC-')).toBe(true);
    expect(approval.message).toContain('Locum ID');
  });

  it('should retrieve triage logs and queue surge alerts for Admin/Ops', async () => {
    // Generate an emergency redirect in triage
    await triageService.evaluate({
      patient_id: 'patient-emerg-001',
      selected_red_flags: ['DIFFICULTY_BREATHING'],
      chief_complaint: 'Severe shortness of breath and blue lips',
    });

    const triageLogs = await adminService.getTriageLogs();
    expect(triageLogs.length).toBeGreaterThanOrEqual(1);
    expect(triageLogs.some((l) => l.symptoms_flagged.includes('DIFFICULTY_BREATHING'))).toBe(true);

    const alerts = adminService.getQueueAlerts();
    expect(alerts).toBeDefined();
  });

  it('should return real-time live-ops summary, empty bookings list, and zero-default analytics when DB is disconnected', async () => {
    const liveOps = await adminService.getLiveOps();
    expect(liveOps.portal_summary).toEqual({
      total_patients: 0,
      total_doctors: 0,
      verified_doctors: 0,
      pending_doctors: 0,
      total_partners: 0,
      verified_partners: 0,
      pending_partners: 0,
      emergency_redirects_today: 0,
    });
    expect(Array.isArray(liveOps.recent_registrations)).toBe(true);
    expect(typeof liveOps.average_wait_seconds).toBe('number');
    expect(liveOps.server_timestamp).toBeTruthy();

    const bookings = await adminService.getBookingsForInspection('PAT-1001');
    expect(bookings).toEqual([]);

    const analytics = await adminService.getAnalytics();
    expect(analytics.gross_revenue_naira).toBe(0);
    expect(analytics.biweekly_doctor_payouts_naira).toBe(0);
    expect(analytics.platform_net_naira).toBe(0);
    expect(analytics.average_doctor_rating).toBeNull();
    expect(Array.isArray(analytics.channel_breakdown)).toBe(true);
    expect(analytics.channel_breakdown).toHaveLength(3);
    expect(analytics.doctor_payout_ledger).toEqual([]);
    expect(analytics.portal_summary.patients).toBe(0);
  });
});
