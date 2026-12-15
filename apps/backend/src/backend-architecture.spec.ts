import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { Role, VerificationStatus } from '@prisma/client';
import { AuthService } from './auth/auth.service';
import { RedisService } from './common/redis/redis.service';
import { PrismaService } from './common/prisma/prisma.service';
import { NdprConsentGuard } from './common/guards/ndpr-consent.guard';
import { MdcnVerifiedGuard } from './common/guards/mdcn-verified.guard';
import { PaystackAdapter } from './integrations/paystack.adapter';
import { FlutterwaveAdapter } from './integrations/flutterwave.adapter';
import { ObservabilityAdapter } from './integrations/observability.adapter';
import { ResendAdapter } from './integrations/resend.adapter';
import { MarketingService } from './marketing/marketing.module';
import { NotificationsService } from './notifications/notifications.module';
import { TermiiAdapter } from './integrations/termii.adapter';
import { FcmAdapter } from './integrations/fcm.adapter';
import { PartnersService } from './partners/partners.service';
import { AdminService } from './admin/admin.service';
import { TriageService } from './triage/triage.service';
import { QueueService } from './bookings/queue.service';
import { S3Adapter } from './integrations/s3.adapter';
import { StorageService } from './common/storage/storage.service';
import { DoctorsService } from './doctors/doctors.module';

