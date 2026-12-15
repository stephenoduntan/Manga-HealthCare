import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ConsultationsService } from './consultations.service';
import { StartConsultationDto } from './dto/start-consultation.dto';
import { SaveNotesDto } from './dto/save-notes.dto';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { CLINICAL_UPLOAD_MULTER_OPTIONS } from '../common/utils/upload-validation.util';
import { AuditTarget } from '../common/decorators/audit-target.decorator';

@Controller('api/v1/consultations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ConsultationsController {
  constructor(private readonly consultationsService: ConsultationsService) {}

  @Post(':bookingId/start')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  @AuditTarget('consultations')
  @HttpCode(HttpStatus.OK)
  async startSessionByBookingId(
    @Param('bookingId') bookingId: string,
    @Body() body: Partial<StartConsultationDto>,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.consultationsService.startSession(
      { booking_id: bookingId, mode: body?.mode },
      user,
    );
  }

  @Post('start')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async startSession(
    @Body() dto: StartConsultationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.consultationsService.startSession(dto, user);
  }

  @Get(':id/patient-context')
  @Roles('DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  @AuditTarget('patient_profiles')
  async getPatientContext(
    @Param('id') consultationId: string,
    @CurrentUser('id') doctorId: string,
  ) {
    return this.consultationsService.getPatientContext(consultationId, doctorId);
  }

  @Post(':id/attachments')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  @UseInterceptors(FileInterceptor('image', CLINICAL_UPLOAD_MULTER_OPTIONS))
  @AuditTarget('consultations')
  @HttpCode(HttpStatus.OK)
  async handleAttachment(
    @Param('id') consultationId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: { filename?: string; content_type?: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (file) {
      return this.consultationsService.uploadImage(consultationId, file, user);
    }
    return this.consultationsService.requestAttachmentPresignedUrl(
      consultationId,
      body?.filename || 'clinical-attachment.jpg',
      body?.content_type || 'image/jpeg',
      user,
    );
  }

  @Post(':id/upload-image')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  @UseInterceptors(FileInterceptor('image', CLINICAL_UPLOAD_MULTER_OPTIONS))
  @HttpCode(HttpStatus.OK)
  async uploadImage(
    @Param('id') consultationId: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.consultationsService.uploadImage(consultationId, file, user);
  }

  @Post(':id/notes')
  @Roles('DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async saveNotes(
    @Param('id') consultationId: string,
    @Body() dto: SaveNotesDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.consultationsService.saveNotes(consultationId, dto, user);
  }

  @Post(':id/prescriptions')
  @Roles('DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  async issuePrescription(
    @Param('id') consultationId: string,
    @Body() dto: CreatePrescriptionDto,
    @CurrentUser() doctorUser: AuthenticatedUser,
  ) {
    return this.consultationsService.issuePrescription(consultationId, dto, doctorUser);
  }

  @Post(':id/end')
  @Roles('DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async endSession(
    @Param('id') consultationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.consultationsService.endSession(consultationId, user);
  }

  @Post(':id/heartbeat')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async heartbeat(
    @Param('id') consultationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.consultationsService.recordAttendanceHeartbeat(consultationId, user, false);
  }

  @Post(':id/leave')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async leaveSession(
    @Param('id') consultationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.consultationsService.recordAttendanceHeartbeat(consultationId, user, true);
  }

  @Get(':id/messages')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  async getMessages(
    @Param('id') consultationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.consultationsService.getChatMessages(consultationId, user);
  }

  @Post(':id/messages')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  async postMessage(
    @Param('id') consultationId: string,
    @Body() body: { text: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.consultationsService.postChatMessage(consultationId, body?.text || '', user);
  }

  @Get('documents/local/:folder/:fileName')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'PARTNER', 'ADMIN')
  async downloadLocalDocument(
    @Param('folder') folder: 'prescriptions' | 'consultations' | 'credentials',
    @Param('fileName') fileName: string,
    @CurrentUser() user: AuthenticatedUser,
    @Res() res: Response,
  ) {
    const allowedFolders = new Set(['prescriptions', 'consultations', 'credentials']);
    if (!allowedFolders.has(folder)) {
      res.status(404).end();
      return;
    }
    const buf = await this.consultationsService.getLocalDocumentBuffer(folder, fileName, user);
    const isPdf = fileName.toLowerCase().endsWith('.pdf');
    const safeFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    res.set({
      'Content-Type': isPdf ? 'application/pdf' : 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${safeFileName}"`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Length': buf.length,
    });
    res.end(buf);
  }

  @Get(':id')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  async getConsultation(
    @Param('id') consultationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.consultationsService.getConsultation(consultationId, user);
  }

  @Get(':id/prescription/pdf')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'PARTNER', 'ADMIN')
  async downloadPrescriptionPdf(
    @Param('id') consultationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Res() res: Response,
  ) {
    const buffer = await this.consultationsService.getPrescriptionPdfBuffer(consultationId, user);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename=prescription-${consultationId.slice(0, 8)}.pdf`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }
}
