import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
  OnModuleInit,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role, User, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';
import { NotificationsService } from '../notifications/notifications.module';
import { generatePublicId } from '../common/utils/public-id.util';
import { sanitizeEditablePhone } from '../common/utils/phone.util';
import { parseDeviceSessionMetadata } from '../common/utils/device.util';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { ConsentDto } from './dto/consent.dto';
import { CheckAccountDto } from './dto/check-account.dto';
import * as crypto from 'crypto';

const SUPER_ADMIN_PERMISSIONS = [
  'manage_admins',
  'live_ops',
  'verify_providers',
  'compliance',
  'disputes',
  'analytics',
];

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  // In-memory user cache for test resilience if DB is offline
  private inMemoryUsers: Map<string, any> = new Map();

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private jwtService: JwtService,
    @Optional() private notifications?: NotificationsService,
  ) {
    this.ensureMemorySuperAdmin();
  }

  async onModuleInit() {
    await this.ensureDbSuperAdmin();
  }

  private getSuperAdminEmail(): string {
    return (process.env.SUPER_ADMIN_EMAIL || 'admin@mangahealthcare.com').trim().toLowerCase();
  }

  private isAllowedAdminEmail(email: string): boolean {
    const normalized = email.trim().toLowerCase();
    return normalized.endsWith('@mangahealthcare.com') || normalized === this.getSuperAdminEmail();
  }

  private ensureMemorySuperAdmin() {
    const superEmail = this.getSuperAdminEmail();
    const superId = '00000000-0000-4000-8000-000000000001';
    if (!this.inMemoryUsers.has(superId)) {
      this.inMemoryUsers.set(superId, {
        id: superId,
        public_id: 'ADM-0001',
        role: Role.ADMIN,
        name: 'Manga Super Admin',
        phone: '+2348000000001',
        email: superEmail,
        auth_id: 'seed_admin_001',
        telemedicine_consent: true,
        ndpr_consent: true,
        onboarding_tour_completed: true,
        created_at: new Date(),
        admin_profile: {
          id: '00000000-0000-4000-8000-000000000011',
          user_id: superId,
          rbac_role: 'SUPER_ADMIN',
          permissions: [...SUPER_ADMIN_PERMISSIONS],
          is_active: true,
        },
        doctor_profile: null,
        patient_profile: null,
        partner_profile: null,
      });
    }
  }

  private async ensureDbSuperAdmin() {
    if (!this.prisma.isConnected) return;
    const superEmail = this.getSuperAdminEmail();
    try {
      const existing = await this.prisma.user.findFirst({
        where: {
          OR: [{ public_id: 'ADM-0001' }, { email: superEmail }],
        },
        include: { admin_profile: true },
      });

      if (!existing) {
        const created = await this.prisma.user.create({
          data: {
            public_id: 'ADM-0001',
            role: Role.ADMIN,
            name: 'Manga Super Admin',
            phone: '+2348000000001',
            email: superEmail,
            auth_id: 'seed_admin_001',
            telemedicine_consent: true,
            ndpr_consent: true,
            onboarding_tour_completed: true,
            consent_accepted_at: new Date(),
            admin_profile: {
              create: {
                rbac_role: 'SUPER_ADMIN',
                permissions: [...SUPER_ADMIN_PERMISSIONS],
                is_active: true,
              },
            },
          },
          include: { admin_profile: true },
        });
        this.logger.log(`Bootstrapped first Super Admin account: ${created.email} (${created.public_id})`);
      } else {
        if (existing.email !== superEmail && existing.public_id === 'ADM-0001') {
          const emailTaken = await this.prisma.user.findFirst({ where: { email: superEmail } });
          if (!emailTaken) {
            await this.prisma.user.update({
              where: { id: existing.id },
              data: { email: superEmail },
            });
            this.logger.log(`Updated Super Admin ADM-0001 email to ${superEmail}`);
          }
        }
        if (!existing.admin_profile) {
          await this.prisma.adminProfile.create({
            data: {
              user_id: existing.id,
              rbac_role: 'SUPER_ADMIN',
              permissions: [...SUPER_ADMIN_PERMISSIONS],
              is_active: true,
            },
          });
        }
      }
    } catch (err: any) {
      this.logger.warn(`Super Admin bootstrap skipped/deferred: ${err?.message}`);
    }
  }

  private normalizeIdentifier(raw: string): string {
    const trimmed = raw.trim();
    if (trimmed.includes('@')) {
      return trimmed.toLowerCase();
    }
    return trimmed.replace(/\s+/g, '').toLowerCase();
  }

  private normalizePhoneOrId(raw: string): string {
    return raw.trim().replace(/\s+/g, '');
  }

  private async findExistingUser(rawIdentifier: string): Promise<any | null> {
    const normalized = this.normalizeIdentifier(rawIdentifier);
    if (this.prisma.isConnected) {
      try {
        const dbUser = await this.prisma.user.findFirst({
          where: {
            OR: [
              { public_id: rawIdentifier.toUpperCase() },
              { phone: rawIdentifier },
              { email: normalized },
            ],
          },
          include: {
            doctor_profile: true,
            patient_profile: true,
            partner_profile: true,
            admin_profile: true,
          },
        });
        if (dbUser) return dbUser;
      } catch (err: any) {
        this.logger.warn(`Prisma user lookup error: ${err?.message}`);
      }
    }

    for (const u of this.inMemoryUsers.values()) {
      if (
        u.public_id === rawIdentifier.toUpperCase() ||
        u.phone === rawIdentifier ||
        u.email === normalized
      ) {
        return u;
      }
    }

    return null;
  }

  private isPortalRoleMatch(requestedRole: Role | undefined, actualRole: Role): boolean {
    if (!requestedRole) return true;
    if (requestedRole === actualRole) return true;
    if (
      (requestedRole === Role.DOCTOR || requestedRole === Role.THERAPIST || requestedRole === Role.LOCUM) &&
      (actualRole === Role.DOCTOR || actualRole === Role.THERAPIST || actualRole === Role.LOCUM)
    ) {
      return true;
    }
    return false;
  }

  resolveNextRoute(user: any, isNewUser = false): string {
    const role: Role = user.role;
    if (role === Role.ADMIN) {
      const rbacRole = user.admin_profile?.rbac_role || user.rbac_role || 'OPS_MANAGER';
      switch (rbacRole) {
        case 'CLINICAL_DIRECTOR':
        case 'CLINICAL_VERIFIER':
          return '/admin/verifications';
        case 'FINANCE_ADMIN':
          return '/admin/analytics';
        case 'SUPPORT_AGENT':
          return '/admin/support';
        case 'COMPLIANCE_AUDITOR':
          return '/admin/compliance';
        case 'SUPER_ADMIN':
        case 'OPS_MANAGER':
        case 'OPS_DISPATCH':
        default:
          return '/admin/live-ops';
      }
    }

    if (role === Role.DOCTOR || role === Role.THERAPIST || role === Role.LOCUM) {
      const isLocum = role === Role.LOCUM || Boolean(user.doctor_profile?.is_locum);
      if (!isLocum && !user.doctor_profile?.profile_completed) {
        return '/doctor/onboarding';
      }
      return isNewUser || !user.onboarding_tour_completed
        ? '/doctor/dashboard?tour=1'
        : '/doctor/dashboard';
    }

    if (role === Role.PARTNER) {
      if (!user.partner_profile?.profile_completed) {
        return '/partner/onboarding';
      }
      return isNewUser || !user.onboarding_tour_completed
        ? '/partner/lookup?tour=1'
        : '/partner/lookup';
    }

    return isNewUser || !user.onboarding_tour_completed ? '/patient/home?tour=1' : '/patient/home';
  }

  getProviderStatus() {
    const readiness = this.notifications?.getOtpProviderReadiness() || {
      sms_otp: { provider: 'termii', configured: false, required_env: ['TERMII_API_KEY'] },
      email_otp: {
        provider: 'resend',
        configured: false,
        domain_verified: false,
        verified_domains: [] as string[],
        active_from: '',
        required_env: ['RESEND_API_KEY'],
      },
    };
    const isProduction = process.env.NODE_ENV === 'production';
    return {
      sms_otp: isProduction
        ? { provider: readiness.sms_otp.provider, configured: readiness.sms_otp.configured }
        : readiness.sms_otp,
      email_otp: isProduction
        ? {
            provider: readiness.email_otp.provider,
            configured: readiness.email_otp.configured,
            domain_verified: Boolean(
              'domain_verified' in readiness.email_otp && readiness.email_otp.domain_verified,
            ),
          }
        : readiness.email_otp,
      database_connected: this.prisma.isConnected,
      mode:
        readiness.sms_otp.configured || readiness.email_otp.configured
          ? 'LIVE_WITH_SANDBOX_FALLBACK'
          : 'SANDBOX_OTP_MODE',
    };
  }

  generatePublicId(role: Role, isLocum = false): string {
    return generatePublicId(role, isLocum);
  }

  async checkAccount(dto: CheckAccountDto) {
    const rawIdentifier = this.normalizePhoneOrId(dto.identifier || '');
    if (!rawIdentifier) {
      throw new BadRequestException('Email or Public ID is required.');
    }

    const normalizedCheckKey = `check_acct_rate:${this.normalizeIdentifier(rawIdentifier)}`;
    const checkCount = Number((await this.redis.get(normalizedCheckKey)) || '0');
    if (checkCount >= 30) {
      throw new HttpException(
        'Too many account lookup requests. Please wait a few minutes and try again.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    await this.redis.set(normalizedCheckKey, String(checkCount + 1), 600);

    if (dto.flow === 'SIGNUP' && dto.role === Role.ADMIN) {
      return {
        exists: false,
        role_matches: false,
        can_proceed: false,
        message: 'Admin accounts are invite-only. Please contact your Super Admin.',
      };
    }

    const existing = await this.findExistingUser(rawIdentifier);
    if (!existing) {
      if (dto.flow === 'LOGIN') {
        return {
          exists: false,
          role_matches: false,
          can_proceed: false,
          message:
            dto.role === Role.ADMIN
              ? 'No invited admin account found for this email. Contact your Super Admin.'
              : 'No account found with this email or ID. Please sign up first.',
        };
      }
      return {
        exists: false,
        role_matches: true,
        can_proceed: true,
        message: 'Email is available for registration.',
      };
    }

    if (dto.flow === 'SIGNUP') {
      return {
        exists: true,
        existing_role: existing.role,
        role_matches: this.isPortalRoleMatch(dto.role, existing.role),
        can_proceed: false,
        message: 'An account with this email already exists. Please sign in instead.',
      };
    }

    const roleMatches = this.isPortalRoleMatch(dto.role, existing.role);
    if (!roleMatches) {
      return {
        exists: true,
        existing_role: existing.role,
        role_matches: false,
        can_proceed: false,
        message: `This account is registered under the ${existing.role} portal.`,
      };
    }

    if (existing.is_suspended) {
      return {
        exists: true,
        existing_role: existing.role,
        role_matches: true,
        can_proceed: false,
        message: 'This account has been suspended by Manga Operations. Contact support.',
      };
    }

    if (existing.role === Role.ADMIN && existing.admin_profile?.is_active === false) {
      return {
        exists: true,
        existing_role: existing.role,
        role_matches: true,
        can_proceed: false,
        message: 'This admin account is currently disabled. Contact your Super Admin.',
      };
    }

    return {
      exists: true,
      existing_role: existing.role,
      role_matches: true,
      can_proceed: true,
      message: 'Account verified. Ready for OTP dispatch.',
    };
  }

  /**
   * Request OTP via Email, Public ID, or Phone
   */
  async requestOtp(dto: RequestOtpDto) {
    const rawIdentifier = this.normalizePhoneOrId(dto.identifier || '');
    if (!rawIdentifier) {
      throw new BadRequestException('Identifier (email, public ID, or phone) is required.');
    }

    const normalized = this.normalizeIdentifier(rawIdentifier);
    if ((dto.login_mode === 'EMAIL' || dto.flow === 'SIGNUP') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawIdentifier)) {
      throw new BadRequestException('Please enter a valid email address.');
    }
    if (dto.login_mode === 'PHONE' && rawIdentifier.replace(/[^\d]/g, '').length < 7) {
      throw new BadRequestException('Please enter a valid mobile phone number.');
    }
    if (dto.role === Role.ADMIN && dto.flow === 'SIGNUP') {
      throw new ForbiddenException('Admin self-registration is disabled. Admin accounts require an invitation.');
    }
    if (dto.role === Role.ADMIN && rawIdentifier.includes('@') && !this.isAllowedAdminEmail(normalized)) {
      const existingInvitedAdmin = await this.findExistingUser(rawIdentifier);
      if (!existingInvitedAdmin || existingInvitedAdmin.role !== Role.ADMIN || existingInvitedAdmin.admin_profile?.is_active === false) {
        throw new UnauthorizedException(
          'Admin access restricted to invited staff accounts or @mangahealthcare.com addresses.',
        );
      }
    }

    const existingUser = await this.findExistingUser(rawIdentifier);

    if (dto.flow === 'SIGNUP') {
      if (existingUser) {
        throw new ConflictException('An account with this email already exists. Please sign in instead.');
      }
    } else if (dto.flow === 'LOGIN') {
      if (!existingUser) {
        if (dto.role === Role.ADMIN) {
          throw new UnauthorizedException(
            'No authorized admin account found for this email. Contact your Super Admin for an invitation.',
          );
        }
        throw new NotFoundException('No account found for this email or ID. Please create an account first.');
      }
      if (!this.isPortalRoleMatch(dto.role, existingUser.role)) {
        throw new ForbiddenException(
          `This account belongs to the ${existingUser.role} portal. Please sign in via the matching portal.`,
        );
      }
      if (existingUser.is_suspended) {
        throw new UnauthorizedException('This account has been suspended. Contact support.');
      }
      if (existingUser.role === Role.ADMIN && existingUser.admin_profile?.is_active === false) {
        throw new UnauthorizedException('This admin account has been deactivated by a Super Admin.');
      }
    }

    // Rate-limit OTP generation in Redis (max 10 attempts per 10 minutes)
    const rateKey = `otp_rate:${normalized}`;
    const currentAttempts = Number((await this.redis.get(rateKey)) || '0');
    if (currentAttempts >= 10) {
      throw new HttpException(
        'Too many OTP requests. Please wait before requesting another code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    await this.redis.set(rateKey, String(currentAttempts + 1), 600);

    const generatedOtp = crypto.randomInt(100000, 1000000).toString();
    const otpKey = `otp:${normalized}`;
    const attemptsKey = `otp_attempts:${normalized}`;
    await this.redis.set(otpKey, generatedOtp, 600);
    await this.redis.del(attemptsKey);

    const effectiveFlow: 'LOGIN' | 'SIGNUP' =
      dto.flow || (existingUser ? 'LOGIN' : 'SIGNUP');

    const delivery = await this.notifications?.dispatchOtp(
      rawIdentifier,
      generatedOtp,
      existingUser?.phone,
      existingUser?.email,
      {
        flow: effectiveFlow,
        name: existingUser?.name || dto.name,
      },
    );

    const liveDelivered = Boolean(delivery?.live_delivered);
    const providerConfigured = Boolean(delivery?.provider_configured);

    this.logger.log(
      `[OTP Generated] Flow: ${effectiveFlow} | Identifier: ${rawIdentifier} | Channel: ${delivery?.channel || 'SANDBOX'} | Live: ${liveDelivered}`,
    );

    if (
      providerConfigured &&
      !liveDelivered &&
      process.env.NODE_ENV === 'production' &&
      process.env.ALLOW_SANDBOX_OTP_FALLBACK !== 'true'
    ) {
      throw new ServiceUnavailableException(
        `Email OTP delivery failed via Resend: ${delivery?.missing_provider_note || 'Check Resend domain verification and sender address.'}`,
      );
    }

    const message = liveDelivered
      ? `6-digit ${effectiveFlow === 'SIGNUP' ? 'Welcome aboard' : 'Welcome back'} OTP sent to ${
          delivery?.channel === 'EMAIL' ? 'your email via Resend' : 'your phone'
        }.`
      : providerConfigured
      ? `Resend delivery failed: ${delivery?.missing_provider_note || 'Check Resend sender/domain configuration.'}`
      : 'OTP generated in sandbox mode (configure RESEND_API_KEY / TERMII_API_KEY for live delivery).';

    const allowSandboxDevOtp =
      process.env.NODE_ENV !== 'production' &&
      (process.env.NODE_ENV === 'test' ||
        process.env.ALLOW_SANDBOX_OTP === 'true' ||
        !providerConfigured);

    return {
      success: true,
      flow: effectiveFlow,
      account_exists: Boolean(existingUser),
      message,
      identifier: rawIdentifier,
      expires_in_seconds: 600,
      delivery: delivery || {
        channel: 'SANDBOX',
        provider: 'sandbox',
        provider_configured: false,
        live_delivered: false,
      },
      ...(!liveDelivered && allowSandboxDevOtp ? { dev_otp: generatedOtp } : {}),
    };
  }

  /**
   * Verify OTP & Login/Register user
   */
  async verifyOtp(
    dto: VerifyOtpDto,
    clientMeta?: { userAgent?: string; deviceId?: string },
  ) {
    const rawIdentifier = this.normalizePhoneOrId(dto.identifier || '');
    const otpValue = (dto.otp || '').trim();
    if (!rawIdentifier) {
      throw new BadRequestException('Identifier is required.');
    }
    if (!/^\d{6}$/.test(otpValue)) {
      throw new UnauthorizedException('Please enter a valid 6-digit OTP code.');
    }

    const normalized = this.normalizeIdentifier(rawIdentifier);
    const otpKey = `otp:${normalized}`;
    const attemptsKey = `otp_attempts:${normalized}`;

    const failedAttempts = Number((await this.redis.get(attemptsKey)) || '0');
    if (failedAttempts >= 5) {
      await this.redis.del(otpKey);
      throw new HttpException(
        'Too many invalid OTP attempts. Please request a new verification code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const storedOtp = await this.redis.get(otpKey);
    const readiness = this.notifications?.getOtpProviderReadiness();
    const providerReady = Boolean(readiness?.sms_otp.configured || readiness?.email_otp.configured);
    const allowMasterSandboxOtp =
      process.env.NODE_ENV === 'test' ||
      (process.env.NODE_ENV !== 'production' &&
        (process.env.ALLOW_SANDBOX_OTP === 'true' || !providerReady));

    const isValidOtp =
      (storedOtp && storedOtp === otpValue) || (allowMasterSandboxOtp && otpValue === '123456');

    if (!isValidOtp) {
      const nextAttempts = failedAttempts + 1;
      await this.redis.set(attemptsKey, String(nextAttempts), 600);
      if (nextAttempts >= 5) {
        await this.redis.del(otpKey);
      }
      throw new UnauthorizedException('Invalid or expired OTP code.');
    }

    await this.redis.del(otpKey);
    await this.redis.del(attemptsKey);

    let user = await this.findExistingUser(rawIdentifier);

    if (dto.flow === 'SIGNUP' && user) {
      throw new ConflictException('An account with this email already exists. Please sign in instead.');
    }

    if (dto.flow === 'LOGIN' && !user) {
      if (dto.role === Role.ADMIN) {
        throw new UnauthorizedException('No authorized admin account found for this email.');
      }
      throw new NotFoundException('No account found for this email or ID. Please sign up first.');
    }

    if (user && !this.isPortalRoleMatch(dto.role, user.role)) {
      throw new ForbiddenException(`This account belongs to the ${user.role} portal.`);
    }

    if (user && user.is_suspended) {
      throw new UnauthorizedException('This account has been suspended. Contact support.');
    }

    if (user && user.role === Role.ADMIN && user.admin_profile?.is_active === false) {
      throw new UnauthorizedException('This admin account has been deactivated by a Super Admin.');
    }

    // Determine role and isLocum flag
    const isLocum = dto.is_locum ?? (dto.role === Role.LOCUM);
    let resolvedRole: Role = dto.role || Role.PATIENT;
    if (rawIdentifier.toUpperCase().startsWith('DOC-')) resolvedRole = Role.DOCTOR;
    if (rawIdentifier.toUpperCase().startsWith('LOC-')) resolvedRole = Role.LOCUM;
    if (rawIdentifier.toUpperCase().startsWith('ADM-')) resolvedRole = Role.ADMIN;
    if (rawIdentifier.toUpperCase().startsWith('PRT-')) resolvedRole = Role.PARTNER;

    if (resolvedRole === Role.ADMIN) {
      if (dto.flow === 'SIGNUP') {
        throw new ForbiddenException('Admin accounts are invite-only.');
      }
      if (rawIdentifier.includes('@') && !this.isAllowedAdminEmail(normalized)) {
        if (!user || user.role !== Role.ADMIN || user.admin_profile?.is_active === false) {
          throw new UnauthorizedException(
            'Admin access restricted to invited staff accounts or @mangahealthcare.com addresses.',
          );
        }
      }
      if (dto.totp_code !== undefined && dto.totp_code.trim().length < 6) {
        throw new UnauthorizedException('Valid 6-digit 2FA authenticator code is required for Admin login.');
      }
    }

    // Create new user if not existing (Signup flow or legacy seamless flow)
    let isNewlyRegistered = false;
    if (!user) {
      isNewlyRegistered = true;
      const isEmail = rawIdentifier.includes('@');
      const phone =
        dto.phone?.trim() ||
        (isEmail ? `UNSET:${crypto.randomBytes(6).toString('hex')}` : rawIdentifier);
      const email = dto.email || (isEmail ? normalized : undefined);
      const name =
        dto.name?.trim() ||
        dto.facility_name?.trim() ||
        (resolvedRole === Role.PATIENT
          ? 'New Patient'
          : resolvedRole === Role.PARTNER
          ? 'New Healthcare Partner'
          : 'Medical Professional');
      const publicId =
        rawIdentifier.toUpperCase().startsWith('PAT-') ||
        rawIdentifier.toUpperCase().startsWith('DOC-') ||
        rawIdentifier.toUpperCase().startsWith('LOC-') ||
        rawIdentifier.toUpperCase().startsWith('PRT-') ||
        rawIdentifier.toUpperCase().startsWith('ADM-')
          ? rawIdentifier.toUpperCase()
          : this.generatePublicId(resolvedRole, isLocum);
      const authId = `auth_${crypto.randomBytes(8).toString('hex')}`;

      if (this.prisma.isConnected) {
        try {
          user = await this.prisma.user.create({
            data: {
              public_id: publicId,
              role: resolvedRole,
              name,
              phone,
              email,
              auth_id: authId,
              telemedicine_consent: false,
              ndpr_consent: false,
              onboarding_tour_completed: false,
              ...(resolvedRole === Role.DOCTOR || resolvedRole === Role.LOCUM || resolvedRole === Role.THERAPIST
                ? {
                    doctor_profile: {
                      create: {
                        specialty:
                          dto.specialty ||
                          (resolvedRole === Role.THERAPIST
                            ? 'Mental Health & Therapy'
                            : 'General Practice'),
                        is_locum: isLocum || resolvedRole === Role.LOCUM,
                        mdcn_license_number:
                          dto.mdcn_license_number ||
                          `MDCN-TMP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
                        medical_degree_details:
                          dto.medical_degree_details || 'Pending Credential Submission',
                        profile_completed: false,
                        verification_status: VerificationStatus.PENDING,
                        consultation_fee: dto.consultation_fee ?? 10000.0,
                        followup_fee: dto.followup_fee ?? 5000.0,
                      },
                    },
                  }
                : resolvedRole === Role.PARTNER
                ? {
                    partner_profile: {
                      create: {
                        facility_name: dto.facility_name || name,
                        facility_type: dto.partner_type || 'PHARMACY',
                        profile_completed: false,
                        verification_status: VerificationStatus.PENDING,
                      },
                    },
                  }
                : resolvedRole === Role.ADMIN
                ? {
                    admin_profile: {
                      create: {
                        rbac_role: dto.rbac_role || 'OPS_DISPATCH',
                        permissions: ['live_ops'],
                        is_active: true,
                      },
                    },
                  }
                : {
                    patient_profile: {
                      create: {
                        preferred_languages: ['English'],
                      },
                    },
                  }),
            },
            include: {
              doctor_profile: true,
              patient_profile: true,
              partner_profile: true,
              admin_profile: true,
            },
          });
        } catch (err: any) {
          this.logger.warn(`Failed to persist user in DB: ${err?.message}. Saving in memory.`);
        }
      }

      if (!user) {
        const userId = crypto.randomUUID();
        user = {
          id: userId,
          public_id: publicId,
          role: resolvedRole,
          name,
          phone,
          email,
          auth_id: authId,
          telemedicine_consent: false,
          ndpr_consent: false,
          onboarding_tour_completed: false,
          created_at: new Date(),
          doctor_profile:
            resolvedRole === Role.DOCTOR || resolvedRole === Role.LOCUM || resolvedRole === Role.THERAPIST
              ? {
                  id: crypto.randomUUID(),
                  user_id: userId,
                  specialty: dto.specialty || 'General Practice',
                  is_locum: isLocum || resolvedRole === Role.LOCUM,
                  mdcn_license_number: dto.mdcn_license_number || `MDCN-TMP-${Date.now()}`,
                  medical_degree_details: dto.medical_degree_details || 'Pending Credential Submission',
                  profile_completed: false,
                  verification_status: VerificationStatus.PENDING,
                  consultation_fee: dto.consultation_fee ?? 10000.0,
                  followup_fee: dto.followup_fee ?? 5000.0,
                }
              : null,
          partner_profile:
            resolvedRole === Role.PARTNER
              ? {
                  id: crypto.randomUUID(),
                  user_id: userId,
                  facility_name: dto.facility_name || name,
                  facility_type: dto.partner_type || 'PHARMACY',
                  profile_completed: false,
                  verification_status: VerificationStatus.PENDING,
                }
              : null,
          admin_profile:
            resolvedRole === Role.ADMIN
              ? {
                  id: crypto.randomUUID(),
                  user_id: userId,
                  rbac_role: dto.rbac_role || 'OPS_DISPATCH',
                  permissions: ['live_ops'],
                  is_active: true,
                }
              : null,
          patient_profile: resolvedRole === Role.PATIENT ? { id: crypto.randomUUID() } : null,
        };
        this.inMemoryUsers.set(user.id, user);
      }
    }

    const effectiveRbacRole =
      user.admin_profile?.rbac_role ||
      dto.rbac_role ||
      (user.role === Role.ADMIN ? 'SUPER_ADMIN' : undefined);
    const effectivePermissions: string[] = user.admin_profile?.permissions || [];
    const effectiveVerificationStatus =
      user.doctor_profile?.verification_status ?? user.partner_profile?.verification_status;

    const sanitizedPhone = sanitizeEditablePhone(user.phone);

    const payload = {
      sub: user.id,
      public_id: user.public_id,
      role: user.role,
      name: user.name,
      phone: sanitizedPhone,
      email: user.email,
      telemedicine_consent: user.telemedicine_consent,
      ndpr_consent: user.ndpr_consent,
      verification_status: effectiveVerificationStatus,
      rbac_role: effectiveRbacRole,
      permissions: effectivePermissions,
    };

    const token = this.jwtService.sign(payload);
    if (isNewlyRegistered && user.email) {
      void this.notifications?.sendWelcomeEmail({
        userId: user.id,
        email: user.email,
        name: user.name,
        publicId: user.public_id,
      });
    }
    const devMeta = parseDeviceSessionMetadata(clientMeta?.userAgent, clientMeta?.deviceId);
    const refreshToken = `rt_${crypto.randomBytes(32).toString('hex')}`;
    const issuedAtMs = Date.now();
    await this.redis.set(
      `refresh:${refreshToken}`,
      JSON.stringify({
        user_id: user.id,
        device_id: devMeta.id,
        initial_iat_ms: issuedAtMs,
        payload,
      }),
      30 * 24 * 60 * 60,
    );

    if (this.prisma.isConnected) {
      await this.prisma.auditLog
        .create({
          data: {
            user_id: user.id,
            action: 'USER_DEVICE_SESSION_ACTIVE',
            target_record: JSON.stringify({
              id: devMeta.id,
              device_label: devMeta.device_label,
              browser: devMeta.browser,
              os: devMeta.os,
              last_active_at: new Date().toISOString(),
            }),
          },
        })
        .catch(() => undefined);
    }

    const nextRoute = this.resolveNextRoute(user, isNewlyRegistered);

    return {
      access_token: token,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_in: '1h',
      is_new_user: isNewlyRegistered,
      next_route: nextRoute,
      user: {
        id: user.id,
        public_id: user.public_id,
        role: user.role,
        name: user.name,
        phone: sanitizedPhone,
        email: user.email,
        telemedicine_consent: user.telemedicine_consent,
        ndpr_consent: user.ndpr_consent,
        onboarding_tour_completed: Boolean(user.onboarding_tour_completed),
        location_state: user.location_state || 'Lagos',
        location_city: user.location_city || 'Lagos',
        theme_preference: user.theme_preference || 'LIGHT',
        verification_status: effectiveVerificationStatus,
        rbac_role: effectiveRbacRole,
        permissions: effectivePermissions,
        doctor_profile: user.doctor_profile,
        patient_profile: user.patient_profile,
        partner_profile: user.partner_profile,
        admin_profile: user.admin_profile,
      },
    };
  }

  async refreshAccessToken(refreshToken: string) {
    const rawSession = await this.redis.get(`refresh:${refreshToken}`);
    if (!rawSession) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const session = JSON.parse(rawSession) as {
      user_id: string;
      device_id?: string;
      initial_iat_ms?: number;
      payload: Record<string, unknown>;
    };

    if (this.prisma.isConnected) {
      const user = await this.prisma.user
        .findUnique({
          where: { id: session.user_id },
          include: { admin_profile: true },
        })
        .catch(() => null);
      if (
        !user ||
        user.is_suspended ||
        (user.role === Role.ADMIN && user.admin_profile && !user.admin_profile.is_active)
      ) {
        await this.redis.del(`refresh:${refreshToken}`);
        throw new UnauthorizedException('Account is suspended or inactive. Please sign in again.');
      }

      if (session.initial_iat_ms && session.device_id) {
        const revocations = await this.prisma.auditLog
          .findMany({
            where: {
              user_id: user.id,
              action: { in: ['USER_DEVICE_SESSION_REVOKED', 'USER_SESSIONS_REVOKED'] },
              timestamp: { gt: new Date(session.initial_iat_ms) },
            },
            orderBy: { timestamp: 'desc' },
            take: 10,
          })
          .catch(() => []);

        for (const rev of revocations) {
          if (
            rev.action === 'USER_DEVICE_SESSION_REVOKED' &&
            rev.target_record === `SESSION_REVOKED:${session.device_id}`
          ) {
            await this.redis.del(`refresh:${refreshToken}`);
            throw new UnauthorizedException(
              'This device session has been signed out. Please log in again.',
            );
          }
          if (rev.action === 'USER_SESSIONS_REVOKED') {
            const activeAfterRevoke = await this.prisma.auditLog
              .findFirst({
                where: {
                  user_id: user.id,
                  action: 'USER_DEVICE_SESSION_ACTIVE',
                  target_record: { contains: `"id":"${session.device_id}"` },
                  timestamp: { gt: rev.timestamp },
                },
              })
              .catch(() => null);
            if (!activeAfterRevoke) {
              await this.redis.del(`refresh:${refreshToken}`);
              throw new UnauthorizedException(
                'All other device sessions were signed out. Please log in again.',
              );
            }
          }
        }
      }
    }

    await this.redis.del(`refresh:${refreshToken}`);

    const newRefreshToken = `rt_${crypto.randomBytes(32).toString('hex')}`;
    await this.redis.set(
      `refresh:${newRefreshToken}`,
      JSON.stringify(session),
      30 * 24 * 60 * 60,
    );

    return {
      access_token: this.jwtService.sign(session.payload),
      refresh_token: newRefreshToken,
      token_type: 'Bearer',
      expires_in: '1h',
    };
  }

  async logout(refreshToken: string) {
    await this.redis.del(`refresh:${refreshToken}`);
  }

  async completeOnboardingTour(userId: string) {
    if (this.prisma.isConnected) {
      try {
        await this.prisma.user.update({
          where: { id: userId },
          data: { onboarding_tour_completed: true },
        });
      } catch (err: any) {
        this.logger.warn(`Failed to mark onboarding tour complete: ${err?.message}`);
      }
    }
    const mem = this.inMemoryUsers.get(userId);
    if (mem) mem.onboarding_tour_completed = true;
    return { success: true, onboarding_tour_completed: true };
  }

  /**
   * Enforce Telemedicine + NDPR Consent capture
   */
  async updateConsent(userId: string, dto: ConsentDto) {
    if (!dto.telemedicine_consent || !dto.ndpr_consent) {
      throw new BadRequestException(
        'Both Telemedicine Consent and NDPR Consent must be accepted to continue.',
      );
    }
    if (this.prisma.isConnected) {
      try {
        const updated = await this.prisma.user.update({
          where: { id: userId },
          data: {
            telemedicine_consent: dto.telemedicine_consent,
            ndpr_consent: dto.ndpr_consent,
            consent_accepted_at:
              dto.telemedicine_consent && dto.ndpr_consent ? new Date() : null,
          },
          include: {
            doctor_profile: true,
            patient_profile: true,
            partner_profile: true,
            admin_profile: true,
          },
        });
        return updated;
      } catch (err: any) {
        this.logger.warn(`Failed to update consent in DB: ${err?.message}`);
      }
    }

    const user = this.inMemoryUsers.get(userId);
    if (user) {
      user.telemedicine_consent = dto.telemedicine_consent;
      user.ndpr_consent = dto.ndpr_consent;
      return user;
    }

    return {
      id: userId,
      telemedicine_consent: dto.telemedicine_consent,
      ndpr_consent: dto.ndpr_consent,
    };
  }

  /**
   * Get user profile
   */
  async getProfile(userId: string) {
    if (this.prisma.isConnected) {
      try {
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          include: {
            doctor_profile: true,
            patient_profile: true,
            partner_profile: true,
            admin_profile: true,
          },
        });
        if (user) return user;
      } catch (err: any) {
        this.logger.warn(`Prisma getProfile error: ${err?.message}`);
      }
    }

    const memUser = this.inMemoryUsers.get(userId);
    if (memUser) return memUser;

    throw new NotFoundException('User profile not found');
  }

  /**
   * Helper to find user by ID
   */
  async findById(userId: string): Promise<User | null> {
    if (this.prisma.isConnected) {
      try {
        return await this.prisma.user.findUnique({ where: { id: userId } });
      } catch {
        // Fallback
      }
    }
    return this.inMemoryUsers.get(userId) || null;
  }
}
