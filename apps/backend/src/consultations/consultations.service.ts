import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  Logger,
  Optional,
} from '@nestjs/common';
import { ConsultationMode, BookingStatus, BookingType, Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { StorageService } from '../common/storage/storage.service';
import { PdfService } from './pdf.service';
import { DailyAdapter } from '../integrations/daily.adapter';
import { S3Adapter } from '../integrations/s3.adapter';
import { ResendAdapter } from '../integrations/resend.adapter';
import { NotificationsService } from '../notifications/notifications.module';
import { ConsultationChatGateway } from './chat.gateway';
import { StartConsultationDto } from './dto/start-consultation.dto';
import { SaveNotesDto } from './dto/save-notes.dto';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import * as crypto from 'crypto';
import * as path from 'path';

@Injectable()
export class ConsultationsService {
  private readonly logger = new Logger(ConsultationsService.name);

  // In-memory fallback
  private memoryConsultations = new Map<string, any>();
  private memoryPrescriptions = new Map<string, any>();
  private memoryChatMessages = new Map<string, Array<{
    id: string;
    sender_id: string;
    sender_role: string;
    sender_name: string;
    text: string;
    timestamp: string;
  }>>();

  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
    private pdfService: PdfService,
    @Optional() private dailyAdapter?: DailyAdapter,
    @Optional() private s3Adapter?: S3Adapter,
    @Optional() private resendAdapter?: ResendAdapter,
    @Optional() private notifications?: NotificationsService,
    @Optional() private chatGateway?: ConsultationChatGateway,
  ) {}

  private isUuid(val?: string | null): boolean {
    return Boolean(
      val &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim()),
    );
  }

  /** Accepts either a consultation.id or a booking.id and returns the canonical consultation.id */
  private async resolveConsultationId(idOrBookingId: string): Promise<string> {
    if (!this.prisma.isConnected || !this.isUuid(idOrBookingId)) return idOrBookingId;
    const found = await this.prisma.consultation
      .findFirst({
        where: { OR: [{ id: idOrBookingId }, { booking_id: idOrBookingId }] },
        select: { id: true },
      })
      .catch(() => null);
    return found?.id || idOrBookingId;
  }

  private assertScheduledTimeReached(booking: any, requesterRole?: string, existingNotes?: any) {
    if (!booking) return;
    if (booking.status === BookingStatus.CANCELLED) {
      if (existingNotes?.attendance_outcome === 'NO_ATTENDANCE') {
        throw new BadRequestException(
          'This scheduled consultation has moved to Past (No Attendance) after the 1-hour grace period.',
        );
      }
      throw new BadRequestException('This consultation booking has been cancelled.');
    }
    if (
      booking.booking_type !== BookingType.INSTANT_QUEUE &&
      booking.slot?.start_time &&
      requesterRole !== Role.ADMIN
    ) {
      const startMs = new Date(booking.slot.start_time).getTime();
      if (Number.isFinite(startMs) && Date.now() < startMs) {
        throw new ForbiddenException(
          `Scheduled consultation room is locked until ${new Date(startMs).toISOString()}.`,
        );
      }
      const durationMins = booking.booking_type === BookingType.THERAPY_MANDATORY_SLOT ? 45 : 30;
      const endMs = booking.slot.end_time
        ? new Date(booking.slot.end_time).getTime()
        : startMs + durationMins * 60_000;
      const graceDeadlineMs = endMs + 60 * 60_000;
      if (
        Number.isFinite(graceDeadlineMs) &&
        Date.now() > graceDeadlineMs &&
        booking.status !== BookingStatus.COMPLETED
      ) {
        const att = existingNotes?._attendance || {};
        if (!att.patient_joined_at || !att.doctor_joined_at) {
          throw new BadRequestException(
            'The 1-hour grace window after your allotted consultation time has elapsed. This consultation is now closed as Past (No Attendance).',
          );
        }
      }
    }
  }

  private mergeAttendanceState(
    existingNotes: any,
    role: string | undefined,
    isLeaving = false,
  ) {
    const notesObj =
      existingNotes && typeof existingNotes === 'object' && !Array.isArray(existingNotes)
        ? { ...existingNotes }
        : {};
    const prevAtt =
      notesObj._attendance && typeof notesObj._attendance === 'object'
        ? { ...notesObj._attendance }
        : {};
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    if (role === Role.PATIENT) {
      if (!prevAtt.patient_joined_at) prevAtt.patient_joined_at = nowIso;
      if (prevAtt.patient_last_seen_at) {
        const prevMs = new Date(prevAtt.patient_last_seen_at).getTime();
        const deltaSec = Number.isFinite(prevMs)
          ? Math.min(90, Math.max(0, Math.round((nowMs - prevMs) / 1000)))
          : 0;
        prevAtt.patient_active_seconds = Number(prevAtt.patient_active_seconds || 0) + deltaSec;
      }
      prevAtt.patient_last_seen_at = nowIso;
      if (isLeaving) prevAtt.patient_left_at = nowIso;
    } else if (role === Role.DOCTOR || role === Role.THERAPIST || role === Role.LOCUM) {
      if (!prevAtt.doctor_joined_at) prevAtt.doctor_joined_at = nowIso;
      if (prevAtt.doctor_last_seen_at) {
        const prevMs = new Date(prevAtt.doctor_last_seen_at).getTime();
        const deltaSec = Number.isFinite(prevMs)
          ? Math.min(90, Math.max(0, Math.round((nowMs - prevMs) / 1000)))
          : 0;
        prevAtt.doctor_active_seconds = Number(prevAtt.doctor_active_seconds || 0) + deltaSec;
      }
      prevAtt.doctor_last_seen_at = nowIso;
      if (isLeaving) prevAtt.doctor_left_at = nowIso;
    }

    notesObj._attendance = prevAtt;
    return notesObj;
  }

  private async assertConsultationAccess(
    consultationId: string,
    requester?: { id: string; role?: string },
    allowPartner = false,
  ) {
    if (!this.prisma.isConnected || !requester) return;
    if (requester.role === Role.ADMIN) return;
    if (allowPartner && requester.role === Role.PARTNER) return;

    const existing = await this.prisma.consultation
      .findUnique({
        where: { id: consultationId },
        include: { booking: { select: { patient_id: true, doctor_id: true } } },
      })
      .catch(() => null);

    if (existing?.booking) {
      const isParticipant =
        existing.booking.patient_id === requester.id ||
        existing.booking.doctor_id === requester.id;
      if (!isParticipant) {
        throw new ForbiddenException('You are not authorized to access or modify this consultation.');
      }
    }
  }

  /**
   * Start or resume consultation session (Video / Audio / Chat)
   */
  async startSession(dto: StartConsultationDto, currentUser: string | { id: string; role?: string }) {
    const currentUserId = typeof currentUser === 'string' ? currentUser : currentUser.id;
    const currentUserRole = typeof currentUser === 'string' ? undefined : currentUser.role;
    let bookingId = dto.booking_id;
    const mode = dto.mode || ConsultationMode.VIDEO;

    let consultation: any = null;

    if (this.prisma.isConnected) {
      try {
        let bookingRecord = this.isUuid(bookingId)
          ? await this.prisma.booking.findUnique({
              where: { id: bookingId },
              include: { slot: true },
            })
          : null;

        if (!bookingRecord && this.isUuid(bookingId)) {
          const existingConsultById = await this.prisma.consultation.findUnique({
            where: { id: bookingId },
            include: { booking: { include: { slot: true } } },
          });
          if (existingConsultById?.booking) {
            bookingRecord = existingConsultById.booking;
            bookingId = existingConsultById.booking_id;
          }
        }

        if (
          bookingRecord &&
          currentUserRole !== Role.ADMIN &&
          bookingRecord.patient_id !== currentUserId &&
          bookingRecord.doctor_id !== currentUserId
        ) {
          throw new ForbiddenException('You are not a participant of this booking.');
        }

        consultation = await this.prisma.consultation.findUnique({
          where: { booking_id: bookingId },
          include: {
            booking: {
              include: { patient: true, doctor: true, slot: true },
            },
          },
        });

        if (bookingRecord) {
          this.assertScheduledTimeReached(bookingRecord, currentUserRole, consultation?.notes);
        }

        const updatedNotesWithJoin = this.mergeAttendanceState(
          consultation?.notes,
          currentUserRole,
          false,
        );

        if (!consultation) {
          consultation = await this.prisma.consultation.create({
            data: {
              id: crypto.randomUUID(),
              booking_id: bookingId,
              start_time: new Date(),
              mode: mode,
              notes: updatedNotesWithJoin,
            },
            include: {
              booking: {
                include: { patient: true, doctor: true, slot: true },
              },
            },
          });
        } else {
          consultation = await this.prisma.consultation.update({
            where: { id: consultation.id },
            data: {
              ...(consultation.start_time ? {} : { start_time: new Date(), mode: mode }),
              notes: updatedNotesWithJoin,
            },
            include: {
              booking: {
                include: { patient: true, doctor: true, slot: true },
              },
            },
          });
        }
      } catch (err: any) {
        if (err instanceof ForbiddenException || err instanceof BadRequestException) throw err;
        this.logger.warn(`Prisma error starting consultation: ${err?.message}`);
      }
    }

    if (!consultation) {
      // Memory fallback
      consultation = this.memoryConsultations.get(bookingId);
      if (!consultation) {
        consultation = {
          id: crypto.randomUUID(),
          booking_id: bookingId,
          start_time: new Date(),
          end_time: null,
          mode: mode,
          notes: this.mergeAttendanceState(null, currentUserRole, false),
          uploaded_images: [],
          referral_note: null,
          lab_requests: null,
          created_at: new Date(),
        };
        this.memoryConsultations.set(bookingId, consultation);
        this.memoryConsultations.set(consultation.id, consultation);
      } else {
        if (consultation.booking) {
          this.assertScheduledTimeReached(
            consultation.booking,
            currentUserRole,
            consultation.notes,
          );
        }
        consultation.notes = this.mergeAttendanceState(
          consultation.notes,
          currentUserRole,
          false,
        );
      }
    }

    // Generate Agora / Daily.co secure call token & room URL
    const roomId = `manga-room-${bookingId.slice(0, 8)}`;
    let roomUrl = `https://manga-healthcare.daily.co/${roomId}`;
    let liveVideo = false;
    let callToken = `call_token_${crypto.randomBytes(16).toString('hex')}`;
    if (this.dailyAdapter) {
      const room = await this.dailyAdapter.createRoom(roomId);
      roomUrl = room.room_url;
      liveVideo = Boolean(room.live);
      callToken = await this.dailyAdapter.createMeetingToken(
        room.room_name,
        currentUserId,
        consultation?.booking?.doctor_id === currentUserId,
      );
    }
    const authenticatedRoomUrl = liveVideo ? `${roomUrl}?t=${encodeURIComponent(callToken)}` : roomUrl;
    const chatFallbackChannel = `chat_channel_${bookingId.slice(0, 8)}`;

    if (consultation?.booking?.doctor_id === currentUserId && consultation?.booking?.patient?.fcm_token) {
      void this.notifications?.notifyDoctorJoined(
        consultation.booking.patient.fcm_token,
        bookingId,
        consultation?.booking?.doctor?.name || 'Your clinician',
      );
    }

    this.logger.log(`[CONSULTATION STARTED] Room: ${roomId} | Mode: ${mode} | User: ${currentUserId} | LiveVideo: ${liveVideo}`);

    return {
      consultation_id: consultation.id,
      booking_id: bookingId,
      mode: consultation.mode,
      start_time: consultation.start_time,
      session_credentials: {
        provider: 'Daily.co / WebRTC',
        room_name: roomId,
        room_url: roomUrl,
        authenticated_room_url: authenticatedRoomUrl,
        live_video: liveVideo,
        call_token: callToken,
        chat_fallback_channel: chatFallbackChannel,
      },
      message: 'Consultation session initiated. Video/Audio and Chat channels are active.',
    };
  }

  /**
   * Upload clinical rash / wound photo during active consultation
   */
  async uploadImage(
    consultationId: string,
    file: Express.Multer.File,
    requester?: { id: string; role?: string },
  ) {
    if (!file) {
      throw new BadRequestException('No image file provided for upload');
    }
    consultationId = await this.resolveConsultationId(consultationId);
    await this.assertConsultationAccess(consultationId, requester);

    const ext = path.extname(file.originalname) || '.jpg';
    const fileName = `rash_${consultationId.slice(0, 8)}_${Date.now()}${ext}`;

    const savedUrl = this.s3Adapter
      ? await this.s3Adapter.uploadEncryptedFile(
          'consultations',
          fileName,
          file.buffer,
          file.mimetype || 'image/jpeg',
        )
      : await this.storageService.saveFile('consultations', fileName, file.buffer);

    let updatedConsultation: any = null;

    if (this.prisma.isConnected) {
      try {
        const existing = await this.prisma.consultation.findUnique({
          where: { id: consultationId },
        });

        if (existing) {
          const currentImages = existing.uploaded_images || [];
          updatedConsultation = await this.prisma.consultation.update({
            where: { id: consultationId },
            data: {
              uploaded_images: [...currentImages, savedUrl],
            },
          });
        }
      } catch (err: any) {
        this.logger.warn(`Failed to update consultation image in DB: ${err?.message}`);
      }
    }

    if (!updatedConsultation) {
      const mem = this.memoryConsultations.get(consultationId);
      if (mem) {
        mem.uploaded_images = mem.uploaded_images || [];
        mem.uploaded_images.push(savedUrl);
        updatedConsultation = mem;
      }
    }

    this.logger.log(`[IMAGE UPLOADED] Consultation ${consultationId} added image ${savedUrl}`);

    return {
      success: true,
      image_url: savedUrl,
      consultation_id: consultationId,
      uploaded_images: updatedConsultation?.uploaded_images || [savedUrl],
    };
  }

  /**
   * Save structured clinical notes: { chief_complaint, history_of_present_illness, assessment, plan }
   */
  async saveNotes(
    consultationId: string,
    dto: SaveNotesDto,
    requester?: { id: string; role?: string },
  ) {
    consultationId = await this.resolveConsultationId(consultationId);
    await this.assertConsultationAccess(consultationId, requester);
    let consultation: any = null;

    if (this.prisma.isConnected) {
      try {
        const existing = await this.prisma.consultation.findUnique({
          where: { id: consultationId },
          select: { notes: true },
        });
        const mergedNotes = {
          ...(existing?.notes && typeof existing.notes === 'object' ? (existing.notes as any) : {}),
          ...(dto.notes as any),
        };
        consultation = await this.prisma.consultation.update({
          where: { id: consultationId },
          data: {
            notes: mergedNotes,
            referral_note: dto.referral_note,
            lab_requests: (dto.lab_requests as any) || undefined,
          },
        });
      } catch (err: any) {
        this.logger.warn(`Failed to save notes in DB: ${err?.message}`);
      }
    }

    if (!consultation) {
      const mem = this.memoryConsultations.get(consultationId);
      if (mem) {
        mem.notes = { ...(mem.notes || {}), ...dto.notes };
        mem.referral_note = dto.referral_note;
        mem.lab_requests = dto.lab_requests;
        consultation = mem;
      }
    }

    if (!consultation) {
      throw new NotFoundException(`Consultation ${consultationId} not found`);
    }

    this.logger.log(`[NOTES SAVED] Consultation ${consultationId} saved structured clinical notes.`);

    return {
      success: true,
      consultation_id: consultationId,
      notes: consultation.notes,
      referral_note: consultation.referral_note,
      lab_requests: consultation.lab_requests,
      message: 'Structured clinical notes recorded successfully.',
    };
  }

  /**
   * Issue E-Prescription and generate official PDF
   */
  async issuePrescription(consultationId: string, dto: CreatePrescriptionDto, doctorUser: any) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('At least one medication item is required to issue a prescription');
    }
    consultationId = await this.resolveConsultationId(consultationId);
    await this.assertConsultationAccess(consultationId, doctorUser);

    if (this.prisma.isConnected && doctorUser?.id && doctorUser?.role !== Role.ADMIN) {
      const prescriber = await this.prisma.doctorProfile
        .findUnique({ where: { user_id: doctorUser.id }, select: { specialty: true, availability_schedule: true } })
        .catch(() => null);
      const spec = (prescriber?.specialty || '').toLowerCase();
      const regBody = String((prescriber?.availability_schedule as any)?.regulatory_body || '').toUpperCase();
      const nonPrescribing =
        doctorUser.role === Role.THERAPIST ||
        spec.includes('counsel') ||
        spec.includes('psycholog') ||
        spec.includes('diet') ||
        ['CPCN/CASSON', 'NACP/NPA', 'IDN'].includes(regBody);
      if (nonPrescribing) {
        throw new ForbiddenException(
          'Only MDCN-licensed physicians, psychiatrists, and dentists can issue medication e-prescriptions.',
        );
      }
    }

    // Retrieve consultation, doctor, and patient details
    let consultation: any = null;
    if (this.prisma.isConnected) {
      try {
        consultation = await this.prisma.consultation.findUnique({
          where: { id: consultationId },
          include: {
            booking: {
              include: {
                patient: true,
                doctor: { include: { doctor_profile: true } },
              },
            },
          },
        });
      } catch (err: any) {
        this.logger.warn(`Failed to fetch consultation for prescription: ${err?.message}`);
      }
    }

    const prescriptionId = crypto.randomUUID();

    const doctorName =
      consultation?.booking?.doctor?.name || doctorUser?.name || 'Practitioner';
    const doctorPublicId =
      consultation?.booking?.doctor?.public_id || doctorUser?.public_id || 'DOC-DEFAULT';
    const doctorSpecialty =
      consultation?.booking?.doctor?.doctor_profile?.specialty || 'General Practice';
    const doctorMdcn =
      consultation?.booking?.doctor?.doctor_profile?.mdcn_license_number ||
      doctorUser?.mdcn_license_number ||
      'MDCN-ACTIVE-2026';

    const patientName = consultation?.booking?.patient?.name || 'Patient';
    const patientPublicId = consultation?.booking?.patient?.public_id || 'PAT-000000';
    const patientPhone = consultation?.booking?.patient?.phone || '+2348000000000';

    // Generate PDF using PDFKit
    const pdfBuffer = await this.pdfService.generatePrescriptionPdf({
      prescriptionId,
      consultationId,
      date: new Date(),
      doctor: {
        name: doctorName,
        publicId: doctorPublicId,
        specialty: doctorSpecialty,
        mdcnLicense: doctorMdcn,
      },
      patient: {
        name: patientName,
        publicId: patientPublicId,
        phone: patientPhone,
      },
      items: dto.items,
    });

    // Save PDF (via S3Adapter when configured, otherwise local StorageService)
    const pdfFileName = `prescription_${prescriptionId}.pdf`;
    const pdfUrl = this.s3Adapter
      ? await this.s3Adapter.uploadEncryptedFile(
          'prescriptions',
          pdfFileName,
          pdfBuffer,
          'application/pdf',
        )
      : await this.storageService.saveFile('prescriptions', pdfFileName, pdfBuffer);

    const patientEmail = consultation?.booking?.patient?.email;
    if (patientEmail && this.resendAdapter) {
      void this.resendAdapter.sendEmail({
        to: patientEmail,
        subject: `Your Manga Healthcare E-Prescription (${prescriptionId.slice(0, 8)})`,
        html: `<p>Your E-Prescription from <strong>${doctorName}</strong> is attached.</p>`,
        idempotencyKey: `prescription/${prescriptionId}`,
        tags: [{ name: 'category', value: 'e_prescription' }],
        purpose: 'app',
        attachments: [{ filename: pdfFileName, content: pdfBuffer }],
      });
    }

    let prescription: any = null;

    if (this.prisma.isConnected) {
      try {
        prescription = await this.prisma.prescription.create({
          data: {
            id: prescriptionId,
            consultation_id: consultationId,
            items: dto.items as any,
            generated_pdf_url: pdfUrl,
          },
        });
      } catch (err: any) {
        this.logger.warn(`Failed to persist prescription to DB: ${err?.message}`);
      }
    }

    if (!prescription) {
      prescription = {
        id: prescriptionId,
        consultation_id: consultationId,
        items: dto.items,
        generated_pdf_url: pdfUrl,
        created_at: new Date(),
      };
      this.memoryPrescriptions.set(prescriptionId, prescription);
      this.memoryPrescriptions.set(consultationId, prescription);
    }

    this.logger.log(
      `[PRESCRIPTION ISSUED] Rx: ${prescriptionId} | PDF: ${pdfUrl} | Items: ${dto.items.length}`,
    );

    return {
      success: true,
      prescription_id: prescription.id,
      consultation_id: consultationId,
      items: prescription.items,
      generated_pdf_url: pdfUrl,
      download_url: `/api/v1/consultations/${consultationId}/prescription/pdf`,
      message: 'Official MDCN-stamped E-Prescription issued and signed.',
    };
  }

  /**
   * End Consultation Session
   */
  async endSession(consultationId: string, requester?: { id: string; role?: string }) {
    consultationId = await this.resolveConsultationId(consultationId);
    await this.assertConsultationAccess(consultationId, requester);
    const endTime = new Date();
    let consultation: any = null;

    if (this.prisma.isConnected) {
      try {
        consultation = await this.prisma.consultation.update({
          where: { id: consultationId },
          data: { end_time: endTime },
          include: { booking: true },
        });

        if (consultation?.booking_id) {
          await this.prisma.booking.update({
            where: { id: consultation.booking_id },
            data: { status: BookingStatus.COMPLETED },
          });
        }
      } catch (err: any) {
        this.logger.warn(`Failed to end consultation in DB: ${err?.message}`);
      }
    }

    if (!consultation) {
      const mem = this.memoryConsultations.get(consultationId);
      if (mem) {
        mem.end_time = endTime;
        consultation = mem;
      }
    }

    const durationMinutes = consultation?.start_time
      ? Math.max(1, Math.round((endTime.getTime() - new Date(consultation.start_time).getTime()) / 60000))
      : 15;

    this.logger.log(`[CONSULTATION ENDED] Consultation ${consultationId} closed. Duration: ${durationMinutes}m`);

    return {
      success: true,
      consultation_id: consultationId,
      end_time: endTime,
      duration_minutes: durationMinutes,
      status: 'COMPLETED',
      message: 'Consultation ended successfully. Notes & prescription are finalized.',
    };
  }

  /**
   * Get Consultation by consultation ID or booking ID with participant / admin authorization.
   * When a scheduled booking does not yet have a started Consultation row, returns booking + slot metadata
   * so the frontend can display lock countdown state cleanly without creating a consultation prematurely.
   */
  async getConsultation(consultationId: string, requester?: { id: string; role: string }) {
    if (this.prisma.isConnected) {
      try {
        const c = await this.prisma.consultation.findFirst({
          where: this.isUuid(consultationId)
            ? { OR: [{ id: consultationId }, { booking_id: consultationId }] }
            : { id: consultationId },
          include: {
            booking: {
              include: {
                slot: true,
                patient: {
                  include: { patient_profile: true },
                },
                doctor: {
                  include: { doctor_profile: true },
                },
              },
            },
            prescriptions: true,
          },
        });
        if (c) {
          if (
            requester &&
            requester.role !== Role.ADMIN &&
            c.booking &&
            c.booking.patient_id !== requester.id &&
            c.booking.doctor_id !== requester.id
          ) {
            throw new ForbiddenException('Not authorized to access this consultation');
          }
          if (this.s3Adapter && Array.isArray(c.uploaded_images) && c.uploaded_images.length > 0) {
            c.uploaded_images = await Promise.all(
              c.uploaded_images.map((imgUrl: string) =>
                imgUrl.startsWith('s3://')
                  ? this.s3Adapter!.createPresignedDownloadUrl(imgUrl, imgUrl)
                  : imgUrl,
              ),
            );
          }
          return c;
        }

        if (this.isUuid(consultationId)) {
          const bookingOnly = await this.prisma.booking.findUnique({
            where: { id: consultationId },
            include: {
              slot: true,
              patient: { include: { patient_profile: true } },
              doctor: { include: { doctor_profile: true } },
            },
          });
          if (bookingOnly) {
            if (
              requester &&
              requester.role !== Role.ADMIN &&
              bookingOnly.patient_id !== requester.id &&
              bookingOnly.doctor_id !== requester.id
            ) {
              throw new ForbiddenException('Not authorized to access this consultation');
            }
            return {
              id: null,
              booking_id: bookingOnly.id,
              status: 'NOT_STARTED',
              start_time: null,
              end_time: null,
              mode: 'VIDEO',
              notes: null,
              uploaded_images: [],
              referral_note: null,
              lab_requests: null,
              booking: bookingOnly,
              prescriptions: [],
            };
          }
        }
      } catch (err: any) {
        if (err instanceof ForbiddenException) throw err;
        this.logger.warn(`Failed to get consultation: ${err?.message}`);
      }
    }

    const mem = this.memoryConsultations.get(consultationId);
    if (mem) return mem;

    throw new NotFoundException(`Consultation ${consultationId} not found`);
  }

  /**
   * Get Prescription PDF Buffer for streaming
   */
  async getPrescriptionPdfBuffer(
    consultationId: string,
    requester?: { id: string; role?: string },
  ): Promise<Buffer> {
    await this.assertConsultationAccess(consultationId, requester, true);
    let prescription: any = null;

    if (this.prisma.isConnected) {
      try {
        prescription = await this.prisma.prescription.findFirst({
          where: { consultation_id: consultationId },
          orderBy: { created_at: 'desc' },
        });
      } catch (err: any) {
        this.logger.warn(`Prisma error fetching prescription: ${err?.message}`);
      }
    }

    if (!prescription) {
      prescription = this.memoryPrescriptions.get(consultationId);
    }

    if (!prescription || !prescription.generated_pdf_url) {
      throw new NotFoundException('No prescription PDF found for this consultation');
    }

    const storedUrl = String(prescription.generated_pdf_url);
    if (storedUrl.startsWith('s3://') && this.s3Adapter) {
      const r2Buf = await this.s3Adapter.getFileBuffer(storedUrl);
      if (r2Buf) return r2Buf;
    }

    const fileName = path.basename(storedUrl);
    const buf = await this.storageService.getFile('prescriptions', fileName);
    if (!buf) {
      throw new NotFoundException('Prescription PDF file not found in object or local storage');
    }

    return buf;
  }

  async getPatientContext(consultationId: string, doctorId: string) {
    consultationId = await this.resolveConsultationId(consultationId);
    if (this.prisma.isConnected) {
      const consultation = await this.prisma.consultation.findUnique({
        where: { id: consultationId },
        include: {
          booking: {
            include: {
              patient: {
                include: {
                  patient_profile: true,
                  patient_bookings: {
                    where: { status: BookingStatus.COMPLETED },
                    include: { consultation: { include: { prescriptions: true } } },
                    orderBy: { created_at: 'desc' },
                    take: 5,
                  },
                },
              },
            },
          },
        },
      });
      if (!consultation) {
        throw new NotFoundException(`Consultation ${consultationId} not found`);
      }
      if (
        consultation.booking &&
        consultation.booking.doctor_id &&
        consultation.booking.doctor_id !== doctorId
      ) {
        throw new ForbiddenException('You are not assigned to this consultation.');
      }

      const patient = consultation.booking.patient;
      await this.prisma.auditLog.create({
        data: {
          user_id: doctorId,
          action: 'READ_PATIENT_CONTEXT_IN_SESSION',
          target_record: `PATIENT:${patient.public_id}`,
          timestamp: new Date(),
        },
      });

      const latestTriage = await (this.prisma as any).triageLog
        ?.findFirst({ where: { patient_id: patient.id }, orderBy: { timestamp: 'desc' } })
        .catch(() => null);

      return {
        consultation_id: consultationId,
        latest_triage: latestTriage || null,
        patient: {
          id: patient.id,
          public_id: patient.public_id,
          name: patient.name,
          date_of_birth: patient.patient_profile?.date_of_birth || null,
          biological_sex: patient.patient_profile?.biological_sex || null,
          blood_group: patient.patient_profile?.blood_group || null,
          genotype: patient.patient_profile?.genotype || null,
          height_cm: patient.patient_profile?.height_cm || null,
          weight_kg: patient.patient_profile?.weight_kg || null,
          preferred_languages: patient.patient_profile?.preferred_languages || ['English'],
          no_known_allergies: patient.patient_profile?.no_known_allergies || false,
          drug_allergies: patient.patient_profile?.drug_allergies || [],
          food_allergies: patient.patient_profile?.food_allergies || [],
          environmental_allergies: patient.patient_profile?.environmental_allergies || [],
          allergies: patient.patient_profile?.allergies || [],
          existing_conditions: patient.patient_profile?.existing_conditions || [],
          current_medications: patient.patient_profile?.current_medications || [],
          past_surgeries: patient.patient_profile?.past_surgeries || [],
          emergency_contact: patient.patient_profile?.emergency_contact || null,
        },
        prior_visits: patient.patient_bookings.map((b) => ({
          booking_id: b.id,
          date: b.created_at,
          notes: b.consultation?.notes || null,
          prescriptions: b.consultation?.prescriptions || [],
        })),
      };
    }

    const mem = this.memoryConsultations.get(consultationId);
    if (!mem) {
      throw new NotFoundException(`Consultation ${consultationId} not found`);
    }
    return {
      consultation_id: consultationId,
      patient: {
        id: mem.booking_id,
        public_id: 'PAT-DEMO',
        name: 'Patient',
        preferred_languages: ['English'],
        allergies: [],
        existing_conditions: [],
        current_medications: [],
      },
      prior_visits: [],
    };
  }

  async requestAttachmentPresignedUrl(
    consultationId: string,
    filename: string,
    contentType = 'image/jpeg',
    requester?: { id: string; role?: string },
  ) {
    consultationId = await this.resolveConsultationId(consultationId);
    await this.assertConsultationAccess(consultationId, requester);
    const ext = path.extname(filename) || '.jpg';
    const cleanName = `attachment_${consultationId.slice(0, 8)}_${Date.now()}${ext}`;
    if (this.s3Adapter) {
      return {
        consultation_id: consultationId,
        ...(await this.s3Adapter.createPresignedUploadUrl('consultations', cleanName, contentType)),
      };
    }
    return {
      consultation_id: consultationId,
      upload_url: `/uploads/consultations/${cleanName}`,
      file_key: `consultations/${cleanName}`,
      expires_in_seconds: 300,
      s3_enabled: false,
    };
  }

  async saveReferralAndLabs(
    consultationId: string,
    body: { referral_note?: string; lab_requests?: unknown },
  ) {
    consultationId = await this.resolveConsultationId(consultationId);
    if (this.prisma.isConnected) {
      const updated = await this.prisma.consultation.update({
        where: { id: consultationId },
        data: {
          referral_note: body.referral_note ?? undefined,
          lab_requests: (body.lab_requests as any) ?? undefined,
        },
      });
      return {
        success: true,
        consultation_id: updated.id,
        referral_note: updated.referral_note,
        lab_requests: updated.lab_requests,
      };
    }

    const mem = this.memoryConsultations.get(consultationId);
    if (!mem) {
      throw new NotFoundException(`Consultation ${consultationId} not found`);
    }
    if (body.referral_note !== undefined) mem.referral_note = body.referral_note;
    if (body.lab_requests !== undefined) mem.lab_requests = body.lab_requests;
    return {
      success: true,
      consultation_id: consultationId,
      referral_note: mem.referral_note,
      lab_requests: mem.lab_requests,
    };
  }

  async getChatMessages(consultationId: string, requester?: { id: string; role?: string }) {
    await this.assertConsultationAccess(consultationId, requester);
    if (this.prisma.isConnected) {
      const logs = await this.prisma.auditLog
        .findMany({
          where: {
            action: 'CONSULTATION_CHAT_MESSAGE',
            target_record: { contains: `"consultation_id":"${consultationId}"` },
          },
          orderBy: { timestamp: 'asc' },
          take: 200,
        })
        .catch(() => []);

      return logs
        .map((l) => {
          try {
            const parsed = JSON.parse(l.target_record);
            return {
              id: l.id,
              sender_id: l.user_id,
              sender_role: parsed.sender_role || 'PATIENT',
              sender_name: parsed.sender_name || parsed.sender_role || 'User',
              text: String(parsed.text || ''),
              timestamp: l.timestamp.toISOString(),
            };
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    }

    return this.memoryChatMessages.get(consultationId) || [];
  }

  async postChatMessage(
    consultationId: string,
    text: string,
    requester: { id: string; role?: string; name?: string },
  ) {
    const cleanText = (text || '').trim();
    if (!cleanText) {
      throw new BadRequestException('Message text is required');
    }
    await this.assertConsultationAccess(consultationId, requester);

    const senderRole = requester.role || 'PATIENT';
    const senderName = requester.name || senderRole;
    const nowIso = new Date().toISOString();
    let msgId: string = crypto.randomUUID();

    if (this.prisma.isConnected) {
      const log = await this.prisma.auditLog
        .create({
          data: {
            user_id: requester.id,
            action: 'CONSULTATION_CHAT_MESSAGE',
            target_record: JSON.stringify({
              consultation_id: consultationId,
              sender_role: senderRole,
              sender_name: senderName,
              text: cleanText.slice(0, 2000),
            }),
          },
        })
        .catch(() => null);
      if (log?.id) msgId = log.id;
    } else {
      const arr = this.memoryChatMessages.get(consultationId) || [];
      arr.push({
        id: msgId,
        sender_id: requester.id,
        sender_role: senderRole,
        sender_name: senderName,
        text: cleanText.slice(0, 2000),
        timestamp: nowIso,
      });
      this.memoryChatMessages.set(consultationId, arr);
    }

    const messagePayload = {
      id: msgId,
      sender_id: requester.id,
      sender_role: senderRole,
      sender_name: senderName,
      text: cleanText.slice(0, 2000),
      timestamp: nowIso,
    };

    this.chatGateway?.broadcast(consultationId, {
      event: 'chat_message',
      room: consultationId,
      sender_id: requester.id,
      sender_role: senderRole,
      payload: messagePayload,
      timestamp: nowIso,
    });

    return messagePayload;
  }

  async getLocalDocumentBuffer(
    folder: 'prescriptions' | 'consultations' | 'credentials',
    fileName: string,
    requester?: { id: string; role?: string },
  ): Promise<Buffer> {
    const safeName = path.basename(fileName);
    if (requester && requester.role !== Role.ADMIN) {
      if (folder === 'credentials') {
        const userPrefix = requester.id.slice(0, 8);
        const isOwnCredential =
          safeName.startsWith(`doc-${userPrefix}-`) ||
          safeName.startsWith(`partner-${userPrefix}-`);
        if (!isOwnCredential) {
          throw new ForbiddenException('Not authorized to access this credential document');
        }
      } else if (this.prisma.isConnected) {
        if (folder === 'consultations') {
          const consult = await this.prisma.consultation
            .findFirst({
              where: {
                OR: [
                  { uploaded_images: { has: `/api/v1/consultations/documents/local/consultations/${safeName}` } },
                  { uploaded_images: { has: safeName } },
                ],
              },
              include: { booking: { select: { patient_id: true, doctor_id: true } } },
            })
            .catch(() => null);
          if (
            consult?.booking &&
            requester.role !== Role.PARTNER &&
            consult.booking.patient_id !== requester.id &&
            consult.booking.doctor_id !== requester.id
          ) {
            throw new ForbiddenException('Not authorized to access this consultation document');
          }
          if (!consult && requester.role === Role.PATIENT) {
            throw new ForbiddenException('Not authorized to access this consultation document');
          }
        } else if (folder === 'prescriptions' && requester.role !== Role.PARTNER) {
          const rx = await this.prisma.prescription
            .findFirst({
              where: {
                generated_pdf_url: { contains: safeName },
              },
              include: {
                consultation: {
                  include: { booking: { select: { patient_id: true, doctor_id: true } } },
                },
              },
            })
            .catch(() => null);
          const booking = rx?.consultation?.booking;
          if (
            !booking ||
            (booking.patient_id !== requester.id && booking.doctor_id !== requester.id)
          ) {
            throw new ForbiddenException('Not authorized to access this prescription PDF');
          }
        }
      }
    }

    const buf = await this.storageService.getFile(folder, safeName);
    if (!buf) {
      throw new NotFoundException('Requested document was not found');
    }
    return buf;
  }

  async recordAttendanceHeartbeat(
    idOrBookingId: string,
    requester: { id: string; role?: string },
    isLeaving = false,
  ) {
    if (!idOrBookingId) return { ok: false };

    if (this.prisma.isConnected) {
      const c = await this.prisma.consultation
        .findFirst({
          where: this.isUuid(idOrBookingId)
            ? { OR: [{ id: idOrBookingId }, { booking_id: idOrBookingId }] }
            : { id: idOrBookingId },
          include: { booking: { select: { patient_id: true, doctor_id: true } } },
        })
        .catch(() => null);

      if (!c) return { ok: false };
      if (
        requester.role !== Role.ADMIN &&
        c.booking &&
        c.booking.patient_id !== requester.id &&
        c.booking.doctor_id !== requester.id
      ) {
        throw new ForbiddenException('Not authorized to update consultation presence.');
      }

      const nextNotes = this.mergeAttendanceState(c.notes, requester.role, isLeaving);
      await this.prisma.consultation
        .update({
          where: { id: c.id },
          data: { notes: nextNotes },
        })
        .catch(() => undefined);

      return { ok: true, attendance: nextNotes._attendance };
    }

    const mem = this.memoryConsultations.get(idOrBookingId);
    if (!mem) return { ok: false };
    mem.notes = this.mergeAttendanceState(mem.notes, requester.role, isLeaving);
    return { ok: true, attendance: mem.notes._attendance };
  }

  async getPrescriptionRecord(prescriptionId: string) {
    return (
      this.memoryPrescriptions.get(prescriptionId) ||
      Array.from(this.memoryPrescriptions.values()).find((p) => p.id === prescriptionId) ||
      null
    );
  }
}
