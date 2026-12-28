import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PartnersService } from './partners.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuditTarget } from '../common/decorators/audit-target.decorator';
import { CLINICAL_UPLOAD_MULTER_OPTIONS } from '../common/utils/upload-validation.util';

@Controller('api/v1/partners')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PartnersController {
  constructor(private readonly partnersService: PartnersService) {}

  @Get('me/profile')
  @Roles('PARTNER', 'ADMIN')
  async getMyProfile(@CurrentUser('id') userId: string) {
    return this.partnersService.getMyProfile(userId);
  }

  @Patch('me/profile')
  @Roles('PARTNER', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async updateMyProfile(
    @CurrentUser('id') userId: string,
    @Body()
    body: {
      facility_name?: string;
      facility_type?: string;
      license_number?: string;
      license_document_url?: string;
      contact_person?: string;
      phone?: string;
      address?: string;
      city?: string;
      state?: string;
      availability_days?: string[];
      shift_hours?: string;
      availability_schedule_config?: Record<string, any>;
      ndpr_consent?: boolean;
      telemedicine_consent?: boolean;
    },
  ) {
    return this.partnersService.updateMyProfile(userId, body);
  }

  @Get('fulfillments')
  @Roles('PARTNER', 'ADMIN')
  async getFulfillmentHistory(@CurrentUser('id') userId: string) {
    return this.partnersService.getFulfillmentHistory(userId);
  }

  @Post('onboarding/document')
  @Roles('PARTNER', 'ADMIN')
  @UseInterceptors(FileInterceptor('document', CLINICAL_UPLOAD_MULTER_OPTIONS))
  @HttpCode(HttpStatus.OK)
  async uploadDocument(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: { file_name?: string },
  ) {
    return this.partnersService.uploadOnboardingDocument(userId, file, body?.file_name);
  }

  @Post('onboarding')
  @Roles('PARTNER', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async submitOnboarding(
    @CurrentUser('id') userId: string,
    @Body()
    body: {
      facility_name: string;
      facility_type: string;
      license_number: string;
      address: string;
      city?: string;
      state?: string;
      contact_person?: string;
      phone?: string;
      license_document_url?: string;
      availability_days?: string[];
      shift_hours?: string;
      availability_schedule_config?: Record<string, any>;
      ndpr_consent?: boolean;
      telemedicine_consent?: boolean;
    },
  ) {
    return this.partnersService.submitOnboarding(userId, body);
  }

  @Get('lookup/:patientPublicId')
  @Roles('PARTNER', 'ADMIN', 'DOCTOR', 'LOCUM')
  @AuditTarget('prescriptions')
  async lookupPatientRecords(
    @Param('patientPublicId') patientPublicId: string,
    @CurrentUser('id') partnerUserId: string,
  ) {
    return this.partnersService.lookupPatientRecords(patientPublicId, partnerUserId);
  }

  @Patch('prescriptions/:id/fulfill')
  @Roles('PARTNER', 'ADMIN')
  @AuditTarget('prescriptions')
  @HttpCode(HttpStatus.OK)
  async fulfillPrescription(
    @Param('id') prescriptionId: string,
    @CurrentUser('id') partnerUserId: string,
  ) {
    return this.partnersService.fulfillPrescription(prescriptionId, partnerUserId);
  }

  @Post('diagnostics/:consultationId/result')
  @Roles('PARTNER', 'ADMIN')
  @AuditTarget('consultations')
  @UseInterceptors(FileInterceptor('result', CLINICAL_UPLOAD_MULTER_OPTIONS))
  @HttpCode(HttpStatus.OK)
  async uploadDiagnosticResult(
    @Param('consultationId') consultationId: string,
    @CurrentUser('id') partnerUserId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: { test_name?: string; notes?: string; file_name?: string },
  ) {
    return this.partnersService.uploadDiagnosticResult(consultationId, partnerUserId, file, body);
  }
}
