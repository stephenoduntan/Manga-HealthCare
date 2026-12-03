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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { BookingsModule } from '../bookings/bookings.module';
import { BookingsService } from '../bookings/bookings.service';
import { QueueService } from '../bookings/queue.service';
import { CreateSlotDto } from '../bookings/dto/create-slot.dto';
import { S3Adapter } from '../integrations/s3.adapter';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { MdcnVerifiedGuard } from '../common/guards/mdcn-verified.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RequireMdcnVerified } from '../common/decorators/mdcn-verified.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class DoctorsService {
  private memoryOnboarding = new Map<string, any>();
  private memoryLiveStatus = new Map<string, boolean>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly bookingsService: BookingsService,
    private readonly queueService: QueueService,
    @Optional() private readonly s3Adapter?: S3Adapter,
  ) {}

  async getMyProfile(userId: string) {
    if (this.prisma.isConnected) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { doctor_profile: true },
      });
      if (user) {
        return {
          id: user.id,
          public_id: user.public_id,
          role: user.role,
          name: user.name,
          email: user.email,
          phone: user.phone,
          onboarding_tour_completed: user.onboarding_tour_completed,
          verification_status:
            user.doctor_profile?.verification_status || VerificationStatus.PENDING,
          doctor_profile: user.doctor_profile,
        };
      }
    }

    const mem = this.memoryOnboarding.get(userId);
    return {
      id: userId,
      verification_status: mem?.verification_status || VerificationStatus.PENDING,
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
        'consultations',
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
        'consultations',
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
      document_url: `/uploads/consultations/${keyName}`,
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
      is_locum?: boolean;
    },
  ) {
    if (!body.mdcn_license_number || !body.medical_degree_details || !body.specialty) {
      throw new BadRequestException(
        'mdcn_license_number, medical_degree_details, and specialty are required',
      );
    }

    const schedulePayload =
      body.availability_days || body.shift_hours
        ? {
            days: body.availability_days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            shift_hours: body.shift_hours || '09:00 AM - 05:00 PM (WAT)',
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

  async setLiveStatus(doctorId: string, isOnline: boolean) {
    this.memoryLiveStatus.set(doctorId, isOnline);

    if (this.prisma.isConnected) {
      try {
        await this.prisma.doctorProfile.update({
          where: { user_id: doctorId },
          data: { is_online: isOnline },
        });
      } catch {
        // Fallback when profile hasn't been created yet
      }
    }

    return {
      success: true,
      doctor_id: doctorId,
      is_online: isOnline,
      status: isOnline ? 'ONLINE_FOR_INSTANT_LOBBY' : 'OFFLINE',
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

  @Get('me/profile')
  @Roles('DOCTOR', 'THERAPIST', 'LOCUM', 'ADMIN')
  async getMyProfile(@CurrentUser('id') userId: string) {
    return this.doctorsService.getMyProfile(userId);
  }

  @Post('onboarding/document')
  @Roles('DOCTOR', 'THERAPIST', 'LOCUM', 'ADMIN')
  @UseInterceptors(FileInterceptor('document'))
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
  @Roles('DOCTOR', 'LOCUM', 'ADMIN')
  @RequireMdcnVerified()
  async toggleLiveStatus(
    @CurrentUser('id') doctorId: string,
    @Body() body: { is_online: boolean },
  ) {
    return this.doctorsService.setLiveStatus(doctorId, Boolean(body?.is_online));
  }

  @Get('queue')
  @Roles('DOCTOR', 'LOCUM', 'ADMIN')
  @RequireMdcnVerified()
  async getQueue() {
    return this.doctorsService.getWaitingQueue();
  }

  @Post('queue/:bookingId/claim')
  @Roles('DOCTOR', 'LOCUM', 'ADMIN')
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