describe('Backend Architecture Guards, Integrations, Auth Refresh & Partner Fulfillment', () => {
  let authService: AuthService;
  let partnersService: PartnersService;
  let adminService: AdminService;
  let paystackAdapter: PaystackAdapter;
  let observability: ObservabilityAdapter;
  let resendAdapter: ResendAdapter;
  let marketingService: MarketingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: [() => ({})] }),
        JwtModule.register({ secret: 'arch-test-secret', signOptions: { expiresIn: '15m' } }),
      ],
      providers: [
        { provide: ConfigService, useValue: { get: () => undefined } },
        AuthService,
        PartnersService,
        AdminService,
        TriageService,
        QueueService,
        RedisService,
        PaystackAdapter,
        FlutterwaveAdapter,
        ObservabilityAdapter,
        ResendAdapter,
        TermiiAdapter,
        FcmAdapter,
        NotificationsService,
        MarketingService,
        { provide: PrismaService, useValue: { isConnected: false } },
      ],
    }).compile();

    authService = module.get(AuthService);
    partnersService = module.get(PartnersService);
    adminService = module.get(AdminService);
    paystackAdapter = module.get(PaystackAdapter);
    observability = module.get(ObservabilityAdapter);
    resendAdapter = module.get(ResendAdapter);
    marketingService = module.get(MarketingService);
    await module.get(RedisService).onModuleInit();
  });

  it('should rotate refresh tokens and invalidate on logout', async () => {
    const otp = await authService.requestOtp({ identifier: '+2348011112222' });
    const login = await authService.verifyOtp({
      identifier: '+2348011112222',
      otp: otp.dev_otp!,
      role: Role.PATIENT,
    });

    expect(login.refresh_token).toBeDefined();
    const rotated = await authService.refreshAccessToken(login.refresh_token);
    expect(rotated.access_token).toBeDefined();
    expect(rotated.refresh_token).not.toBe(login.refresh_token);

    await authService.logout(rotated.refresh_token);
    await expect(authService.refreshAccessToken(rotated.refresh_token)).rejects.toThrow();
  });

  it('NdprConsentGuard should block unconsented PATIENT requests', async () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(true) } as unknown as Reflector;
    const guard = new NdprConsentGuard(reflector, { isConnected: false } as PrismaService);
    const ctx = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: { id: 'p1', role: Role.PATIENT, telemedicine_consent: false, ndpr_consent: false },
        }),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('MdcnVerifiedGuard should block unverified clinicians', async () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(true) } as unknown as Reflector;
    const guard = new MdcnVerifiedGuard(reflector, { isConnected: false } as PrismaService);
    const ctx = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: { id: 'd1', role: Role.DOCTOR, verification_status: VerificationStatus.PENDING },
        }),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('PartnersService.fulfillPrescription should prevent duplicate dispensing', async () => {
    const rxId = 'rx-fulfill-001';
    const first = await partnersService.fulfillPrescription(rxId, 'partner-001');
    expect(first.success).toBe(true);
    await expect(partnersService.fulfillPrescription(rxId, 'partner-001')).rejects.toThrow();
  });

  it('AdminService.dispatchUrgentLocum should generate LOC-XXXX public ID', async () => {
    const res = await adminService.dispatchUrgentLocum(
      {
        name: 'Dr. Urgent Locum',
        phone: '+2348055556666',
        mdcn_license_number: 'MDCN-90909',
      },
      'admin-001',
    );
    expect(res.success).toBe(true);
    expect(res.locum_public_id.startsWith('LOC-')).toBe(true);
  });

  it('ObservabilityAdapter.scrubPhi should redact sensitive patient fields', () => {
    const scrubbed = observability.scrubPhi({
      booking_id: 'bkg-1',
      allergies: ['Penicillin'],
      phone: '+2348000000000',
    }) as Record<string, unknown>;

    expect(scrubbed.booking_id).toBe('bkg-1');
    expect(scrubbed.allergies).toBe('[REDACTED_PHI]');
    expect(scrubbed.phone).toBe('[REDACTED_PHI]');
  });

  it('PaystackAdapter should initialize checkout fallback cleanly without live secrets', async () => {
    const res = await paystackAdapter.initializeTransaction({
      email: 'test@mangahealthcare.com',
      amountNaira: 10000,
      reference: 'ref_001',
    });
    expect(res.authorization_url).toContain('ref_001');
  });

  it('AuthService should reject non-@mangahealthcare.com emails for ADMIN login', async () => {
    await expect(
      authService.requestOtp({ identifier: 'intruder@gmail.com', role: Role.ADMIN }),
    ).rejects.toThrow();
    await expect(
      authService.verifyOtp({
        identifier: 'intruder@gmail.com',
        otp: '123456',
        role: Role.ADMIN,
        totp_code: '819204',
      }),
    ).rejects.toThrow();
  });

  it('AuthService should include rbac_role in ADMIN token payload on whitelisted login', async () => {
    const otp = await authService.requestOtp({ identifier: 'ops@mangahealthcare.com', role: Role.ADMIN });
    const login = await authService.verifyOtp({
      identifier: 'ops@mangahealthcare.com',
      otp: otp.dev_otp!,
      role: Role.ADMIN,
      rbac_role: 'OPS_DISPATCH',
      totp_code: '819204',
    });
    expect(login.access_token).toBeDefined();
    expect(login.user.public_id.startsWith('ADM-')).toBe(true);
  });

  it('AuthService should report OTP provider readiness and normalize spaced phone numbers', async () => {
    const status = authService.getProviderStatus();
    expect(status.sms_otp.provider).toBe('termii');
    expect(status.email_otp.provider).toBe('resend');

    const otpRes = await authService.requestOtp({
      identifier: '+234 803 123 4567',
      role: Role.PATIENT,
      login_mode: 'PHONE',
    });
    expect(otpRes.identifier).toBe('+2348031234567');
    expect(otpRes.delivery).toBeDefined();

    await expect(
      authService.verifyOtp({ identifier: '+2348031234567', otp: '12' }),
    ).rejects.toThrow();

    await expect(
      authService.updateConsent('user-1', { telemedicine_consent: true, ndpr_consent: false }),
    ).rejects.toThrow();
  });

  it('ResendAdapter & MarketingService should enforce onboarding@resend.dev before DNS verification and require opt-in', async () => {
    expect(resendAdapter.resolveFromAddress('app')).toContain('resend.dev');
    await expect(
      marketingService.subscribeContact({ email: 'patient@example.com', opted_in: false }),
    ).rejects.toThrow();

    const subRes = await marketingService.subscribeContact({
      email: 'delivered+subscribe@resend.dev',
      first_name: 'Amaka',
      opted_in: true,
    });
    expect(subRes.success).toBe(true);
    expect(subRes.contact_id).toBeDefined();
  });

  it('S3Adapter should parse Cloudflare R2 URL and flag missing access keys cleanly', async () => {
    const mockConfig = {
      get: (key: string) => {
        const map: Record<string, string> = {
          CLOUDFLARE_REGION: 'Western Europe (WEUR)',
          CLOUDFLARE_R2_BUCKET: 'https://3c084310b9e0970320c33d0e1d9eead3.r2.cloudflarestorage.com/manga-healthcare-s3',
        };
        return map[key];
      },
    } as unknown as ConfigService;

    const r2NoKeys = new S3Adapter(mockConfig, new StorageService());
    const statusNoKeys = r2NoKeys.getConfigurationStatus();
    expect(statusNoKeys.configured).toBe(false);
    expect(statusNoKeys.bucket).toBe('manga-healthcare-s3');
    expect(statusNoKeys.endpoint).toBe('https://3c084310b9e0970320c33d0e1d9eead3.r2.cloudflarestorage.com');
    expect(statusNoKeys.warning).toContain('CLOUDFLARE_R2_ACCESS_KEY_ID');

    const mockConfigWithKeys = {
      get: (key: string) => {
        const map: Record<string, string> = {
          CLOUDFLARE_REGION: 'Western Europe (WEUR)',
          CLOUDFLARE_R2_BUCKET: 'https://3c084310b9e0970320c33d0e1d9eead3.r2.cloudflarestorage.com/manga-healthcare-s3',
          CLOUDFLARE_R2_ACCESS_KEY_ID: 'r2_access_key_test',
          CLOUDFLARE_R2_SECRET_ACCESS_KEY: 'r2_secret_key_test',
        };
        return map[key];
      },
    } as unknown as ConfigService;

    const r2Ready = new S3Adapter(mockConfigWithKeys, new StorageService());
    expect(r2Ready.getConfigurationStatus().configured).toBe(true);
    expect(r2Ready.getConfigurationStatus().provider).toBe('cloudflare-r2');
  });

  it('FcmAdapter should detect Web App ID (1:...) misconfiguration and fall back gracefully', async () => {
    const fcm = new FcmAdapter({
      get: (key: string) => (key === 'FIREBASE_PROJECT_ID' ? '1:731417266606:web:0f4e4ccd3ca9a51ea0203f' : undefined),
    } as unknown as ConfigService);

    const status = fcm.getConfigurationStatus();
    expect(status.configured).toBe(false);
    expect(status.warning).toContain('Web App ID');

    const res = await fcm.sendPush({ token: 'dev_token', title: 'Test', body: 'Hello' });
    expect(res.delivered).toBe(true);
    expect(res.live).toBe(false);
  });

  it('NotificationsService.dispatchOtp should fall back to Resend email when SMS provider is absent and user has email', async () => {
    const mockResend = {
      isConfigured: () => true,
      isDomainVerified: () => true,
      resolveFromAddress: () => 'Manga Healthcare <no-reply@mail.mangahealthcare.com>',
      sendEmail: jest.fn().mockResolvedValue({
        delivered: true,
        live: true,
        emailId: 'email_otp_123',
        fromUsed: 'Manga Healthcare <no-reply@mail.mangahealthcare.com>',
      }),
    } as unknown as ResendAdapter;

    const svc = new NotificationsService(
      {} as TermiiAdapter,
      mockResend,
      {} as FcmAdapter,
      { get: () => undefined } as unknown as ConfigService,
    );

    const report = await svc.dispatchOtp('+2348031234567', '654321', '+2348031234567', 'patient@mangahealthcare.com');
    expect(report.channel).toBe('EMAIL');
    expect(report.provider).toBe('resend');
    expect(report.live_delivered).toBe(true);
    expect((mockResend.sendEmail as jest.Mock).mock.calls.length).toBe(1);
  });

  it('AuthService should enforce SIGNUP uniqueness, Welcome aboard OTP, and role-based LOGIN routing', async () => {
    const patCheck = await authService.checkAccount({
      identifier: 'new.patient@example.com',
      role: Role.PATIENT,
      flow: 'SIGNUP',
    });
    expect(patCheck.exists).toBe(false);
    expect(patCheck.can_proceed).toBe(true);

    const signupOtp = await authService.requestOtp({
      identifier: 'new.patient@example.com',
      role: Role.PATIENT,
      flow: 'SIGNUP',
      name: 'New Patient',
    });
    expect(signupOtp.flow).toBe('SIGNUP');

    const patVerify = await authService.verifyOtp({
      identifier: 'new.patient@example.com',
      otp: signupOtp.dev_otp!,
      role: Role.PATIENT,
      flow: 'SIGNUP',
      name: 'New Patient',
    });
    expect(patVerify.is_new_user).toBe(true);
    expect(patVerify.next_route).toBe('/patient/home?tour=1');

    // Duplicate email rejected on SIGNUP
    const dupCheck = await authService.checkAccount({
      identifier: 'new.patient@example.com',
      role: Role.PATIENT,
      flow: 'SIGNUP',
    });
    expect(dupCheck.exists).toBe(true);
    expect(dupCheck.can_proceed).toBe(false);

    // Unknown account rejected on LOGIN
    await expect(
      authService.requestOtp({
        identifier: 'missing.user@example.com',
        role: Role.PATIENT,
        flow: 'LOGIN',
      }),
    ).rejects.toThrow();

    // Wrong portal role rejected on LOGIN
    await expect(
      authService.requestOtp({
        identifier: 'new.patient@example.com',
        role: Role.DOCTOR,
        flow: 'LOGIN',
      }),
    ).rejects.toThrow();

    // Doctor signup routes to /doctor/onboarding
    const docOtp = await authService.requestOtp({
      identifier: 'new.doctor@clinic.ng',
      role: Role.DOCTOR,
      flow: 'SIGNUP',
      name: 'Dr. New Doctor',
    });
    const docVerify = await authService.verifyOtp({
      identifier: 'new.doctor@clinic.ng',
      otp: docOtp.dev_otp!,
      role: Role.DOCTOR,
      flow: 'SIGNUP',
      name: 'Dr. New Doctor',
    });
    expect(docVerify.next_route).toBe('/doctor/onboarding');

    // Partner signup routes to /partner/onboarding
    const prtOtp = await authService.requestOtp({
      identifier: 'new.pharmacy@facility.ng',
      role: Role.PARTNER,
      flow: 'SIGNUP',
      name: 'New Pharmacy',
    });
    const prtVerify = await authService.verifyOtp({
      identifier: 'new.pharmacy@facility.ng',
      otp: prtOtp.dev_otp!,
      role: Role.PARTNER,
      flow: 'SIGNUP',
      name: 'New Pharmacy',
    });
    expect(prtVerify.next_route).toBe('/partner/onboarding');
  });

  it('DoctorsService & PartnersService onboarding should set PENDING verification and next_route with tour', async () => {
    const doctorsService = new DoctorsService(
      { isConnected: false } as unknown as PrismaService,
      {} as any,
      {} as any,
    );
    const docRes = await doctorsService.submitOnboarding('doc-user-01', {
      name: 'Dr. Adaeze Obi',
      mdcn_license_number: 'MDCN-55412',
      medical_degree_details: 'MBBS (UNN), FWACP',
      years_experience: 6,
      specialty: 'Family Medicine',
      availability_days: ['Monday', 'Wednesday', 'Friday'],
      shift_hours: '09:00 AM - 04:00 PM',
    });
    expect(docRes.verification_status).toBe(VerificationStatus.PENDING);
    expect(docRes.next_route).toBe('/doctor/dashboard?tour=1');

    const prtRes = await partnersService.submitOnboarding('prt-user-01', {
      facility_name: 'CarePlus Pharmacy Lekki',
      facility_type: 'PHARMACY',
      license_number: 'PCN-10294',
      address: '10 Admiralty Way, Lekki Phase 1',
      availability_days: ['Monday', 'Saturday'],
      shift_hours: '08:00 AM - 08:00 PM',
    });
    expect(prtRes.verification_status).toBe(VerificationStatus.PENDING);
    expect(prtRes.next_route).toBe('/partner/lookup?tour=1');
  });

  it('Super Admin bootstrap, Admin RBAC invite, and role-based dashboard routing should work cleanly', async () => {
    // Bootstrapped Super Admin login
    const superOtp = await authService.requestOtp({
      identifier: 'admin@mangahealthcare.com',
      role: Role.ADMIN,
      flow: 'LOGIN',
    });
    const superVerify = await authService.verifyOtp({
      identifier: 'admin@mangahealthcare.com',
      otp: superOtp.dev_otp!,
      role: Role.ADMIN,
      flow: 'LOGIN',
    });
    expect(superVerify.user.public_id).toBe('ADM-0001');
    expect(superVerify.user.rbac_role).toBe('SUPER_ADMIN');
    expect(superVerify.next_route).toBe('/admin/live-ops');

    // Non-Super Admin cannot invite staff
    await expect(
      adminService.inviteAdminStaff(
        { id: 'ops-1', name: 'Ops User', rbac_role: 'OPS_DISPATCH' },
        { name: 'Verifier', email: 'verifier@mangahealthcare.com', rbac_role: 'CLINICAL_VERIFIER' },
      ),
    ).rejects.toThrow(ForbiddenException);

    // Super Admin invites CLINICAL_VERIFIER (normalized to CLINICAL_DIRECTOR)
    const inviteRes = await adminService.inviteAdminStaff(superVerify.user, {
      name: 'Clinical Verifier',
      email: 'verifier@mangahealthcare.com',
      rbac_role: 'CLINICAL_VERIFIER',
    });
    expect(inviteRes.success).toBe(true);
    expect(inviteRes.staff.rbac_role).toBe('CLINICAL_DIRECTOR');

    expect(
      authService.resolveNextRoute({
        role: Role.ADMIN,
        admin_profile: { rbac_role: 'CLINICAL_DIRECTOR' },
      }),
    ).toBe('/admin/verifications');
  });

  it('ResendAdapter should auto-detect verified custom domains even when RESEND_DOMAIN_VERIFIED is false', async () => {
    const adapter = new ResendAdapter({
      get: (key: string) => {
        const env: Record<string, string> = {
          RESEND_API_KEY: 're_test_key_123',
          RESEND_DOMAIN_VERIFIED: 'false',
          RESEND_FROM_EMAIL: 'Manga Healthcare <no-reply@mail.mangahealthcare.com>',
          RESEND_FROM_MARKETING_EMAIL: 'Manga Healthcare Updates <no-reply@updates.mangahealthcare.com>',
        };
        return env[key];
      },
    } as unknown as ConfigService);

    (adapter as any).client = {
      domains: {
        list: jest.fn().mockResolvedValue({
          data: {
            data: [
              { name: 'mail.mangahealthcare.com', status: 'verified' },
              { name: 'updates.mangahealthcare.com', status: 'verified' },
            ],
          },
          error: null,
        }),
      },
      emails: {
        send: jest.fn().mockResolvedValue({ data: { id: 'email_verified_01' }, error: null }),
      },
    };

    await adapter.syncVerifiedDomains(true);
    expect(adapter.isDomainVerified()).toBe(true);
    expect(adapter.resolveFromAddress('app')).toBe(
      'Manga Healthcare <no-reply@mail.mangahealthcare.com>',
    );
    expect(adapter.resolveFromAddress('marketing')).toBe(
      'Manga Healthcare Updates <no-reply@updates.mangahealthcare.com>',
    );

    const sent = await adapter.sendEmail({
      to: 'admin@mangahealthcare.com',
      subject: 'Admin OTP',
      html: '<p>Code</p>',
    });
    expect(sent.live).toBe(true);
    expect(sent.delivered).toBe(true);
    expect(sent.fromUsed).toBe('Manga Healthcare <no-reply@mail.mangahealthcare.com>');
  });

  it('AuthService.requestOtp should omit dev_otp on live delivery and throw in production if configured Resend fails', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const liveNotifications = {
        getOtpProviderReadiness: () => ({
          sms_otp: { provider: 'termii', configured: false, required_env: [] },
          email_otp: {
            provider: 'resend',
            configured: true,
            domain_verified: true,
            active_from: 'Manga Healthcare <no-reply@mail.mangahealthcare.com>',
            required_env: [],
          },
        }),
        dispatchOtp: jest.fn().mockResolvedValue({
          channel: 'EMAIL',
          provider: 'resend',
          provider_configured: true,
          live_delivered: true,
          email_id: 'em_live_123',
          from_address: 'Manga Healthcare <no-reply@mail.mangahealthcare.com>',
        }),
      } as unknown as NotificationsService;

      const liveAuth = new AuthService(
        { isConnected: false } as PrismaService,
        redisServiceFromTest(),
        authService['jwtService'],
        liveNotifications,
      );
      await (liveAuth as any).redis.onModuleInit();

      const okRes = await liveAuth.requestOtp({
        identifier: 'admin@mangahealthcare.com',
        role: Role.ADMIN,
        flow: 'LOGIN',
      });
      expect(okRes.delivery.live_delivered).toBe(true);
      expect((okRes as any).dev_otp).toBeUndefined();

      const failingNotifications = {
        ...liveNotifications,
        dispatchOtp: jest.fn().mockResolvedValue({
          channel: 'SANDBOX',
          provider: 'resend',
          provider_configured: true,
          live_delivered: false,
          missing_provider_note: 'Resend rejected sender domain',
        }),
      } as unknown as NotificationsService;

      const strictAuth = new AuthService(
        { isConnected: false } as PrismaService,
        redisServiceFromTest(),
        authService['jwtService'],
        failingNotifications,
      );
      await (strictAuth as any).redis.onModuleInit();

      await expect(
        strictAuth.requestOtp({
          identifier: 'admin@mangahealthcare.com',
          role: Role.ADMIN,
          flow: 'LOGIN',
        }),
      ).rejects.toThrow('Email OTP delivery failed via Resend');
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }

    function redisServiceFromTest() {
      return new RedisService({ get: () => undefined } as unknown as ConfigService);
    }
  });

  it('Webhook signature verifiers must fail closed in production when secrets are missing', () => {
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const emptyCfg = { get: () => undefined } as unknown as ConfigService;
      const ps = new PaystackAdapter(emptyCfg);
      const flw = new FlutterwaveAdapter(emptyCfg);
      const resend = new ResendAdapter(emptyCfg);

      expect(ps.verifyWebhookSignature('{"event":"charge.success"}', undefined)).toBe(false);
      expect(flw.verifyWebhookSignature(undefined)).toBe(false);
      expect(resend.verifyWebhook({ rawPayload: '{"type":"email.bounced"}' }).valid).toBe(false);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }
  });
});
