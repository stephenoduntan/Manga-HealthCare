import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  NotFoundException,
  Optional,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { sanitizeEditablePhone } from '../common/utils/phone.util';
import { BookingsModule } from '../bookings/bookings.module';
import { BookingsService } from '../bookings/bookings.service';
import { QueueService } from '../bookings/queue.service';
import { CreateSlotDto } from '../bookings/dto/create-slot.dto';
import { S3Adapter } from '../integrations/s3.adapter';
import { PaystackAdapter } from '../integrations/paystack.adapter';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { MdcnVerifiedGuard } from '../common/guards/mdcn-verified.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RequireMdcnVerified } from '../common/decorators/mdcn-verified.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CLINICAL_UPLOAD_MULTER_OPTIONS } from '../common/utils/upload-validation.util';

@Injectable()
export class DoctorsService {
  private memoryOnboarding = new Map<string, any>();
  private memoryLiveStatus = new Map<string, boolean>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly bookingsService: BookingsService,
    private readonly queueService: QueueService,
    @Optional() private readonly s3Adapter?: S3Adapter,
    @Optional() private readonly paystackAdapter?: PaystackAdapter,
  ) {}

  async listNigerianBanks() {
    if (this.paystackAdapter) {
      return this.paystackAdapter.listNigerianBanks();
    }
    return [
      { name: 'Access Bank', code: '044' },
      { name: 'Fidelity Bank', code: '070' },
      { name: 'First Bank of Nigeria', code: '011' },
      { name: 'Guaranty Trust Bank', code: '058' },
      { name: 'United Bank For Africa', code: '033' },
      { name: 'Zenith Bank', code: '057' },
    ];
  }

  async resolveBankAccount(accountNumber: string, bankCode: string) {
    if (!this.paystackAdapter) {
      return {
        resolved: false,
        message: 'Bank resolution service not configured; enter account holder name manually.',
      };
    }
    return this.paystackAdapter.resolveBankAccount(accountNumber, bankCode);
  }

  async getMyProfile(userId: string) {
    if (this.prisma.isConnected) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { doctor_profile: true },
      });
      if (user) {
        const sched = (user.doctor_profile?.availability_schedule as any) || null;
        const cleanPhone = sanitizeEditablePhone(user.phone);
        return {
          id: user.id,
          public_id: user.public_id,
          role: user.role,
          name: user.name,
          email: user.email,
          phone: cleanPhone,
          gender: user.gender || null,
          ndpr_consent: user.ndpr_consent,
          telemedicine_consent: user.telemedicine_consent,
          consent_accepted_at: user.consent_accepted_at,
          onboarding_tour_completed: user.onboarding_tour_completed,
          verification_status:
            user.doctor_profile?.verification_status || VerificationStatus.PENDING,
          is_online: Boolean(user.doctor_profile?.is_online),
          consultations_paused: Boolean(sched?.consultations_paused),
          blocked_periods: Array.isArray(sched?.blocked_periods) ? sched.blocked_periods : [],
          payout_account: sched?.payout_account || null,
          doctor_profile: user.doctor_profile,
        };
      }
    }

    const mem = this.memoryOnboarding.get(userId);
    const memLive = this.memoryLiveStatus.get(userId);
    return {
      id: userId,
      verification_status: mem?.verification_status || VerificationStatus.PENDING,
      is_online: memLive !== undefined ? memLive : false,
      consultations_paused: Boolean(mem?.consultations_paused),
      blocked_periods: Array.isArray(mem?.blocked_periods) ? mem.blocked_periods : [],
      doctor_profile: mem || null,
    };
  }

  async uploadOnboardingDocument(
    userId: string,
    file?: Express.Multer.File,
    fallbackName?: string,
  ) {
    const safeName = (file?.originalname || fallbackName || `mdcn-license-${Date.now()}.pdf`).replace(
      /[^a-zA-Z0-9._-]/g,
      '_',
    );
    const keyName = `doc-${userId.slice(0, 8)}-${Date.now()}-${safeName}`;
    if (file && this.s3Adapter) {
      const storedUrl = await this.s3Adapter.uploadEncryptedFile(
        'credentials',
        keyName,
        file.buffer,
        file.mimetype || 'application/pdf',
      );
      return {
        success: true,
        file_name: safeName,
        document_url: storedUrl,
      };
    }

    if (this.s3Adapter) {
      const presigned = await this.s3Adapter.createPresignedUploadUrl(
        'credentials',
        keyName,
        'application/pdf',
      );
      return {
        success: true,
        file_name: safeName,
        document_url: presigned.upload_url,
        file_key: presigned.file_key,
      };
    }

    return {
      success: true,
      file_name: safeName,
      document_url: `/api/v1/consultations/documents/local/credentials/${keyName}`,
    };
  }

  async submitOnboarding(
    userId: string,
    body: {
      name?: string;
      mdcn_license_number: string;
      medical_degree_details: string;
      years_experience?: number;
      specialty: string;
      bio?: string;
      languages?: string[];
      consultation_fee?: number;
      followup_fee?: number;
      license_document_url?: string;
      availability_days?: string[];
      shift_hours?: string;
      availability_schedule_config?: Record<string, any>;
      regulatory_body?: string;
      payout_account?: {
        bank_name?: string;
        bank_code?: string;
        account_number?: string;
        account_name?: string;
      };
      is_locum?: boolean;
    },
  ) {
    if (!body.mdcn_license_number || !body.medical_degree_details || !body.specialty) {
      throw new BadRequestException(
        'License/registration number, professional degrees, and clinical specialty are required',
      );
    }

    const schedulePayload =
      body.availability_days ||
      body.shift_hours ||
      body.availability_schedule_config ||
      body.payout_account ||
      body.regulatory_body
        ? {
            days: body.availability_days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            shift_hours: body.shift_hours || '09:00 - 17:00',
            ...(body.regulatory_body ? { regulatory_body: body.regulatory_body } : {}),
            ...(body.availability_schedule_config
              ? { schedule_config: body.availability_schedule_config }
              : {}),
            ...(body.payout_account
              ? {
                  payout_account: {
                    bank_name: body.payout_account.bank_name?.trim() || '',
                    bank_code: body.payout_account.bank_code?.trim() || '',
                    account_number: body.payout_account.account_number?.trim() || '',
                    account_name: body.payout_account.account_name?.trim() || '',
                  },
                }
              : {}),
          }
        : undefined;

    if (this.prisma.isConnected) {
      if (body.name?.trim()) {
        await this.prisma.user
          .update({
            where: { id: userId },
            data: { name: body.name.trim() },
          })
          .catch(() => undefined);
      }

      const profile = await this.prisma.doctorProfile.upsert({
        where: { user_id: userId },
        create: {
          user_id: userId,
          mdcn_license_number: body.mdcn_license_number.trim(),
          medical_degree_details: body.medical_degree_details.trim(),
          years_experience: body.years_experience ? Number(body.years_experience) : null,
          specialty: body.specialty.trim(),
          bio: body.bio?.trim() || null,
          languages: body.languages?.length ? body.languages : ['English'],
          consultation_fee: body.consultation_fee ?? 10000,
          followup_fee: body.followup_fee ?? 5000,
          license_document_url: body.license_document_url?.trim() || null,
          availability_schedule: schedulePayload ?? undefined,
          profile_completed: true,
          is_locum: Boolean(body.is_locum),
          verification_status: VerificationStatus.PENDING,
        },
        update: {
          mdcn_license_number: body.mdcn_license_number.trim(),
          medical_degree_details: body.medical_degree_details.trim(),
          years_experience: body.years_experience ? Number(body.years_experience) : undefined,
          specialty: body.specialty.trim(),
          bio: body.bio?.trim() || null,
          languages: body.languages?.length ? body.languages : ['English'],
          consultation_fee: body.consultation_fee ?? 10000,
          followup_fee: body.followup_fee ?? 5000,
          license_document_url: body.license_document_url?.trim() || undefined,
          availability_schedule: schedulePayload ?? undefined,
          profile_completed: true,
          is_locum: body.is_locum ?? undefined,
          verification_status: VerificationStatus.PENDING,
          rejection_reason: null,
        },
      });

      await this.prisma.auditLog
        .create({
          data: {
            user_id: userId,
            action: 'DOCTOR_REGISTRATION_SUBMITTED',
            target_record: `DOCTOR_PROFILE:${profile.id}`,
          },
        })
        .catch(() => undefined);

      return {
        success: true,
        profile,
        verification_status: profile.verification_status,
        next_route: '/doctor/dashboard?tour=1',
        message: 'Onboarding credentials submitted and queued for Admin MDCN verification.',
      };
    }

    const record = {
      user_id: userId,
      ...body,
      availability_schedule: schedulePayload,
      profile_completed: true,
      verification_status: VerificationStatus.PENDING,
      updated_at: new Date().toISOString(),
    };
    this.memoryOnboarding.set(userId, record);
    return {
      success: true,
      profile: record,
      verification_status: VerificationStatus.PENDING,
      next_route: '/doctor/dashboard?tour=1',
      message: 'Onboarding credentials submitted and queued for Admin MDCN verification.',
    };
  }

  async updateMyProfile(
    userId: string,
    body: {
      phone?: string;
      gender?: string;
      specialty?: string;
      medical_degree_details?: string;
      years_experience?: number;
      bio?: string;
      languages?: string[];
      consultation_fee?: number;
      followup_fee?: number;
      availability_days?: string[];
      shift_hours?: string;
      availability_schedule_config?: Record<string, any>;
      regulatory_body?: string;
      consultations_paused?: boolean;
      blocked_periods?: Array<{
        id?: string;
        type?: 'DAY' | 'DURATION' | 'PERIOD';
        start_date: string;
        end_date?: string;
        start_time?: string;
        end_time?: string;
        reason?: string;
      }>;
      payout_account?: {
        bank_name?: string;
        bank_code?: string;
        account_number?: string;
        account_name?: string;
      };
    },
  ) {
    const cleanPhone = body.phone?.trim();
    const cleanGender = body.gender?.trim();

    if (this.prisma.isConnected) {
      if (cleanPhone) {
        const collision = await this.prisma.user.findFirst({
          where: { phone: cleanPhone, id: { not: userId } },
          select: { id: true },
        });
        if (collision) {
          throw new BadRequestException('This phone number is already registered to another account.');
        }
      }

      if (cleanPhone || cleanGender !== undefined) {
        await this.prisma.user.update({
          where: { id: userId },
          data: {
            ...(cleanPhone ? { phone: cleanPhone } : {}),
            ...(cleanGender !== undefined ? { gender: cleanGender || null } : {}),
          },
        });
      }

      const existing = await this.prisma.doctorProfile.findUnique({ where: { user_id: userId } });
      if (existing) {
        const prevSched = (existing.availability_schedule as any) || {};
        const nextSchedule = {
          days: body.availability_days || prevSched.days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          shift_hours: body.shift_hours || prevSched.shift_hours || '09:00 - 17:00',
          ...(body.regulatory_body || prevSched.regulatory_body
            ? { regulatory_body: body.regulatory_body || prevSched.regulatory_body }
            : {}),
          ...(body.availability_schedule_config || prevSched.schedule_config
            ? {
                schedule_config:
                  body.availability_schedule_config || prevSched.schedule_config,
              }
            : {}),
          consultations_paused:
            body.consultations_paused !== undefined
              ? Boolean(body.consultations_paused)
              : Boolean(prevSched.consultations_paused),
          blocked_periods: Array.isArray(body.blocked_periods)
            ? body.blocked_periods
            : Array.isArray(prevSched.blocked_periods)
            ? prevSched.blocked_periods
            : [],
          payout_account: body.payout_account
            ? {
                bank_name: body.payout_account.bank_name?.trim() || '',
                bank_code: body.payout_account.bank_code?.trim() || '',
                account_number: body.payout_account.account_number?.trim() || '',
                account_name: body.payout_account.account_name?.trim() || '',
              }
            : prevSched.payout_account,
        };

        const isVerifiedDoctor = existing.verification_status === VerificationStatus.VERIFIED;
        await this.prisma.doctorProfile.update({
          where: { user_id: userId },
          data: {
            ...(!isVerifiedDoctor && body.specialty?.trim()
              ? { specialty: body.specialty.trim() }
              : {}),
            ...(body.medical_degree_details?.trim()
              ? { medical_degree_details: body.medical_degree_details.trim() }
              : {}),
            ...(body.years_experience !== undefined
              ? { years_experience: Number(body.years_experience) }
              : {}),
            ...(body.bio !== undefined ? { bio: body.bio?.trim() || null } : {}),
            ...(Array.isArray(body.languages) && body.languages.length > 0
              ? { languages: body.languages }
              : {}),
            ...(body.consultation_fee !== undefined
              ? { consultation_fee: Number(body.consultation_fee) }
              : {}),
            ...(body.followup_fee !== undefined ? { followup_fee: Number(body.followup_fee) } : {}),
            ...(body.consultations_paused !== undefined
              ? { is_online: !Boolean(body.consultations_paused) }
              : {}),
            availability_schedule: nextSchedule,
          },
        });
      }

      await this.prisma.auditLog
        .create({
          data: {
            user_id: userId,
            action: 'DOCTOR_PROFILE_UPDATED',
            target_record: `DOCTOR:${userId}`,
          },
        })
        .catch(() => undefined);

      return {
        success: true,
        profile: await this.getMyProfile(userId),
        message: 'Clinician profile details updated.',
      };
    }

    const mem = this.memoryOnboarding.get(userId) || {};
    const next = { ...mem, ...body, updated_at: new Date().toISOString() };
    this.memoryOnboarding.set(userId, next);
    return { success: true, profile: next, message: 'Clinician profile details updated.' };
  }

  async createSlot(doctorId: string, dto: CreateSlotDto) {
    return this.bookingsService.createSlot(doctorId, dto);
  }

  async deleteSlot(doctorId: string, userRole: string, slotId: string) {
    if (!this.prisma.isConnected) {
      return { success: true, deleted_slot_id: slotId };
    }

    const slot = await this.prisma.availabilitySlot.findUnique({ where: { id: slotId } });
    if (!slot) {
      throw new NotFoundException(`Availability slot ${slotId} not found`);
    }
    if (slot.doctor_id !== doctorId && userRole !== Role.ADMIN) {
      throw new ForbiddenException('You can only delete your own availability slots');
    }
    if (slot.is_booked) {
      throw new BadRequestException('Cannot delete a slot that has already been booked');
    }

    await this.prisma.availabilitySlot.delete({ where: { id: slotId } });
    return { success: true, deleted_slot_id: slotId };
  }

  async setLiveStatus(
    doctorId: string,
    input: boolean | { is_online?: boolean; consultations_paused?: boolean },
  ) {
    const consultationsPaused =
      typeof input === 'boolean'
        ? !input
        : input.consultations_paused !== undefined
        ? Boolean(input.consultations_paused)
        : input.is_online !== undefined
        ? !Boolean(input.is_online)
        : false;
    const isOnline =
      typeof input === 'boolean'
        ? input
        : input.is_online !== undefined
        ? Boolean(input.is_online)
        : !consultationsPaused;

    this.memoryLiveStatus.set(doctorId, isOnline);
    const mem = this.memoryOnboarding.get(doctorId) || {};
    this.memoryOnboarding.set(doctorId, {
      ...mem,
      consultations_paused: consultationsPaused,
    });

    if (this.prisma.isConnected) {
      try {
        const existing = await this.prisma.doctorProfile.findUnique({
          where: { user_id: doctorId },
          select: { availability_schedule: true },
        });
        const prevSched = (existing?.availability_schedule as any) || {};
        await this.prisma.doctorProfile.update({
          where: { user_id: doctorId },
          data: {
            is_online: isOnline,
            availability_schedule: {
              ...prevSched,
              consultations_paused: consultationsPaused,
            },
          },
        });
      } catch {
        // Fallback when profile hasn't been created yet
      }
    }

    return {
      success: true,
      doctor_id: doctorId,
      is_online: isOnline,
      consultations_paused: consultationsPaused,
      status: consultationsPaused
        ? 'PAUSED'
        : isOnline
        ? 'ONLINE_FOR_INSTANT_LOBBY'
        : 'OFFLINE',
    };
  }

  async getWaitingQueue() {
    return this.queueService.getQueueStatus();
  }

  async claimQueueBooking(doctorId: string, bookingId: string) {
    return this.bookingsService.claimSpecificOrNextFromQueue(doctorId, bookingId);
  }
}

