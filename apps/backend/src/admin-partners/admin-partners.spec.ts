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
import { UsersService } from '../users/users.module';
import { RecordsService } from '../records/records.service';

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

  it('should onboard multi-role users from Admin, manage directory/status, capture activity feed, and update patient bio-data', async () => {
    const patOnboard = await adminService.onboardUser('admin-001', {
      role: 'PATIENT',
      name: 'Nadia Bello',
      phone: '+2348023334444',
      email: 'nadia@example.com',
      location_state: 'FCT Abuja',
      location_city: 'Garki',
      blood_group: 'O+',
      genotype: 'AA',
    });
    expect(patOnboard.success).toBe(true);
    expect(patOnboard.public_id.startsWith('PAT-')).toBe(true);

    const docOnboard = await adminService.onboardUser('admin-001', {
      role: 'DOCTOR',
      name: 'Dr. Musa Danjuma',
      phone: '+2348034445555',
      email: 'dr.musa@clinic.ng',
      mdcn_license_number: 'MDCN-91204',
      specialty: 'Internal Medicine',
      pre_verify: true,
    });
    expect(docOnboard.success).toBe(true);
    expect(docOnboard.public_id.startsWith('DOC-')).toBe(true);
    expect(docOnboard.user.doctor_profile?.verification_status).toBe(VerificationStatus.VERIFIED);

    const dir = await adminService.listUsersDirectory({ role: 'PATIENT' });
    expect(dir.total).toBeGreaterThanOrEqual(1);
    expect(dir.items.some((u: any) => u.public_id === patOnboard.public_id)).toBe(true);

    const suspend = (await adminService.updateUserStatus(patOnboard.user.id, 'admin-001', {
      action: 'SUSPEND',
    })) as any;
    expect(suspend.user.is_suspended).toBe(true);

    const feed = await adminService.getActivityFeed('ALL', 20);
    expect(feed.events.length).toBeGreaterThanOrEqual(2);

    const records = new RecordsService({ isConnected: false } as unknown as PrismaService);
    const updatedProfile = await records.updatePatientIntake(patOnboard.user.id, {
      biological_sex: 'FEMALE',
      blood_group: 'O+',
      genotype: 'AA',
      height_cm: 168,
      weight_kg: 62,
      no_known_allergies: false,
      drug_allergies: [{ allergen: 'Penicillin', reaction: 'Rash', severity: 'SEVERE' }],
      food_allergies: [{ allergen: 'Peanuts', reaction: 'Hives', severity: 'MODERATE' }],
      environmental_allergies: [],
      emergency_contact: { name: 'Ibrahim Bello', relationship: 'Spouse', phone: '+2348039990000' },
    });
    expect(updatedProfile.success).toBe(true);
    expect(updatedProfile.profile.blood_group).toBe('O+');
    expect(updatedProfile.profile.drug_allergies).toHaveLength(1);

    const usersService = new UsersService({ isConnected: false } as unknown as PrismaService);
    const prefRes = await usersService.updatePreferences(patOnboard.user.id, {
      location_state: 'Rivers',
      location_city: 'Port Harcourt',
      theme_preference: 'DARK',
    });
    expect(prefRes.preferences.theme_preference).toBe('DARK');

    const ticketRes = await usersService.createSupportTicket(
      { id: patOnboard.user.id, role: Role.PATIENT } as any,
      { category: 'TECHNICAL', subject: 'Audio test', message: 'Cannot hear mic echo test' },
    );
    expect(ticketRes.success).toBe(true);

    // Admin Location & General Emergency Fallback Governance
    await adminService.updateGeneralEmergencyLines('admin-001', {
      emergency_number: '112',
      ambulance_number: '999',
    });
    await adminService.createServiceLocation('admin-001', {
      state: 'Oyo',
      cities: ['Ibadan', 'Ogbomoso'],
      is_active: true,
    });
    const locList = await adminService.listServiceLocations();
    const oyo = locList.locations.find((l: any) => l.state === 'Oyo');
    expect(oyo).toBeDefined();
    expect(oyo?.uses_general_fallback).toBe(true);
    expect(oyo?.effective_ambulance_number).toBe('999');

    const deactivated = await adminService.updateServiceLocation(oyo!.id, 'admin-001', {
      is_active: false,
    });
    expect(deactivated.location.is_active).toBe(false);

    const ticketReply = await adminService.replySupportTicket('tkt-test-001', 'admin-001', {
      message: 'Please allow microphone permission in browser settings.',
      status: 'RESOLVED',
    });
    expect(ticketReply.success).toBe(true);
    expect(ticketReply.status).toBe('RESOLVED');

    // Admin Communications Broadcast (Announcements / Alerts / Notifications)
    const commCreated = await adminService.createCommunication('admin-001', {
      title: 'Scheduled Maintenance Window',
      message: 'Systems will undergo brief maintenance on Sunday 02:00 WAT.',
      type: 'ALERT',
      target_audience: 'DOCTOR',
      send_email: false,
    });
    expect(commCreated.success).toBe(true);
    expect(commCreated.communication.target_audience).toBe('DOCTOR');

    const commList = await adminService.listCommunications('DOCTOR', 'ALERT');
    expect(commList.length).toBeGreaterThanOrEqual(1);

    const commUpdated = await adminService.updateCommunication(
      commCreated.communication.id,
      'admin-001',
      { is_active: false },
    );
    expect(commUpdated.communication.is_active).toBe(false);

    const commDeleted = await adminService.deleteCommunication(commCreated.communication.id);
    expect(commDeleted.success).toBe(true);

    // Admin Staff excluded from Users Directory + User Details & Direct Message
    const dirAll = await adminService.listUsersDirectory({ role: 'ALL' });
    expect(dirAll.items.every((u: any) => u.role !== Role.ADMIN)).toBe(true);

    const details = await adminService.getUserDetails(patOnboard.user.id);
    expect(details.user.id).toBe(patOnboard.user.id);

    const directMsg = await adminService.sendDirectUserMessage(patOnboard.user.id, 'admin-001', {
      subject: 'Account Check',
      message: 'Please complete your bio-data profile.',
    });
    expect(directMsg.success).toBe(true);

    // Admin Self Profile (only phone & gender editable) + Notification Settings
    const selfUpdated = await adminService.updateMyAdminProfile('admin-001', {
      phone: '+2348091234567',
      gender: 'FEMALE',
    });
    expect(selfUpdated.success).toBe(true);
    expect(selfUpdated.profile.phone).toBe('+2348091234567');
    expect(selfUpdated.profile.gender).toBe('FEMALE');

    const notifUpdated = await adminService.updateMyAdminNotifications('admin-001', {
      emergency_triage_alerts: true,
      payout_finance_alerts: false,
    });
    expect(notifUpdated.success).toBe(true);
    expect(notifUpdated.notification_preferences.payout_finance_alerts).toBe(false);

    // Patient Portal Settings: Locations feed, Notifications Prefs, Sessions, Deactivation & OTP Deletion
    const activeLocs = await usersService.listActiveLocations();
    expect(Array.isArray(activeLocs.locations)).toBe(true);
    expect(activeLocs.general_emergency.emergency_number).toBeDefined();

    const patNotifPref = await usersService.updatePreferences(patOnboard.user.id, {
      notification_preferences: {
        email_consultation_reminders: true,
        push_consultation_reminders: false,
      },
    });
    expect((patNotifPref.preferences as any).notification_preferences.push_consultation_reminders).toBe(false);

    const sessionRes = await usersService.getDeviceSessions(
      patOnboard.user.id,
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36',
    );
    expect(sessionRes.current_session.device_label).toContain('Google Chrome');

    const revokeRes = await usersService.revokeOtherSessions(patOnboard.user.id);
    expect(revokeRes.success).toBe(true);

    const delOtpRes = await usersService.requestAccountDeletionOtp({
      id: patOnboard.user.id,
      email: 'patient.test@example.com',
      name: 'Test Patient',
    } as any);
    expect(delOtpRes.success).toBe(true);
    if ((delOtpRes as any).sandbox_otp) {
      const delConfirm = await usersService.confirmAccountDeletion(patOnboard.user.id, {
        otp: (delOtpRes as any).sandbox_otp,
        confirmation_phrase: 'DELETE MY ACCOUNT',
      });
      expect(delConfirm.status).toBe('DELETED');
    }

    const deactRes = await usersService.deactivateAccount(patOnboard.user.id, {
      confirm: true,
      reason: 'Temporary pause',
    });
    expect(deactRes.status).toBe('DEACTIVATED');
  });
});
