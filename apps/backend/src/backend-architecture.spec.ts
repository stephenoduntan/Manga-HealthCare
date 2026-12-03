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
});