@Controller('api/v1/doctors')
@UseGuards(JwtAuthGuard, RolesGuard, MdcnVerifiedGuard)
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Get('banks')
  @Roles('DOCTOR', 'THERAPIST', 'LOCUM', 'ADMIN')
  async listNigerianBanks() {
    return this.doctorsService.listNigerianBanks();
  }

  @Get('banks/resolve')
  @Roles('DOCTOR', 'THERAPIST', 'LOCUM', 'ADMIN')
  async resolveBankAccount(
    @Query('account_number') accountNumber = '',
    @Query('bank_code') bankCode = '',
  ) {
    return this.doctorsService.resolveBankAccount(accountNumber, bankCode);
  }

  @Get('me/profile')
  @Roles('DOCTOR', 'THERAPIST', 'LOCUM', 'ADMIN')
  async getMyProfile(@CurrentUser('id') userId: string) {
    return this.doctorsService.getMyProfile(userId);
  }

  @Patch('me/profile')
  @Roles('DOCTOR', 'THERAPIST', 'LOCUM', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async updateMyProfile(
    @CurrentUser('id') userId: string,
    @Body()
    body: {
      phone?: string;
      gender?: string;
      specialty?: string;
      medical_degree_details?: string;
      years_experience?: number;
      bio?: string;
      languages?: string[];
      consultation_fee?: number;
      followup_fee?: number;
      availability_days?: string[];
      shift_hours?: string;
      availability_schedule_config?: Record<string, any>;
      regulatory_body?: string;
      consultations_paused?: boolean;
      blocked_periods?: Array<{
        id?: string;
        type?: 'DAY' | 'DURATION' | 'PERIOD';
        start_date: string;
        end_date?: string;
        start_time?: string;
        end_time?: string;
        reason?: string;
      }>;
      payout_account?: {
        bank_name?: string;
        bank_code?: string;
        account_number?: string;
        account_name?: string;
      };
    },
  ) {
    return this.doctorsService.updateMyProfile(userId, body);
  }

  @Post('onboarding/document')
  @Roles('DOCTOR', 'THERAPIST', 'LOCUM', 'ADMIN')
  @UseInterceptors(FileInterceptor('document', CLINICAL_UPLOAD_MULTER_OPTIONS))
  @HttpCode(HttpStatus.OK)
  async uploadDocument(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: { file_name?: string },
  ) {
    return this.doctorsService.uploadOnboardingDocument(userId, file, body?.file_name);
  }

  @Post('onboarding')
  @Roles('DOCTOR', 'THERAPIST', 'LOCUM', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async submitOnboarding(
    @CurrentUser('id') userId: string,
    @Body()
    body: {
      name?: string;
      mdcn_license_number: string;
      medical_degree_details: string;
      years_experience?: number;
      specialty: string;
      bio?: string;
      languages?: string[];
      consultation_fee?: number;
      followup_fee?: number;
      license_document_url?: string;
      availability_days?: string[];
      shift_hours?: string;
      availability_schedule_config?: Record<string, any>;
      regulatory_body?: string;
      payout_account?: {
        bank_name?: string;
        bank_code?: string;
        account_number?: string;
        account_name?: string;
      };
      is_locum?: boolean;
    },
  ) {
    return this.doctorsService.submitOnboarding(userId, body);
  }

  @Post('slots')
  @Roles('DOCTOR', 'THERAPIST', 'ADMIN')
  @RequireMdcnVerified()
  @HttpCode(HttpStatus.CREATED)
  async createSlot(@CurrentUser('id') doctorId: string, @Body() dto: CreateSlotDto) {
    return this.doctorsService.createSlot(doctorId, dto);
  }

  @Delete('slots/:slotId')
  @Roles('DOCTOR', 'THERAPIST', 'ADMIN')
  async deleteSlot(
    @CurrentUser('id') doctorId: string,
    @CurrentUser('role') userRole: string,
    @Param('slotId') slotId: string,
  ) {
    return this.doctorsService.deleteSlot(doctorId, userRole, slotId);
  }

  @Patch('availability/live-status')
  @Roles('DOCTOR', 'THERAPIST', 'LOCUM', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async toggleLiveStatus(
    @CurrentUser('id') doctorId: string,
    @Body() body: { is_online?: boolean; consultations_paused?: boolean },
  ) {
    return this.doctorsService.setLiveStatus(doctorId, body || {});
  }

  @Get('queue')
  @Roles('DOCTOR', 'THERAPIST', 'LOCUM', 'ADMIN')
  @RequireMdcnVerified()
  async getQueue() {
    return this.doctorsService.getWaitingQueue();
  }

  @Post('queue/:bookingId/claim')
  @Roles('DOCTOR', 'THERAPIST', 'LOCUM', 'ADMIN')
  @RequireMdcnVerified()
  @HttpCode(HttpStatus.OK)
  async claimQueuePatient(
    @CurrentUser('id') doctorId: string,
    @Param('bookingId') bookingId: string,
  ) {
    return this.doctorsService.claimQueueBooking(doctorId, bookingId);
  }
}

@Module({
  imports: [BookingsModule],
  controllers: [DoctorsController],
  providers: [DoctorsService],
  exports: [DoctorsService],
})
export class DoctorsModule {}
