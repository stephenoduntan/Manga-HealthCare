import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { VerificationStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { S3Adapter } from '../integrations/s3.adapter';

@Injectable()
export class PartnersService {
  private readonly logger = new Logger(PartnersService.name);
  private memoryFulfilled = new Map<string, { fulfilled_at: Date; partner_id: string }>();
  private memoryPartnerProfiles = new Map<string, any>();

  constructor(
    private prisma: PrismaService,
    @Optional() private readonly s3Adapter?: S3Adapter,
  ) {}

  async getMyProfile(userId: string) {
    if (this.prisma.isConnected) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { partner_profile: true },
      });
      if (user) {
        const cleanPhone =
          !user.phone ||
          user.phone.startsWith('UNSET:') ||
          /^\+234[0-6]\d{9}$/.test(user.phone.trim())
            ? ''
            : user.phone;
        return {
          id: user.id,
          public_id: user.public_id,
          role: user.role,
          name: user.name,
          email: user.email,
          phone: cleanPhone,
          ndpr_consent: Boolean(user.ndpr_consent),
          telemedicine_consent: Boolean(user.telemedicine_consent),
          consent_accepted_at: user.consent_accepted_at,
          onboarding_tour_completed: user.onboarding_tour_completed,
          profile_completed: Boolean(user.partner_profile?.profile_completed),
          verification_status:
            user.partner_profile?.verification_status || VerificationStatus.PENDING,
          partner_profile: user.partner_profile,
        };
      }
    }

    const mem = this.memoryPartnerProfiles.get(userId);
    return {
      id: userId,
      ndpr_consent: Boolean(mem?.ndpr_consent),
      telemedicine_consent: Boolean(mem?.telemedicine_consent),
      profile_completed: Boolean(mem?.profile_completed),
      verification_status: mem?.verification_status || VerificationStatus.PENDING,
      partner_profile: mem || null,
    };
  }

  async uploadOnboardingDocument(
    userId: string,
    file?: Express.Multer.File,
    fallbackName?: string,
  ) {
    const safeName = (
      file?.originalname ||
      fallbackName ||
      `partner-license-${Date.now()}.pdf`
    ).replace(/[^a-zA-Z0-9._-]/g, '_');
    const keyName = `partner-${userId.slice(0, 8)}-${Date.now()}-${safeName}`;
    if (file && this.s3Adapter) {
      const storedUrl = await this.s3Adapter.uploadEncryptedFile(
        'consultations',
        keyName,
        file.buffer,
        file.mimetype || 'application/pdf',
      );
      return { success: true, file_name: safeName, document_url: storedUrl };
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
    if (
      !body.facility_name?.trim() ||
      !body.facility_type?.trim() ||
      !body.license_number?.trim() ||
      !body.address?.trim()
    ) {
      throw new BadRequestException(
        'facility_name, facility_type, license_number, and address are required.',
      );
    }

    const schedulePayload = {
      days: body.availability_days?.length
        ? body.availability_days
        : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      shift_hours: body.shift_hours?.trim() || '08:00 - 20:00',
      ...(body.availability_schedule_config
        ? { schedule_config: body.availability_schedule_config }
        : {}),
    };

    const cleanPhone = body.phone?.trim();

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

      const acceptConsent = Boolean(body.ndpr_consent || body.telemedicine_consent);
      await this.prisma.user
        .update({
          where: { id: userId },
          data: {
            name: body.facility_name.trim(),
            ...(cleanPhone ? { phone: cleanPhone } : {}),
            ...(body.state?.trim() ? { location_state: body.state.trim() } : {}),
            ...(body.city?.trim() ? { location_city: body.city.trim() } : {}),
            ...(body.ndpr_consent !== undefined ? { ndpr_consent: Boolean(body.ndpr_consent) } : {}),
            ...(body.telemedicine_consent !== undefined
              ? { telemedicine_consent: Boolean(body.telemedicine_consent) }
              : {}),
            ...(acceptConsent ? { consent_accepted_at: new Date() } : {}),
          },
        })
        .catch(() => undefined);

      const profile = await this.prisma.partnerProfile.upsert({
        where: { user_id: userId },
        create: {
          user_id: userId,
          facility_name: body.facility_name.trim(),
          facility_type: body.facility_type.trim(),
          license_number: body.license_number.trim(),
          address: body.address.trim(),
          city: body.city?.trim() || null,
          state: body.state?.trim() || null,
          contact_person: body.contact_person?.trim() || null,
          license_document_url: body.license_document_url?.trim() || null,
          availability_schedule: schedulePayload,
          profile_completed: true,
          verification_status: VerificationStatus.PENDING,
        },
        update: {
          facility_name: body.facility_name.trim(),
          facility_type: body.facility_type.trim(),
          license_number: body.license_number.trim(),
          address: body.address.trim(),
          city: body.city?.trim() || null,
          state: body.state?.trim() || null,
          contact_person: body.contact_person?.trim() || null,
          license_document_url: body.license_document_url?.trim() || undefined,
          availability_schedule: schedulePayload,
          profile_completed: true,
          verification_status: VerificationStatus.PENDING,
          rejection_reason: null,
        },
      });

      await this.prisma.auditLog
        .create({
          data: {
            user_id: userId,
            action: 'PARTNER_REGISTRATION_SUBMITTED',
            target_record: `PARTNER_PROFILE:${profile.id}`,
          },
        })
        .catch(() => undefined);

      return {
        success: true,
        profile,
        verification_status: profile.verification_status,
        next_route: '/partner/lookup?tour=1',
        message: 'Facility registration submitted to Admin Ops for accreditation vetting.',
      };
    }

    const memRecord = {
      user_id: userId,
      ...body,
      availability_schedule: schedulePayload,
      profile_completed: true,
      verification_status: VerificationStatus.PENDING,
      updated_at: new Date().toISOString(),
    };
    this.memoryPartnerProfiles.set(userId, memRecord);
    return {
      success: true,
      profile: memRecord,
      verification_status: VerificationStatus.PENDING,
      next_route: '/partner/lookup?tour=1',
      message: 'Facility registration submitted to Admin Ops for accreditation vetting.',
    };
  }

  async updateMyProfile(
    userId: string,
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
    const cleanPhone = body.phone?.trim();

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

      const acceptConsent = Boolean(body.ndpr_consent || body.telemedicine_consent);
      if (
        cleanPhone ||
        body.facility_name?.trim() ||
        body.state?.trim() ||
        body.city?.trim() ||
        body.ndpr_consent !== undefined ||
        body.telemedicine_consent !== undefined
      ) {
        await this.prisma.user.update({
          where: { id: userId },
          data: {
            ...(cleanPhone ? { phone: cleanPhone } : {}),
            ...(body.facility_name?.trim() ? { name: body.facility_name.trim() } : {}),
            ...(body.state?.trim() ? { location_state: body.state.trim() } : {}),
            ...(body.city?.trim() ? { location_city: body.city.trim() } : {}),
            ...(body.ndpr_consent !== undefined
              ? { ndpr_consent: Boolean(body.ndpr_consent) }
              : {}),
            ...(body.telemedicine_consent !== undefined
              ? { telemedicine_consent: Boolean(body.telemedicine_consent) }
              : {}),
            ...(acceptConsent ? { consent_accepted_at: new Date() } : {}),
          },
        });
      }

      const existing = await this.prisma.partnerProfile.findUnique({
        where: { user_id: userId },
      });

      const prevSched = (existing?.availability_schedule as any) || {};
      const nextSchedule = {
        days:
          body.availability_days ||
          prevSched.days ||
          ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        shift_hours: body.shift_hours || prevSched.shift_hours || '08:00 - 20:00',
        ...(body.availability_schedule_config || prevSched.schedule_config
          ? {
              schedule_config:
                body.availability_schedule_config || prevSched.schedule_config,
            }
          : {}),
      };

      if (existing) {
        await this.prisma.partnerProfile.update({
          where: { user_id: userId },
          data: {
            ...(body.facility_name?.trim() ? { facility_name: body.facility_name.trim() } : {}),
            ...(body.facility_type?.trim() ? { facility_type: body.facility_type.trim() } : {}),
            ...(body.license_number?.trim() ? { license_number: body.license_number.trim() } : {}),
            ...(body.license_document_url?.trim()
              ? { license_document_url: body.license_document_url.trim() }
              : {}),
            ...(body.contact_person !== undefined
              ? { contact_person: body.contact_person?.trim() || null }
              : {}),
            ...(body.address !== undefined ? { address: body.address?.trim() || null } : {}),
            ...(body.city !== undefined ? { city: body.city?.trim() || null } : {}),
            ...(body.state !== undefined ? { state: body.state?.trim() || null } : {}),
            availability_schedule: nextSchedule,
          },
        });
      } else {
        await this.prisma.partnerProfile.create({
          data: {
            user_id: userId,
            facility_name: body.facility_name?.trim() || 'Partner Facility',
            facility_type: body.facility_type?.trim() || 'PHARMACY',
            license_number: body.license_number?.trim() || null,
            license_document_url: body.license_document_url?.trim() || null,
            contact_person: body.contact_person?.trim() || null,
            address: body.address?.trim() || null,
            city: body.city?.trim() || null,
            state: body.state?.trim() || null,
            availability_schedule: nextSchedule,
            profile_completed: false,
            verification_status: VerificationStatus.PENDING,
          },
        });
      }

      await this.prisma.auditLog
        .create({
          data: {
            user_id: userId,
            action: 'PARTNER_PROFILE_UPDATED',
            target_record: `PARTNER:${userId}`,
          },
        })
        .catch(() => undefined);

      return {
        success: true,
        profile: await this.getMyProfile(userId),
        message: 'Partner facility profile details saved.',
      };
    }

    const mem = this.memoryPartnerProfiles.get(userId) || {};
    const next = { ...mem, ...body, updated_at: new Date().toISOString() };
    this.memoryPartnerProfiles.set(userId, next);
    return {
      success: true,
      profile: await this.getMyProfile(userId),
      message: 'Partner facility profile details saved.',
    };
  }

  async getFulfillmentHistory(partnerUserId: string) {
    if (this.prisma.isConnected) {
      try {
        const fulfilled = await this.prisma.prescription.findMany({
          where: {
            is_fulfilled: true,
            fulfilled_by_partner_id: partnerUserId,
          },
          include: {
            consultation: {
              include: {
                booking: {
                  include: {
                    patient: { select: { public_id: true, name: true } },
                    doctor: { select: { public_id: true, name: true } },
                  },
                },
              },
            },
          },
          orderBy: { fulfilled_at: 'desc' },
          take: 50,
        });

        return fulfilled.map((rx) => ({
          prescription_id: rx.id,
          consultation_id: rx.consultation_id,
          patient_public_id: rx.consultation?.booking?.patient?.public_id || 'PAT-XXXX',
          patient_name: rx.consultation?.booking?.patient?.name || 'Patient',
          prescribing_doctor_name: rx.consultation?.booking?.doctor?.name || 'Clinician',
          prescribing_doctor_id: rx.consultation?.booking?.doctor?.public_id || 'DOC-XXXX',
          items: Array.isArray(rx.items) ? rx.items : [],
          fulfilled_at: rx.fulfilled_at?.toISOString() || rx.created_at.toISOString(),
          download_pdf_url: rx.generated_pdf_url,
        }));
      } catch (err: any) {
        this.logger.warn(`Failed loading partner fulfillment history: ${err?.message}`);
      }
    }

    const memRows: any[] = [];
    for (const [rxId, entry] of this.memoryFulfilled.entries()) {
      if (entry.partner_id === partnerUserId) {
        memRows.push({
          prescription_id: rxId,
          patient_public_id: 'PAT-MEM',
          patient_name: 'Patient',
          prescribing_doctor_name: 'Clinician',
          prescribing_doctor_id: 'DOC-XXXX',
          items: [],
          fulfilled_at: entry.fulfilled_at.toISOString(),
        });
      }
    }
    return memRows;
  }

  /**
   * Verified Pharmacy/Lab/Referral Partner lookup by Patient Public ID (PAT-XXXX)
   */
  async lookupPatientRecords(patientPublicId: string, partnerUserId: string) {
    const normalizedPublicId = patientPublicId.trim().toUpperCase();

    let patient: any = null;

    if (this.prisma.isConnected) {
      try {
        patient = await this.prisma.user.findUnique({
          where: { public_id: normalizedPublicId },
          include: {
            patient_profile: true,
            patient_bookings: {
              include: {
                consultation: {
                  include: {
                    prescriptions: true,
                  },
                },
                doctor: {
                  include: { doctor_profile: true },
                },
              },
              orderBy: { created_at: 'desc' },
            },
          },
        });
      } catch (err: any) {
        this.logger.warn(`Prisma partner lookup error: ${err?.message}`);
      }
    }

    if (!patient) {
      throw new NotFoundException(
        `Patient with ID ${normalizedPublicId} not found or no records available.`,
      );
    }

    if (!patient.ndpr_consent) {
      throw new ForbiddenException(
        `Patient ${normalizedPublicId} has not granted active NDPR record-sharing consent.`,
      );
    }

    // Explicit NDPR Audit Log entry for partner lookup
    if (this.prisma.isConnected) {
      try {
        await this.prisma.auditLog.create({
          data: {
            user_id: partnerUserId || patient.id,
            action: 'PRESCRIPTION_LOOKUP_PARTNER',
            target_record: `PATIENT_PUBLIC_ID:${normalizedPublicId}`,
            timestamp: new Date(),
          },
        });
      } catch (err: any) {
        this.logger.warn(`Failed to create partner lookup audit log: ${err?.message}`);
      }
    }

    this.logger.log(
      `[PARTNER LOOKUP] Partner ${partnerUserId} queried medical records for patient ${normalizedPublicId}`,
    );

    // Extract prescriptions, lab requests, and referrals
    const prescriptions: any[] = [];
    const labRequests: any[] = [];
    const referrals: any[] = [];

    const bookings = patient.patient_bookings || [];
    for (const b of bookings) {
      const consultation = b.consultation;
      if (!consultation) continue;

      if (consultation.prescriptions && consultation.prescriptions.length > 0) {
        for (const rx of consultation.prescriptions) {
          prescriptions.push({
            prescription_id: rx.id,
            consultation_id: consultation.id,
            date_prescribed: rx.created_at,
            prescribing_doctor: {
              name: b.doctor?.name || 'Dr. Practitioner',
              public_id: b.doctor?.public_id || 'DOC-XXXX',
              mdcn_license: b.doctor?.doctor_profile?.mdcn_license_number || 'MDCN-VERIFIED',
            },
            items: rx.items,
            download_pdf_url: rx.generated_pdf_url,
            is_fulfilled: rx.is_fulfilled ?? this.memoryFulfilled.has(rx.id),
            fulfilled_at: rx.fulfilled_at ?? null,
          });
        }
      }

      if (consultation.lab_requests) {
        labRequests.push({
          consultation_id: consultation.id,
          date: consultation.created_at,
          requests: consultation.lab_requests,
        });
      }

      if (consultation.referral_note) {
        referrals.push({
          consultation_id: consultation.id,
          date: consultation.created_at,
          referral_note: consultation.referral_note,
        });
      }
    }

    return {
      success: true,
      patient_summary: {
        public_id: patient.public_id,
        name: patient.name,
        phone:
          !patient.phone ||
          patient.phone.startsWith('UNSET:') ||
          /^\+234[0-6]\d{9}$/.test(String(patient.phone).trim())
            ? ''
            : patient.phone,
        preferred_languages: patient.patient_profile?.preferred_languages || ['English'],
        allergies: patient.patient_profile?.allergies || [],
      },
      active_prescriptions: prescriptions,
      lab_requests: labRequests,
      referrals: referrals,
      ndpr_audit: {
        logged_at: new Date().toISOString(),
        compliance_notice:
          'Access to this record is logged and monitored in compliance with the Nigeria Data Protection Regulation (NDPR). Unauthorized dissemination is strictly prohibited.',
      },
    };
  }

  /**
   * Marks an e-prescription as dispensed/fulfilled by a Partner Pharmacy to prevent duplicate dispensing
   */
  async fulfillPrescription(prescriptionId: string, partnerUserId: string) {
    const fulfilledAt = new Date();

    if (this.prisma.isConnected) {
      const existing = await this.prisma.prescription.findUnique({
        where: { id: prescriptionId },
      });
      if (!existing) {
        throw new NotFoundException(`Prescription ${prescriptionId} not found`);
      }
      if (existing.is_fulfilled) {
        throw new BadRequestException(
          `Prescription ${prescriptionId} was already fulfilled and cannot be dispensed again.`,
        );
      }

      const updated = await this.prisma.prescription.update({
        where: { id: prescriptionId },
        data: {
          is_fulfilled: true,
          fulfilled_at: fulfilledAt,
          fulfilled_by_partner_id: partnerUserId,
        },
      });

      await this.prisma.auditLog.create({
        data: {
          user_id: partnerUserId,
          action: 'PRESCRIPTION_FULFILLED_PARTNER',
          target_record: `PRESCRIPTION:${prescriptionId}`,
          timestamp: fulfilledAt,
        },
      });

      return { success: true, prescription: updated };
    }

    if (this.memoryFulfilled.has(prescriptionId)) {
      throw new BadRequestException(
        `Prescription ${prescriptionId} was already fulfilled and cannot be dispensed again.`,
      );
    }

    this.memoryFulfilled.set(prescriptionId, {
      fulfilled_at: fulfilledAt,
      partner_id: partnerUserId,
    });

    return {
      success: true,
      prescription: {
        id: prescriptionId,
        is_fulfilled: true,
        fulfilled_at: fulfilledAt,
        fulfilled_by_partner_id: partnerUserId,
      },
    };
  }
}
