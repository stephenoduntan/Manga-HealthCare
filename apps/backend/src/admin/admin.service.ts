import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Logger,
  Optional,
} from '@nestjs/common';
import { BookingStatus, PaymentStatus, Role, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { TriageService } from '../triage/triage.service';
import { QueueService } from '../bookings/queue.service';
import { NotificationsService } from '../notifications/notifications.module';
import { S3Adapter } from '../integrations/s3.adapter';
import { generatePublicId } from '../common/utils/public-id.util';
import {
  ADMIN_ROLE_PERMISSIONS,
  AdminRoleEnum,
  normalizeAdminRole,
} from '@manga/api-contract';
import * as crypto from 'crypto';

export const ADMIN_ROLE_DEFAULT_PERMISSIONS: Record<string, string[]> = {
  ...ADMIN_ROLE_PERMISSIONS,
};

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  // In-memory fallback
  private memoryPendingDoctors = new Map<string, any>();
  private memoryPendingPartners = new Map<string, any>();
  private memoryAdminStaff = new Map<string, any>();
  private memoryOnboardedUsers = new Map<string, any>();

  constructor(
    private prisma: PrismaService,
    private triageService: TriageService,
    private queueService: QueueService,
    @Optional() private notifications?: NotificationsService,
    @Optional() private s3Adapter?: S3Adapter,
  ) {}

  private async resolveDocumentUrl(url?: string | null): Promise<string | null> {
    if (!url) return null;
    if (url.startsWith('s3://') && this.s3Adapter) {
      return this.s3Adapter.createPresignedDownloadUrl(url, url).catch(() => url);
    }
    return url;
  }

  /**
   * List doctors awaiting (or across all statuses of) MDCN credential verification
   */
  async getPendingDoctors(includeAll = false) {
    if (this.prisma.isConnected) {
      try {
        const rows = await this.prisma.doctorProfile.findMany({
          ...(includeAll ? {} : { where: { verification_status: VerificationStatus.PENDING } }),
          include: {
            user: {
              select: {
                id: true,
                public_id: true,
                name: true,
                email: true,
                phone: true,
                role: true,
                created_at: true,
              },
            },
          },
          orderBy: { user: { created_at: 'desc' } },
        });

        const resolvedRows = await Promise.all(
          rows.map(async (r) => ({
            ...r,
            license_document_url: await this.resolveDocumentUrl(r.license_document_url),
          })),
        );

        if (includeAll) {
          const priority: Record<string, number> = {
            PENDING: 0,
            VERIFIED: 1,
            REJECTED: 2,
          };
          return resolvedRows.sort((a, b) => {
            const pDiff =
              (priority[a.verification_status] ?? 9) - (priority[b.verification_status] ?? 9);
            if (pDiff !== 0) return pDiff;
            return (
              new Date(b.user?.created_at || 0).getTime() -
              new Date(a.user?.created_at || 0).getTime()
            );
          });
        }
        return resolvedRows;
      } catch (err: any) {
        this.logger.warn(`Failed to list doctors from DB: ${err?.message}`);
      }
    }

    const memAll = Array.from(this.memoryPendingDoctors.values());
    return includeAll
      ? memAll
      : memAll.filter((d) => d.verification_status === VerificationStatus.PENDING);
  }

  /**
   * Approves a doctor/locum's MDCN credentials.
   * If locum doctor, automatically generates and issues an official LOC-XXXX Public ID.
   */
  async approveDoctor(doctorProfileId: string, adminUserId: string) {
    let doctorProfile: any = null;

    if (this.prisma.isConnected) {
      try {
        doctorProfile = await this.prisma.doctorProfile.findUnique({
          where: { id: doctorProfileId },
          include: { user: true },
        });
      } catch (err: any) {
        this.logger.warn(`Prisma error fetching doctor profile: ${err?.message}`);
      }
    }

    if (!doctorProfile) {
      doctorProfile = this.memoryPendingDoctors.get(doctorProfileId);
    }

    if (!doctorProfile) {
      // Also try searching by user_id
      if (this.prisma.isConnected) {
        try {
          doctorProfile = await this.prisma.doctorProfile.findFirst({
            where: { user_id: doctorProfileId },
            include: { user: true },
          });
        } catch {
          // ignore
        }
      }
    }

    if (!doctorProfile) {
      throw new NotFoundException(`Doctor profile ${doctorProfileId} not found`);
    }

    const isLocum = doctorProfile.is_locum || doctorProfile.user?.role === Role.LOCUM;
    let newPublicId = doctorProfile.user?.public_id;

    // Issue LOC-XXXX if locum
    if (isLocum && (!newPublicId || !newPublicId.startsWith('LOC-'))) {
      const locumSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
      newPublicId = `LOC-${locumSuffix}`;
    }

    // Update in database
    if (this.prisma.isConnected) {
      try {
        await this.prisma.doctorProfile.update({
          where: { id: doctorProfile.id },
          data: { verification_status: VerificationStatus.VERIFIED },
        });

        await this.prisma.user.update({
          where: { id: doctorProfile.user_id },
          data: {
            public_id: newPublicId,
            role: isLocum ? Role.LOCUM : Role.DOCTOR,
          },
        });

        // Audit Logs
        await this.prisma.auditLog.create({
          data: {
            user_id: adminUserId || '00000000-0000-0000-0000-000000000000',
            action: 'MDCN_VERIFICATION_STATUS_UPDATED',
            target_record: `DOCTOR_PROFILE:${doctorProfile.id}:VERIFIED`,
            timestamp: new Date(),
          },
        });

        if (isLocum) {
          await this.prisma.auditLog.create({
            data: {
              user_id: adminUserId || '00000000-0000-0000-0000-000000000000',
              action: 'LOCUM_CREDENTIAL_ISSUED',
              target_record: `LOCUM_ID:${newPublicId}:USER:${doctorProfile.user_id}`,
              timestamp: new Date(),
            },
          });
        }
      } catch (err: any) {
        this.logger.warn(`Failed to approve doctor in DB: ${err?.message}`);
      }
    }

    doctorProfile.verification_status = VerificationStatus.VERIFIED;
    if (doctorProfile.user) {
      doctorProfile.user.public_id = newPublicId;
      doctorProfile.user.role = isLocum ? Role.LOCUM : Role.DOCTOR;
    }

    this.logger.log(
      `[DOCTOR APPROVED] Doctor ${doctorProfile.user?.name} verified. Role: ${isLocum ? 'LOCUM' : 'DOCTOR'} | ID: ${newPublicId}`,
    );

    void this.notifications?.sendVerificationStatusEmail({
      email: doctorProfile.user?.email,
      name: doctorProfile.user?.name || 'Clinician',
      entityType: 'DOCTOR',
      status: 'VERIFIED',
      publicId: newPublicId,
    });

    return {
      success: true,
      message: isLocum
        ? `Locum doctor credentials approved. Locum ID ${newPublicId} issued.`
        : 'Doctor MDCN credentials verified successfully.',
      doctor_profile_id: doctorProfile.id,
      user_id: doctorProfile.user_id,
      public_id: newPublicId,
      verification_status: VerificationStatus.VERIFIED,
      is_locum: isLocum,
    };
  }

  /**
   * Get all emergency redirect logs
   */
  async getTriageLogs() {
    return this.triageService.getEmergencyLogs();
  }

  /**
   * Get queue surge alerts
   */
  getQueueAlerts() {
    return this.queueService.getSurgeAlerts();
  }

  /**
   * Live Ops Monitor: queue depth, wait times, active consultations, online clinicians,
   * cross-portal user counts & recent portal registrations.
   */
  async getLiveOps() {
    let queue = {
      queue_length: 0,
      estimated_wait_minutes: 0,
      is_surge: false,
      items: [] as any[],
    };
    let activeConsultations: any[] = [];
    let onlineClinicians: any[] = [];
    let recentRegistrations: any[] = [];
    let portalSummary = {
      total_patients: 0,
      total_doctors: 0,
      verified_doctors: 0,
      pending_doctors: 0,
      total_partners: 0,
      verified_partners: 0,
      pending_partners: 0,
      emergency_redirects_today: 0,
    };

    if (this.prisma.isConnected) {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const [
        consults,
        onlineDocs,
        inQueueBookings,
        totalPatients,
        totalDoctors,
        verifiedDoctors,
        pendingDoctors,
        totalPartners,
        verifiedPartners,
        pendingPartners,
        emergencyToday,
        recentUsers,
      ] = await Promise.all([
        this.prisma.consultation.findMany({
          where: { end_time: null, start_time: { not: null } },
          include: {
            booking: {
              include: {
                patient: { select: { id: true, public_id: true, name: true, email: true } },
                doctor: { select: { id: true, public_id: true, name: true, role: true } },
              },
            },
          },
          orderBy: { start_time: 'desc' },
          take: 25,
        }),
        this.prisma.doctorProfile.findMany({
          where: { verification_status: VerificationStatus.VERIFIED, is_online: true },
          include: { user: { select: { id: true, public_id: true, name: true, role: true } } },
        }),
        this.prisma.booking.findMany({
          where: {
            status: BookingStatus.IN_QUEUE,
            patient: { role: Role.PATIENT },
          },
          include: {
            patient: { select: { id: true, public_id: true, name: true, phone: true } },
          },
          orderBy: { created_at: 'asc' },
          take: 50,
        }),
        this.prisma.user.count({ where: { role: Role.PATIENT } }),
        this.prisma.doctorProfile.count(),
        this.prisma.doctorProfile.count({
          where: { verification_status: VerificationStatus.VERIFIED },
        }),
        this.prisma.doctorProfile.count({
          where: { verification_status: VerificationStatus.PENDING },
        }),
        this.prisma.partnerProfile.count(),
        this.prisma.partnerProfile.count({
          where: { verification_status: VerificationStatus.VERIFIED },
        }),
        this.prisma.partnerProfile.count({
          where: { verification_status: VerificationStatus.PENDING },
        }),
        this.prisma.emergencyRedirectLog.count({
          where: { timestamp: { gte: startOfToday } },
        }),
        this.prisma.user.findMany({
          where: {
            role: {
              in: [Role.PATIENT, Role.DOCTOR, Role.THERAPIST, Role.LOCUM, Role.PARTNER],
            },
          },
          orderBy: { created_at: 'desc' },
          take: 10,
          select: {
            id: true,
            public_id: true,
            name: true,
            email: true,
            role: true,
            created_at: true,
            doctor_profile: { select: { verification_status: true, specialty: true } },
            partner_profile: {
              select: {
                verification_status: true,
                facility_name: true,
                facility_type: true,
              },
            },
          },
        }),
      ]);

      activeConsultations = consults;
      onlineClinicians = onlineDocs;
      recentRegistrations = recentUsers;
      portalSummary = {
        total_patients: totalPatients,
        total_doctors: totalDoctors,
        verified_doctors: verifiedDoctors,
        pending_doctors: pendingDoctors,
        total_partners: totalPartners,
        verified_partners: verifiedPartners,
        pending_partners: pendingPartners,
        emergency_redirects_today: emergencyToday,
      };

      queue = {
        queue_length: inQueueBookings.length,
        estimated_wait_minutes: inQueueBookings.length * 4,
        is_surge: inQueueBookings.length > 3 || inQueueBookings.length * 4 > 7,
        items: inQueueBookings.map((b, idx) => ({
          booking_id: b.id,
          patient_id: b.patient?.public_id || b.patient_id,
          patient_name: b.patient?.name || 'Patient',
          patient_phone: b.patient?.phone || '',
          chief_complaint: 'Instant Consultation Queue',
          enqueued_at: b.created_at.toISOString(),
          priority: 1,
          current_position: idx + 1,
        })),
      };
    } else {
      queue = await this.queueService.getQueueStatus();
    }

    const nowMs = Date.now();
    const waitSamples = queue.items
      .map((item: any) => {
        const ts = item?.enqueued_at ? new Date(item.enqueued_at).getTime() : NaN;
        return Number.isFinite(ts) ? Math.max(0, Math.round((nowMs - ts) / 1000)) : null;
      })
      .filter((v): v is number => v !== null);
    const averageWaitSeconds =
      waitSamples.length > 0
        ? Math.round(waitSamples.reduce((sum, s) => sum + s, 0) / waitSamples.length)
        : 0;

    return {
      waiting_queue: queue,
      average_wait_seconds: averageWaitSeconds,
      active_consultations_count: activeConsultations.length,
      active_consultations: activeConsultations,
      online_clinicians_count: onlineClinicians.length,
      online_clinicians: onlineClinicians,
      surge_alerts: this.queueService.getSurgeAlerts(),
      portal_summary: portalSummary,
      recent_registrations: recentRegistrations,
      server_timestamp: new Date().toISOString(),
    };
  }

  /**
   * Urgent Locum Dispatch: approves clinician, generates LOC-XXXX, dispatches OTP login credentials
   */
  async dispatchUrgentLocum(
    body: {
      name: string;
      phone: string;
      email?: string;
      mdcn_license_number: string;
      specialty?: string;
    },
    adminUserId: string,
  ) {
    const locumPublicId = generatePublicId(Role.LOCUM, true);
    let userRecord: any = null;

    if (this.prisma.isConnected) {
      userRecord = await this.prisma.user.create({
        data: {
          public_id: locumPublicId,
          role: Role.LOCUM,
          name: body.name,
          phone: body.phone,
          email: body.email?.toLowerCase() || null,
          auth_id: `locum_${crypto.randomBytes(6).toString('hex')}`,
          telemedicine_consent: true,
          ndpr_consent: true,
          doctor_profile: {
            create: {
              specialty: body.specialty || 'Emergency / Locum General Practice',
              is_locum: true,
              mdcn_license_number: body.mdcn_license_number,
              medical_degree_details: 'MBBS / Emergency Locum Verified',
              verification_status: VerificationStatus.VERIFIED,
              is_online: true,
              consultation_fee: 10000,
              followup_fee: 5000,
            },
          },
        },
        include: { doctor_profile: true },
      });

      await this.prisma.auditLog.create({
        data: {
          user_id: adminUserId,
          action: 'URGENT_LOCUM_DISPATCHED',
          target_record: `LOCUM:${locumPublicId}`,
          timestamp: new Date(),
        },
      });
    }

    await this.notifications?.notifyLocumCredentials({
      name: body.name,
      phone: body.phone,
      email: body.email,
      locumId: locumPublicId,
    });

    return {
      success: true,
      locum_public_id: locumPublicId,
      user: userRecord || { name: body.name, phone: body.phone, public_id: locumPublicId, role: Role.LOCUM },
      message: `Urgent locum ${locumPublicId} dispatched and notified via SMS/Email.`,
    };
  }

  /**
   * Rejects a clinician application with an explanation
   */
  async rejectDoctor(doctorProfileId: string, adminUserId: string, reason?: string) {
    if (this.prisma.isConnected) {
      const updated = await this.prisma.doctorProfile.update({
        where: { id: doctorProfileId },
        data: {
          verification_status: VerificationStatus.REJECTED,
          rejection_reason: reason || 'MDCN credentials could not be verified.',
        },
        include: { user: true },
      });

      await this.prisma.auditLog.create({
        data: {
          user_id: adminUserId,
          action: 'MDCN_VERIFICATION_REJECTED',
          target_record: `DOCTOR_PROFILE:${doctorProfileId}`,
          timestamp: new Date(),
        },
      });

      void this.notifications?.sendVerificationStatusEmail({
        email: updated.user?.email,
        name: updated.user?.name || 'Clinician',
        entityType: 'DOCTOR',
        status: 'REJECTED',
        publicId: updated.user?.public_id,
        reason: updated.rejection_reason || undefined,
      });

      return { success: true, doctor_profile: updated };
    }

    const mem = this.memoryPendingDoctors.get(doctorProfileId);
    if (!mem) {
      throw new NotFoundException(`Doctor profile ${doctorProfileId} not found`);
    }
    mem.verification_status = VerificationStatus.REJECTED;
    mem.rejection_reason = reason || 'MDCN credentials could not be verified.';
    return { success: true, doctor_profile: mem };
  }

  async getAuditTrail(limit = 100) {
    if (!this.prisma.isConnected) {
      return [];
    }
    return this.prisma.auditLog.findMany({
      take: Math.min(Math.max(limit, 1), 500),
      orderBy: { timestamp: 'desc' },
      include: {
        user: { select: { id: true, public_id: true, name: true, role: true } },
      },
    });
  }

  async getBookingsForInspection(query?: string, limit = 50) {
    if (!this.prisma.isConnected) {
      return [];
    }

    const normalizedQuery = query?.trim().toLowerCase() || '';
    const fetchTake = normalizedQuery ? 200 : Math.min(Math.max(limit, 1), 200);

    const rows = await this.prisma.booking.findMany({
      orderBy: { created_at: 'desc' },
      take: fetchTake,
      include: {
        patient: {
          select: { id: true, public_id: true, name: true, email: true, phone: true },
        },
        doctor: {
          select: { id: true, public_id: true, name: true, email: true, role: true },
        },
        consultation: {
          select: {
            id: true,
            start_time: true,
            end_time: true,
            mode: true,
            notes: true,
            rating: true,
            feedback: true,
          },
        },
        payments: {
          orderBy: { created_at: 'desc' },
          take: 1,
          select: {
            id: true,
            amount: true,
            platform_commission: true,
            doctor_accrued_fee: true,
            provider: true,
            provider_reference: true,
            status: true,
            payout_cycle_status: true,
            created_at: true,
          },
        },
      },
    });

    if (!normalizedQuery) {
      return rows;
    }

    return rows
      .filter((b) => {
        const payRef = b.payments?.[0]?.provider_reference?.toLowerCase() || '';
        return (
          b.id.toLowerCase().includes(normalizedQuery) ||
          (b.patient?.public_id || '').toLowerCase().includes(normalizedQuery) ||
          (b.patient?.name || '').toLowerCase().includes(normalizedQuery) ||
          (b.doctor?.public_id || '').toLowerCase().includes(normalizedQuery) ||
          (b.doctor?.name || '').toLowerCase().includes(normalizedQuery) ||
          payRef.includes(normalizedQuery)
        );
      })
      .slice(0, Math.min(Math.max(limit, 1), 200));
  }

  async getAnalytics() {
    if (!this.prisma.isConnected) {
      return {
        completed_consultations: 0,
        total_bookings: 0,
        followup_bookings: 0,
        followup_conversion_rate: 0,
        average_doctor_rating: null,
        rated_consultations_count: 0,
        gross_revenue_naira: 0,
        biweekly_doctor_payouts_naira: 0,
        platform_net_naira: 0,
        emergency_redirects_halted: (await this.triageService.getEmergencyLogs()).length,
        channel_breakdown: [
          { mode: 'VIDEO', count: 0, percent: 0 },
          { mode: 'AUDIO', count: 0, percent: 0 },
          { mode: 'CHAT', count: 0, percent: 0 },
        ],
        doctor_payout_ledger: [],
        portal_summary: {
          patients: 0,
          doctors: 0,
          partners: 0,
          pending_doctors: 0,
          pending_partners: 0,
        },
        server_timestamp: new Date().toISOString(),
      };
    }

    const [
      completedCount,
      totalBookings,
      followupCount,
      paymentAgg,
      emergencyCount,
      ratingAgg,
      channelGroups,
      successfulDoctorPayments,
      patientsCount,
      doctorsCount,
      partnersCount,
      pendingDoctorsCount,
      pendingPartnersCount,
    ] = await Promise.all([
      this.prisma.booking.count({ where: { status: BookingStatus.COMPLETED } }),
      this.prisma.booking.count(),
      this.prisma.booking.count({ where: { is_followup: true } }),
      this.prisma.payment.aggregate({
        _sum: { amount: true, doctor_accrued_fee: true, platform_commission: true },
        where: { status: 'SUCCESS' },
      }),
      this.prisma.emergencyRedirectLog.count(),
      this.prisma.consultation.aggregate({
        _avg: { rating: true },
        _count: { rating: true },
        where: { rating: { not: null } },
      }),
      this.prisma.consultation.groupBy({
        by: ['mode'],
        _count: { _all: true },
      }),
      this.prisma.payment.findMany({
        where: { status: 'SUCCESS', doctor_id: { not: null } },
        include: {
          doctor: { select: { id: true, public_id: true, name: true, role: true } },
        },
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.user.count({ where: { role: Role.PATIENT } }),
      this.prisma.doctorProfile.count(),
      this.prisma.partnerProfile.count(),
      this.prisma.doctorProfile.count({
        where: { verification_status: VerificationStatus.PENDING },
      }),
      this.prisma.partnerProfile.count({
        where: { verification_status: VerificationStatus.PENDING },
      }),
    ]);

    const totalChannelConsults = channelGroups.reduce((sum, g) => sum + g._count._all, 0);
    const channelCountMap = new Map<string, number>();
    for (const g of channelGroups) {
      channelCountMap.set(g.mode, g._count._all);
    }

    const channelBreakdown = (['VIDEO', 'AUDIO', 'CHAT'] as const).map((mode) => {
      const count = channelCountMap.get(mode) || 0;
      return {
        mode,
        count,
        percent: totalChannelConsults > 0 ? Math.round((count / totalChannelConsults) * 100) : 0,
      };
    });

    const payoutMap = new Map<
      string,
      {
        doctor_id: string;
        doctor_public_id: string;
        doctor_name: string;
        doctor_role: string;
        consultations_count: number;
        accrued_naira: number;
        payout_status: string;
      }
    >();

    for (const p of successfulDoctorPayments) {
      const docId = p.doctor_id!;
      const existing = payoutMap.get(docId);
      if (existing) {
        existing.consultations_count += 1;
        existing.accrued_naira += Number(p.doctor_accrued_fee || 0);
        if (p.payout_cycle_status === 'ACCRUED') {
          existing.payout_status = 'ACCRUED';
        }
      } else {
        payoutMap.set(docId, {
          doctor_id: docId,
          doctor_public_id: p.doctor?.public_id || docId,
          doctor_name: p.doctor?.name || 'Clinician',
          doctor_role: p.doctor?.role || 'DOCTOR',
          consultations_count: 1,
          accrued_naira: Number(p.doctor_accrued_fee || 0),
          payout_status: p.payout_cycle_status,
        });
      }
    }

    const followupConversionRate =
      totalBookings > 0 ? Math.round((followupCount / totalBookings) * 1000) / 10 : 0;

    return {
      completed_consultations: completedCount,
      total_bookings: totalBookings,
      followup_bookings: followupCount,
      followup_conversion_rate: followupConversionRate,
      average_doctor_rating:
        ratingAgg._avg.rating !== null && ratingAgg._avg.rating !== undefined
          ? Math.round(ratingAgg._avg.rating * 100) / 100
          : null,
      rated_consultations_count: ratingAgg._count.rating || 0,
      gross_revenue_naira: Number(paymentAgg._sum.amount || 0),
      biweekly_doctor_payouts_naira: Number(paymentAgg._sum.doctor_accrued_fee || 0),
      platform_net_naira: Number(paymentAgg._sum.platform_commission || 0),
      emergency_redirects_halted: emergencyCount,
      channel_breakdown: channelBreakdown,
      doctor_payout_ledger: Array.from(payoutMap.values()).sort(
        (a, b) => b.accrued_naira - a.accrued_naira,
      ),
      portal_summary: {
        patients: patientsCount,
        doctors: doctorsCount,
        partners: partnersCount,
        pending_doctors: pendingDoctorsCount,
        pending_partners: pendingPartnersCount,
      },
      pricing_config: await this.getPlatformPricingConfig(),
      server_timestamp: new Date().toISOString(),
    };
  }

  async resolveDispute(
    bookingId: string,
    adminUserId: string,
    body: { action: 'REFUND' | 'REASSIGN'; new_doctor_id?: string; note?: string },
  ) {
    if (!this.prisma.isConnected) {
      return { success: true, booking_id: bookingId, action: body.action, note: body.note || null };
    }

    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) {
      throw new NotFoundException(`Booking ${bookingId} not found`);
    }

    let updated: any;
    if (body.action === 'REFUND') {
      updated = await this.prisma.$transaction(async (tx) => {
        const b = await tx.booking.update({
          where: { id: bookingId },
          data: { status: BookingStatus.CANCELLED, payment_status: PaymentStatus.REFUNDED },
        });
        await tx.payment.updateMany({
          where: { booking_id: bookingId },
          data: {
            status: 'REFUNDED',
            doctor_accrued_fee: 0,
            platform_commission: 0,
          },
        });
        return b;
      });
    } else {
      const targetDoctorId = body.new_doctor_id || booking.doctor_id;
      if (!targetDoctorId) {
        throw new BadRequestException(
          'A target clinician (new_doctor_id) is required to reassign an unassigned booking.',
        );
      }
      updated = await this.prisma.booking.update({
        where: { id: bookingId },
        data: {
          doctor_id: targetDoctorId,
          status: BookingStatus.CONFIRMED,
        },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        user_id: adminUserId,
        action: `DISPUTE_RESOLVED_${body.action}`,
        target_record: `BOOKING:${bookingId}`,
        timestamp: new Date(),
      },
    });

    return { success: true, booking: updated, note: body.note || null };
  }

  async getPendingPartners() {
    if (this.prisma.isConnected) {
      try {
        const rows = await this.prisma.partnerProfile.findMany({
          include: {
            user: {
              select: {
                id: true,
                public_id: true,
                name: true,
                email: true,
                phone: true,
                role: true,
                created_at: true,
              },
            },
          },
          orderBy: { created_at: 'desc' },
        });
        return await Promise.all(
          rows.map(async (r) => ({
            ...r,
            license_document_url: await this.resolveDocumentUrl(r.license_document_url),
          })),
        );
      } catch (err: any) {
        this.logger.warn(`Failed to list partners from DB: ${err?.message}`);
      }
    }
    return Array.from(this.memoryPendingPartners.values());
  }

  async verifyOrRejectPartner(
    partnerProfileId: string,
    adminUserId: string,
    status: 'VERIFIED' | 'REJECTED',
    reason?: string,
  ) {
    const nextStatus =
      status === 'REJECTED' ? VerificationStatus.REJECTED : VerificationStatus.VERIFIED;

    if (this.prisma.isConnected) {
      const existing = await this.prisma.partnerProfile.findFirst({
        where: { OR: [{ id: partnerProfileId }, { user_id: partnerProfileId }] },
        include: { user: true },
      });
      if (!existing) {
        throw new NotFoundException(`Partner profile ${partnerProfileId} not found`);
      }

      const updated = await this.prisma.partnerProfile.update({
        where: { id: existing.id },
        data: {
          verification_status: nextStatus,
          rejection_reason:
            nextStatus === VerificationStatus.REJECTED
              ? reason || 'Partner facility documentation requires clarification.'
              : null,
        },
        include: { user: true },
      });

      await this.prisma.auditLog
        .create({
          data: {
            user_id: adminUserId,
            action: `PARTNER_VERIFICATION_${nextStatus}`,
            target_record: `PARTNER_PROFILE:${existing.id}`,
          },
        })
        .catch(() => undefined);

      void this.notifications?.sendVerificationStatusEmail({
        email: updated.user?.email,
        name: updated.facility_name,
        entityType: 'PARTNER',
        status: nextStatus === VerificationStatus.VERIFIED ? 'VERIFIED' : 'REJECTED',
        publicId: updated.user?.public_id,
        reason: updated.rejection_reason || undefined,
      });

      return {
        success: true,
        partner_profile: updated,
        public_id: updated.user?.public_id,
        verification_status: updated.verification_status,
      };
    }

    const mem = this.memoryPendingPartners.get(partnerProfileId) || {
      id: partnerProfileId,
      facility_name: 'Partner Facility',
      user: { public_id: 'PRT-0101', email: null },
    };
    mem.verification_status = nextStatus;
    mem.rejection_reason = reason || null;
    this.memoryPendingPartners.set(partnerProfileId, mem);
    return {
      success: true,
      partner_profile: mem,
      public_id: mem.user?.public_id || 'PRT-0101',
      verification_status: nextStatus,
    };
  }

  private assertSuperAdmin(adminUser: any) {
    const rbacRole = adminUser?.rbac_role || adminUser?.admin_profile?.rbac_role;
    if (rbacRole !== 'SUPER_ADMIN') {
      throw new ForbiddenException(
        'Only SUPER_ADMIN accounts are authorized to invite or modify admin team members.',
      );
    }
  }

  async listAdminStaff() {
    if (this.prisma.isConnected) {
      const staff = await this.prisma.user.findMany({
        where: { role: Role.ADMIN },
        include: { admin_profile: true },
        orderBy: { created_at: 'asc' },
      });
      return staff.map((u) => {
        const normalizedRole = normalizeAdminRole(u.admin_profile?.rbac_role || 'SUPER_ADMIN');
        const profilePerms = u.admin_profile?.permissions || [];
        return {
          id: u.id,
          public_id: u.public_id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          gender: u.gender || null,
          rbac_role: normalizedRole,
          raw_rbac_role: u.admin_profile?.rbac_role || normalizedRole,
          permissions:
            profilePerms.length > 0
              ? profilePerms
              : ADMIN_ROLE_DEFAULT_PERMISSIONS[normalizedRole] || [],
          is_active: u.admin_profile?.is_active ?? true,
          created_at: u.created_at,
        };
      });
    }

    return Array.from(this.memoryAdminStaff.values());
  }

  async inviteAdminStaff(
    inviterUser: any,
    body: {
      name: string;
      email: string;
      rbac_role: string;
      permissions?: string[];
    },
  ) {
    this.assertSuperAdmin(inviterUser);

    const email = body.email?.trim().toLowerCase();
    const name = body.name?.trim();
    const requestedRole = body.rbac_role?.trim() || 'OPS_MANAGER';
    const rbacRole = normalizeAdminRole(requestedRole);

    if (!name) {
      throw new BadRequestException('Full name is required.');
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('A valid email address is required.');
    }
    if (!email.endsWith('@mangahealthcare.com')) {
      throw new BadRequestException(
        'Admin invitations must use an official @mangahealthcare.com staff email address.',
      );
    }
    if (
      !(AdminRoleEnum.options as readonly string[]).includes(rbacRole) &&
      !ADMIN_ROLE_DEFAULT_PERMISSIONS[rbacRole]
    ) {
      throw new BadRequestException(
        `Invalid RBAC role "${requestedRole}". Allowed roles: ${AdminRoleEnum.options.join(', ')}.`,
      );
    }

    const permissions: string[] =
      Array.isArray(body.permissions) && body.permissions.length > 0
        ? body.permissions
        : ADMIN_ROLE_DEFAULT_PERMISSIONS[rbacRole] || [];

    const publicId = generatePublicId(Role.ADMIN);

    if (this.prisma.isConnected) {
      const existing = await this.prisma.user.findFirst({ where: { email } });
      if (existing) {
        throw new ConflictException(`A staff or platform account already exists for ${email}.`);
      }

      const created = await this.prisma.user.create({
        data: {
          public_id: publicId,
          role: Role.ADMIN,
          name,
          email,
          phone: `+234800${Math.floor(1000000 + Math.random() * 9000000)}`,
          auth_id: `admin_invite_${crypto.randomBytes(6).toString('hex')}`,
          telemedicine_consent: true,
          ndpr_consent: true,
          onboarding_tour_completed: true,
          consent_accepted_at: new Date(),
          admin_profile: {
            create: {
              rbac_role: rbacRole,
              permissions,
              invited_by_user_id: inviterUser?.id || null,
              is_active: true,
            },
          },
        },
        include: { admin_profile: true },
      });

      await this.prisma.auditLog
        .create({
          data: {
            user_id: inviterUser?.id,
            action: 'ADMIN_STAFF_INVITED',
            target_record: `ADMIN:${created.public_id}:${rbacRole}`,
          },
        })
        .catch(() => undefined);

      const inviteDelivery = await this.notifications?.sendAdminInviteEmail({
        email,
        name,
        rbacRole,
        permissions,
        invitedByName: inviterUser?.name || 'Super Admin',
        publicId: created.public_id,
      });

      return {
        success: true,
        staff: {
          id: created.id,
          public_id: created.public_id,
          name: created.name,
          email: created.email,
          rbac_role: rbacRole,
          permissions,
          is_active: true,
        },
        email_delivered: Boolean(inviteDelivery?.delivered),
        message: `Invitation emailed to ${email} (${rbacRole}).`,
      };
    }

    for (const member of this.memoryAdminStaff.values()) {
      if (member.email === email) {
        throw new ConflictException(`A staff account already exists for ${email}.`);
      }
    }

    const memStaff = {
      id: crypto.randomUUID(),
      public_id: publicId,
      name,
      email,
      rbac_role: rbacRole,
      permissions,
      is_active: true,
      created_at: new Date().toISOString(),
    };
    this.memoryAdminStaff.set(memStaff.id, memStaff);
    const inviteDelivery = await this.notifications?.sendAdminInviteEmail({
      email,
      name,
      rbacRole,
      permissions,
      invitedByName: inviterUser?.name || 'Super Admin',
      publicId,
    });

    return {
      success: true,
      staff: memStaff,
      email_delivered: Boolean(inviteDelivery?.delivered),
      message: `Invitation emailed to ${email} (${rbacRole}).`,
    };
  }

  async updateAdminStaff(
    actorUser: any,
    targetUserId: string,
    body: { rbac_role?: string; permissions?: string[]; is_active?: boolean },
  ) {
    this.assertSuperAdmin(actorUser);
    if (actorUser?.id === targetUserId && body.is_active === false) {
      throw new BadRequestException('Super Admin cannot deactivate their own active account.');
    }

    if (this.prisma.isConnected) {
      const existing = await this.prisma.adminProfile.findUnique({
        where: { user_id: targetUserId },
      });
      if (!existing) {
        throw new NotFoundException(`Admin profile for user ${targetUserId} not found.`);
      }

      const updated = await this.prisma.adminProfile.update({
        where: { user_id: targetUserId },
        data: {
          ...(body.rbac_role ? { rbac_role: body.rbac_role } : {}),
          ...(body.permissions ? { permissions: body.permissions } : {}),
          ...(body.is_active !== undefined ? { is_active: body.is_active } : {}),
        },
        include: { user: true },
      });

      await this.prisma.auditLog
        .create({
          data: {
            user_id: actorUser?.id,
            action: 'ADMIN_STAFF_UPDATED',
            target_record: `ADMIN:${updated.user?.public_id || targetUserId}`,
          },
        })
        .catch(() => undefined);

      return { success: true, admin_profile: updated };
    }

    const mem = this.memoryAdminStaff.get(targetUserId);
    if (!mem) {
      throw new NotFoundException(`Admin user ${targetUserId} not found.`);
    }
    if (body.rbac_role) mem.rbac_role = body.rbac_role;
    if (body.permissions) mem.permissions = body.permissions;
    if (body.is_active !== undefined) mem.is_active = body.is_active;
    return { success: true, admin_profile: mem };
  }

  /**
   * Direct multi-role user onboarding from Admin Back-Office
   */
  async onboardUser(
    adminUserId: string,
    body: {
      role: 'PATIENT' | 'DOCTOR' | 'THERAPIST' | 'LOCUM' | 'PARTNER';
      name: string;
      email?: string;
      phone: string;
      location_state?: string;
      location_city?: string;
      send_invite_email?: boolean;
      mdcn_license_number?: string;
      specialty?: string;
      medical_degree_details?: string;
      years_experience?: number;
      consultation_fee?: number;
      followup_fee?: number;
      pre_verify?: boolean;
      facility_name?: string;
      facility_type?: 'PHARMACY' | 'DIAGNOSTIC_LAB' | 'REFERRAL_CLINIC';
      license_number?: string;
      address?: string;
      contact_person?: string;
      blood_group?: string;
      genotype?: string;
    },
  ) {
    const cleanName = body.name?.trim();
    const cleanPhone = body.phone?.trim().replace(/\s+/g, '');
    const cleanEmail = body.email?.trim().toLowerCase() || undefined;
    if (!cleanName || !cleanPhone) {
      throw new BadRequestException('Full name and phone number are required.');
    }

    const prismaRole = Role[body.role] || Role.PATIENT;
    const isClinician =
      prismaRole === Role.DOCTOR || prismaRole === Role.THERAPIST || prismaRole === Role.LOCUM;
    const isPartner = prismaRole === Role.PARTNER;

    if (isClinician && !body.mdcn_license_number?.trim()) {
      throw new BadRequestException('MDCN license number is required for clinicians.');
    }

    const publicId = generatePublicId(prismaRole, prismaRole === Role.LOCUM);
    const verificationStatus = body.pre_verify
      ? VerificationStatus.VERIFIED
      : VerificationStatus.PENDING;

    if (this.prisma.isConnected) {
      const conflict = await this.prisma.user.findFirst({
        where: {
          OR: [
            { phone: cleanPhone },
            ...(cleanEmail ? [{ email: cleanEmail }] : []),
          ],
        },
      });
      if (conflict) {
        throw new ConflictException(
          `A user already exists with this phone or email (${conflict.public_id}).`,
        );
      }

      const created = await this.prisma.user.create({
        data: {
          public_id: publicId,
          role: prismaRole,
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail || null,
          auth_id: `admin_onboard_${crypto.randomBytes(6).toString('hex')}`,
          location_state: body.location_state?.trim() || 'Lagos',
          location_city: body.location_city?.trim() || 'Lagos',
          telemedicine_consent: prismaRole !== Role.PATIENT,
          ndpr_consent: prismaRole !== Role.PATIENT,
          onboarding_tour_completed: false,
          ...(isClinician
            ? {
                doctor_profile: {
                  create: {
                    specialty:
                      body.specialty?.trim() ||
                      (prismaRole === Role.THERAPIST
                        ? 'Mental Health & Therapy'
                        : 'General Practice'),
                    is_locum: prismaRole === Role.LOCUM,
                    mdcn_license_number: body.mdcn_license_number!.trim(),
                    medical_degree_details:
                      body.medical_degree_details?.trim() || 'MBBS / Admin Verified',
                    years_experience: body.years_experience ?? 5,
                    verification_status: verificationStatus,
                    profile_completed: Boolean(body.pre_verify),
                    is_online: Boolean(body.pre_verify && prismaRole === Role.LOCUM),
                    consultation_fee:
                      body.consultation_fee ?? (prismaRole === Role.THERAPIST ? 15000 : 10000),
                    followup_fee: body.followup_fee ?? 5000,
                  },
                },
              }
            : isPartner
            ? {
                partner_profile: {
                  create: {
                    facility_name: body.facility_name?.trim() || cleanName,
                    facility_type: body.facility_type || 'PHARMACY',
                    license_number: body.license_number?.trim() || null,
                    address: body.address?.trim() || null,
                    city: body.location_city?.trim() || 'Lagos',
                    state: body.location_state?.trim() || 'Lagos',
                    contact_person: body.contact_person?.trim() || cleanName,
                    verification_status: verificationStatus,
                    profile_completed: Boolean(body.facility_name),
                  },
                },
              }
            : {
                patient_profile: {
                  create: {
                    preferred_languages: ['English'],
                    residential_state: body.location_state?.trim() || 'Lagos',
                    residential_city: body.location_city?.trim() || 'Lagos',
                    blood_group: body.blood_group || null,
                    genotype: body.genotype || null,
                  },
                },
              }),
        },
        include: {
          patient_profile: true,
          doctor_profile: true,
          partner_profile: true,
        },
      });

      await this.prisma.auditLog
        .create({
          data: {
            user_id: adminUserId,
            action: 'ADMIN_USER_ONBOARDED',
            target_record: `${prismaRole}:${created.public_id}`,
          },
        })
        .catch(() => undefined);

      if (body.send_invite_email !== false && cleanEmail) {
        if (prismaRole === Role.LOCUM) {
          void this.notifications?.notifyLocumCredentials({
            name: cleanName,
            phone: cleanPhone,
            email: cleanEmail,
            locumId: created.public_id,
          });
        } else {
          void this.notifications?.sendWelcomeEmail({
            userId: created.id,
            email: cleanEmail,
            name: cleanName,
            publicId: created.public_id,
          });
        }
      }

      return {
        success: true,
        user: created,
        public_id: created.public_id,
        message: `${prismaRole} onboarded cleanly with ID ${created.public_id}.`,
      };
    }

    const memUser = {
      id: crypto.randomUUID(),
      public_id: publicId,
      role: prismaRole,
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail || null,
      location_state: body.location_state || 'Lagos',
      location_city: body.location_city || 'Lagos',
      is_suspended: false,
      created_at: new Date().toISOString(),
      doctor_profile: isClinician
        ? {
            id: crypto.randomUUID(),
            specialty: body.specialty || 'General Practice',
            mdcn_license_number: body.mdcn_license_number,
            verification_status: verificationStatus,
          }
        : null,
      partner_profile: isPartner
        ? {
            id: crypto.randomUUID(),
            facility_name: body.facility_name || cleanName,
            facility_type: body.facility_type || 'PHARMACY',
            verification_status: verificationStatus,
          }
        : null,
      patient_profile: prismaRole === Role.PATIENT ? { id: crypto.randomUUID() } : null,
    };
    this.memoryOnboardedUsers.set(memUser.id, memUser);

    return {
      success: true,
      user: memUser,
      public_id: publicId,
      message: `${prismaRole} onboarded cleanly with ID ${publicId}.`,
    };
  }

  /**
   * Paginated multi-role User Directory
   */
  async listUsersDirectory(params: {
    role?: string;
    status?: string;
    q?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(Number(params.page || 1), 1);
    const limit = Math.min(Math.max(Number(params.limit || 25), 1), 100);
    const skip = (page - 1) * limit;
    const roleFilter = (params.role || 'ALL').toUpperCase();
    const statusFilter = (params.status || 'ALL').toUpperCase();
    const q = (params.q || '').trim().toLowerCase();

    if (!this.prisma.isConnected) {
      const items = Array.from(this.memoryOnboardedUsers.values()).filter((u) => {
        const pid = String(u.public_id || '').toUpperCase();
        if (u.role === Role.ADMIN || u.role === 'ADMIN' || u.admin_profile || pid.startsWith('ADM-')) {
          return false;
        }
        if (roleFilter !== 'ALL' && roleFilter !== 'ADMIN' && u.role !== roleFilter) return false;
        if (q && !`${u.name} ${u.public_id} ${u.email || ''}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      });
      return { page, limit, total: items.length, items: items.slice(skip, skip + limit) };
    }

    const where: any = {
      role: { not: Role.ADMIN },
      admin_profile: null,
      NOT: { public_id: { startsWith: 'ADM-' } },
    };
    if (roleFilter === 'CLINICIANS') {
      where.role = { in: [Role.DOCTOR, Role.THERAPIST, Role.LOCUM] };
    } else if (
      roleFilter !== 'ALL' &&
      roleFilter !== 'ADMIN' &&
      Role[roleFilter as keyof typeof Role]
    ) {
      where.role = Role[roleFilter as keyof typeof Role];
    }

    if (statusFilter === 'SUSPENDED') {
      where.is_suspended = true;
    } else if (statusFilter === 'ACTIVE') {
      where.is_suspended = false;
    }

    if (q) {
      where.OR = [
        { public_id: { contains: q.toUpperCase() } },
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q } },
      ];
    }

    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          public_id: true,
          role: true,
          name: true,
          email: true,
          phone: true,
          location_state: true,
          location_city: true,
          is_suspended: true,
          telemedicine_consent: true,
          ndpr_consent: true,
          created_at: true,
          patient_profile: {
            select: { blood_group: true, genotype: true, residential_state: true },
          },
          doctor_profile: {
            select: {
              id: true,
              specialty: true,
              mdcn_license_number: true,
              verification_status: true,
              is_locum: true,
              is_online: true,
            },
          },
          partner_profile: {
            select: {
              id: true,
              facility_name: true,
              facility_type: true,
              license_number: true,
              verification_status: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    const filteredRows =
      statusFilter === 'PENDING'
        ? rows.filter(
            (r) =>
              r.doctor_profile?.verification_status === VerificationStatus.PENDING ||
              r.partner_profile?.verification_status === VerificationStatus.PENDING,
          )
        : rows;

    return {
      page,
      limit,
      total: statusFilter === 'PENDING' ? filteredRows.length : total,
      items: filteredRows,
    };
  }

  /**
   * Unified user governance action (Suspend, Activate, Verify MDCN, Issue Locum ID, Verify Partner)
   */
  async updateUserStatus(
    userId: string,
    adminUserId: string,
    body: {
      action:
        | 'SUSPEND'
        | 'ACTIVATE'
        | 'VERIFY_MDCN'
        | 'ISSUE_LOCUM_ID'
        | 'VERIFY_PARTNER'
        | 'REJECT_VERIFICATION';
      reason?: string;
    },
  ) {
    const action = body.action;

    if (action === 'VERIFY_MDCN' || action === 'ISSUE_LOCUM_ID') {
      if (this.prisma.isConnected && action === 'ISSUE_LOCUM_ID') {
        await this.prisma.doctorProfile
          .updateMany({
            where: { user_id: userId },
            data: { is_locum: true },
          })
          .catch(() => undefined);
      }
      return this.approveDoctor(userId, adminUserId);
    }

    if (action === 'VERIFY_PARTNER') {
      return this.verifyOrRejectPartner(userId, adminUserId, 'VERIFIED');
    }

    if (action === 'REJECT_VERIFICATION') {
      if (this.prisma.isConnected) {
        const doc = await this.prisma.doctorProfile.findUnique({ where: { user_id: userId } });
        if (doc) {
          return this.rejectDoctor(doc.id, adminUserId, body.reason);
        }
        const prt = await this.prisma.partnerProfile.findUnique({ where: { user_id: userId } });
        if (prt) {
          return this.verifyOrRejectPartner(prt.id, adminUserId, 'REJECTED', body.reason);
        }
      }
      throw new NotFoundException(`No clinician or partner profile found for user ${userId}.`);
    }

    const nextSuspended = action === 'SUSPEND';
    if (this.prisma.isConnected) {
      const existing = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!existing) {
        throw new NotFoundException(`User ${userId} not found.`);
      }
      if (existing.id === adminUserId && nextSuspended) {
        throw new BadRequestException('Admin cannot suspend their own active session.');
      }

      const updated = await this.prisma.user.update({
        where: { id: userId },
        data: { is_suspended: nextSuspended },
        select: { id: true, public_id: true, name: true, role: true, is_suspended: true },
      });

      await this.prisma.auditLog
        .create({
          data: {
            user_id: adminUserId,
            action: nextSuspended ? 'ADMIN_USER_SUSPENDED' : 'ADMIN_USER_ACTIVATED',
            target_record: `${updated.role}:${updated.public_id}`,
          },
        })
        .catch(() => undefined);

      return {
        success: true,
        user: updated,
        message: `${updated.public_id} ${nextSuspended ? 'suspended' : 'reactivated'}.`,
      };
    }

    const mem = this.memoryOnboardedUsers.get(userId);
    if (!mem) {
      throw new NotFoundException(`User ${userId} not found.`);
    }
    mem.is_suspended = nextSuspended;
    return { success: true, user: mem };
  }

  /**
   * Unified Back-Office Activity Stream across Registrations, Triage, Bookings, Payments, Consultations, Support & Audits
   */
  async getActivityFeed(category = 'ALL', limit = 50) {
    const safeLimit = Math.min(Math.max(Number(limit || 50), 1), 150);
    const cat = (category || 'ALL').toUpperCase();
    const events: Array<{
      id: string;
      category: string;
      title: string;
      description: string;
      actor_public_id?: string;
      actor_name?: string;
      actor_role?: string;
      target_ref?: string;
      severity: 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL';
      timestamp: string;
    }> = [];

    if (!this.prisma.isConnected) {
      for (const u of this.memoryOnboardedUsers.values()) {
        events.push({
          id: `reg-${u.id}`,
          category: 'REGISTRATION',
          title: `Onboarded ${u.role} (${u.public_id})`,
          description: `${u.name} joined in ${u.location_city || 'Lagos'}, ${u.location_state || 'Lagos'}`,
          actor_public_id: u.public_id,
          actor_name: u.name,
          actor_role: u.role,
          severity: 'SUCCESS',
          timestamp: u.created_at || new Date().toISOString(),
        });
      }
      return { total: events.length, events: events.slice(0, safeLimit) };
    }

    const [users, redirects, bookings, payments, consultations, tickets, audits] =
      await Promise.all([
        cat === 'ALL' || cat === 'REGISTRATION'
          ? this.prisma.user.findMany({
              orderBy: { created_at: 'desc' },
              take: 20,
              select: {
                id: true,
                public_id: true,
                name: true,
                role: true,
                location_state: true,
                created_at: true,
              },
            })
          : Promise.resolve([]),
        cat === 'ALL' || cat === 'TRIAGE'
          ? this.prisma.emergencyRedirectLog.findMany({
              orderBy: { timestamp: 'desc' },
              take: 20,
              include: { patient: { select: { public_id: true, name: true } } },
            })
          : Promise.resolve([]),
        cat === 'ALL' || cat === 'BOOKING'
          ? this.prisma.booking.findMany({
              orderBy: { created_at: 'desc' },
              take: 20,
              include: {
                patient: { select: { public_id: true, name: true } },
                doctor: { select: { public_id: true, name: true } },
              },
            })
          : Promise.resolve([]),
        cat === 'ALL' || cat === 'PAYMENT'
          ? this.prisma.payment.findMany({
              orderBy: { created_at: 'desc' },
              take: 20,
              include: { doctor: { select: { public_id: true, name: true } } },
            })
          : Promise.resolve([]),
        cat === 'ALL' || cat === 'CONSULTATION'
          ? this.prisma.consultation.findMany({
              orderBy: { created_at: 'desc' },
              take: 20,
              include: {
                booking: {
                  include: {
                    patient: { select: { public_id: true, name: true } },
                    doctor: { select: { public_id: true, name: true } },
                  },
                },
              },
            })
          : Promise.resolve([]),
        cat === 'ALL' || cat === 'SUPPORT'
          ? this.prisma.supportTicket.findMany({
              orderBy: { created_at: 'desc' },
              take: 20,
              include: { user: { select: { public_id: true, name: true, role: true } } },
            })
          : Promise.resolve([]),
        cat === 'ALL' || cat === 'AUDIT' || cat === 'PARTNER'
          ? this.prisma.auditLog.findMany({
              orderBy: { timestamp: 'desc' },
              take: 30,
              include: { user: { select: { public_id: true, name: true, role: true } } },
            })
          : Promise.resolve([]),
      ]);

    for (const u of users) {
      events.push({
        id: `reg-${u.id}`,
        category: 'REGISTRATION',
        title: `Account Created: ${u.public_id}`,
        description: `${u.name} registered (${u.role}${u.location_state ? `, ${u.location_state}` : ''})`,
        actor_public_id: u.public_id,
        actor_name: u.name,
        actor_role: u.role,
        severity: 'SUCCESS',
        timestamp: u.created_at.toISOString(),
      });
    }

    for (const r of redirects) {
      events.push({
        id: `tri-${r.id}`,
        category: 'TRIAGE',
        title: `Emergency Triage Divert (${r.patient?.public_id || 'PATIENT'})`,
        description: `Red flags [${(r.symptoms_flagged || []).join(', ')}] halted -> ${r.action_taken}`,
        actor_public_id: r.patient?.public_id,
        actor_name: r.patient?.name,
        actor_role: 'PATIENT',
        target_ref: r.id,
        severity: 'CRITICAL',
        timestamp: r.timestamp.toISOString(),
      });
    }

    for (const b of bookings) {
      events.push({
        id: `bkg-${b.id}`,
        category: 'BOOKING',
        title: `Booking ${b.status} (${b.booking_type})`,
        description: `${b.patient?.name || 'Patient'} (${b.patient?.public_id || '—'}) ${
          b.doctor ? `with ${b.doctor.name} (${b.doctor.public_id})` : 'entered Instant Lobby'
        }`,
        actor_public_id: b.patient?.public_id,
        actor_name: b.patient?.name,
        actor_role: 'PATIENT',
        target_ref: b.id,
        severity: b.status === 'CANCELLED' ? 'WARNING' : 'INFO',
        timestamp: b.created_at.toISOString(),
      });
    }

    for (const p of payments) {
      events.push({
        id: `pay-${p.id}`,
        category: 'PAYMENT',
        title: `Payment ${p.status}: ₦${Number(p.amount || 0).toLocaleString()}`,
        description: `${p.provider} Ref ${p.provider_reference}${
          p.doctor ? ` • Doctor ${p.doctor.public_id}` : ''
        }`,
        actor_public_id: p.doctor?.public_id,
        actor_name: p.doctor?.name,
        target_ref: p.provider_reference,
        severity: p.status === 'SUCCESS' ? 'SUCCESS' : 'WARNING',
        timestamp: p.created_at.toISOString(),
      });
    }

    for (const c of consultations) {
      events.push({
        id: `con-${c.id}`,
        category: 'CONSULTATION',
        title: `${c.mode} Consultation ${c.end_time ? 'Completed' : 'Active'}`,
        description: `${c.booking?.patient?.public_id || 'Patient'} with ${
          c.booking?.doctor?.public_id || 'Clinician'
        }`,
        actor_public_id: c.booking?.doctor?.public_id,
        actor_name: c.booking?.doctor?.name,
        actor_role: 'DOCTOR',
        target_ref: c.id,
        severity: c.end_time ? 'SUCCESS' : 'INFO',
        timestamp: c.created_at.toISOString(),
      });
    }

    for (const t of tickets) {
      events.push({
        id: `tkt-${t.id}`,
        category: 'SUPPORT',
        title: `Support Ticket (${t.category}): ${t.subject}`,
        description: t.message,
        actor_public_id: t.user?.public_id,
        actor_name: t.user?.name,
        actor_role: t.portal_role,
        target_ref: t.id,
        severity: 'WARNING',
        timestamp: t.created_at.toISOString(),
      });
    }

    for (const a of audits) {
      const isPartner = a.user?.role === Role.PARTNER || a.action.includes('PARTNER');
      if (cat === 'PARTNER' && !isPartner) continue;
      events.push({
        id: `aud-${a.id}`,
        category: isPartner ? 'PARTNER' : 'AUDIT',
        title: a.action,
        description: `Target: ${a.target_record}`,
        actor_public_id: a.user?.public_id,
        actor_name: a.user?.name,
        actor_role: a.user?.role,
        target_ref: a.target_record,
        severity: 'INFO',
        timestamp: a.timestamp.toISOString(),
      });
    }

    events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return {
      total: events.length,
      events: events.slice(0, safeLimit),
      server_timestamp: new Date().toISOString(),
    };
  }

  /**
   * Send direct email feedback regarding verification credentials (Doctor or Partner)
   */
  async sendVerificationFeedback(
    profileId: string,
    adminUserId: string,
    body: { entity_type: 'DOCTOR' | 'PARTNER'; subject?: string; message: string },
  ) {
    const messageText = body?.message?.trim();
    if (!messageText) {
      throw new BadRequestException('Feedback message is required.');
    }

    const entityType = body.entity_type === 'PARTNER' ? 'PARTNER' : 'DOCTOR';
    let recipientEmail: string | null = null;
    let recipientName = 'Applicant';
    let publicId: string | undefined;

    if (this.prisma.isConnected) {
      if (entityType === 'DOCTOR') {
        const doc = await this.prisma.doctorProfile.findFirst({
          where: { OR: [{ id: profileId }, { user_id: profileId }] },
          include: { user: true },
        });
        if (!doc) throw new NotFoundException(`Doctor verification record ${profileId} not found.`);
        recipientEmail = doc.user?.email || null;
        recipientName = doc.user?.name || 'Clinician';
        publicId = doc.user?.public_id;
      } else {
        const prt = await this.prisma.partnerProfile.findFirst({
          where: { OR: [{ id: profileId }, { user_id: profileId }] },
          include: { user: true },
        });
        if (!prt) throw new NotFoundException(`Partner verification record ${profileId} not found.`);
        recipientEmail = prt.user?.email || null;
        recipientName = prt.facility_name || prt.user?.name || 'Partner Facility';
        publicId = prt.user?.public_id;
      }

      await this.prisma.auditLog
        .create({
          data: {
            user_id: adminUserId,
            action: 'VERIFICATION_CREDENTIAL_FEEDBACK_SENT',
            target_record: `${entityType}:${publicId || profileId}`,
          },
        })
        .catch(() => undefined);
    }

    if (!recipientEmail) {
      throw new BadRequestException(
        'Cannot send email feedback: applicant does not have an email address on record.',
      );
    }

    await this.notifications?.sendVerificationFeedbackEmail({
      email: recipientEmail,
      name: recipientName,
      entityType,
      publicId,
      subject: body.subject,
      message: messageText,
    });

    return {
      success: true,
      recipient_email: recipientEmail,
      message: `Credential feedback emailed to ${recipientEmail}.`,
    };
  }

  /**
   * Platform Location & State Emergency Line Governance
   */
  private memoryLocations: Array<{
    id: string;
    state: string;
    cities: string[];
    is_active: boolean;
    emergency_number: string | null;
    ambulance_number: string | null;
    is_general_fallback: boolean;
  }> = [
    {
      id: 'general-default',
      state: '__GENERAL_DEFAULT__',
      cities: [],
      is_active: true,
      emergency_number: '112',
      ambulance_number: '112',
      is_general_fallback: true,
    },
    {
      id: 'loc-lagos',
      state: 'Lagos',
      cities: ['Lagos', 'Ikeja', 'Victoria Island', 'Lekki', 'Surulere'],
      is_active: true,
      emergency_number: '112',
      ambulance_number: '767',
      is_general_fallback: false,
    },
    {
      id: 'loc-abuja',
      state: 'FCT Abuja',
      cities: ['Abuja', 'Garki', 'Wuse', 'Maitama', 'Gwarinpa'],
      is_active: true,
      emergency_number: null,
      ambulance_number: null,
      is_general_fallback: false,
    },
  ];

  private async ensureDefaultLocationsSeeded() {
    if (!this.prisma.isConnected) return;
    const count = await this.prisma.serviceLocation.count();
    if (count > 0) return;

    await this.prisma.serviceLocation.createMany({
      data: [
        {
          state: '__GENERAL_DEFAULT__',
          cities: [],
          is_active: true,
          emergency_number: '112',
          ambulance_number: '112',
          is_general_fallback: true,
        },
        {
          state: 'Lagos',
          cities: ['Lagos', 'Ikeja', 'Victoria Island', 'Lekki', 'Surulere', 'Ikoyi'],
          is_active: true,
          emergency_number: '112',
          ambulance_number: '767',
          is_general_fallback: false,
        },
        {
          state: 'FCT Abuja',
          cities: ['Abuja', 'Garki', 'Wuse', 'Maitama', 'Gwarinpa'],
          is_active: true,
          emergency_number: null,
          ambulance_number: null,
          is_general_fallback: false,
        },
        {
          state: 'Rivers',
          cities: ['Port Harcourt', 'Obio-Akpor', 'Eleme'],
          is_active: true,
          emergency_number: null,
          ambulance_number: null,
          is_general_fallback: false,
        },
      ],
      skipDuplicates: true,
    });
  }

  async listServiceLocations() {
    if (!this.prisma.isConnected) {
      const general = this.memoryLocations.find((l) => l.is_general_fallback);
      const genEmerg = general?.emergency_number || '112';
      const genAmb = general?.ambulance_number || '112';
      return {
        general_emergency: {
          emergency_number: genEmerg,
          ambulance_number: genAmb,
        },
        locations: this.memoryLocations
          .filter((l) => !l.is_general_fallback)
          .map((loc) => ({
            ...loc,
            effective_emergency_number: loc.emergency_number || genEmerg,
            effective_ambulance_number: loc.ambulance_number || genAmb,
            uses_general_fallback: !loc.emergency_number && !loc.ambulance_number,
          })),
      };
    }

    await this.ensureDefaultLocationsSeeded();
    const rows = await this.prisma.serviceLocation.findMany({
      orderBy: [{ is_general_fallback: 'desc' }, { state: 'asc' }],
    });
    const generalRow = rows.find((r) => r.is_general_fallback || r.state === '__GENERAL_DEFAULT__');
    const genEmerg = generalRow?.emergency_number || '112';
    const genAmb = generalRow?.ambulance_number || '112';

    return {
      general_emergency: {
        emergency_number: genEmerg,
        ambulance_number: genAmb,
      },
      locations: rows
        .filter((r) => !r.is_general_fallback && r.state !== '__GENERAL_DEFAULT__')
        .map((loc) => ({
          id: loc.id,
          state: loc.state,
          cities: Array.isArray(loc.cities) ? loc.cities : [],
          is_active: loc.is_active,
          emergency_number: loc.emergency_number,
          ambulance_number: loc.ambulance_number,
          effective_emergency_number: loc.emergency_number || genEmerg,
          effective_ambulance_number: loc.ambulance_number || genAmb,
          uses_general_fallback: !loc.emergency_number && !loc.ambulance_number,
          updated_at: loc.updated_at,
        })),
    };
  }

  async createServiceLocation(
    adminUserId: string,
    body: {
      state: string;
      cities?: string[] | string;
      is_active?: boolean;
      emergency_number?: string;
      ambulance_number?: string;
    },
  ) {
    const stateName = body?.state?.trim();
    if (!stateName || stateName === '__GENERAL_DEFAULT__') {
      throw new BadRequestException('A valid state or region name is required.');
    }
    const cityList = Array.isArray(body.cities)
      ? body.cities.map((c) => String(c).trim()).filter(Boolean)
      : typeof body.cities === 'string'
      ? body.cities
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
      : [stateName];

    const emergNum = body.emergency_number?.trim() || null;
    const ambNum = body.ambulance_number?.trim() || null;
    const isActive = body.is_active ?? true;

    if (!this.prisma.isConnected) {
      const created = {
        id: `loc-${Date.now()}`,
        state: stateName,
        cities: cityList,
        is_active: isActive,
        emergency_number: emergNum,
        ambulance_number: ambNum,
        is_general_fallback: false,
      };
      this.memoryLocations.push(created);
      return { success: true, location: created };
    }

    const existing = await this.prisma.serviceLocation.findUnique({ where: { state: stateName } });
    if (existing) {
      throw new ConflictException(`Location for state ${stateName} already exists.`);
    }

    const created = await this.prisma.serviceLocation.create({
      data: {
        state: stateName,
        cities: cityList,
        is_active: isActive,
        emergency_number: emergNum,
        ambulance_number: ambNum,
        is_general_fallback: false,
      },
    });

    await this.prisma.auditLog
      .create({
        data: {
          user_id: adminUserId,
          action: 'ADMIN_LOCATION_CREATED',
          target_record: `LOCATION:${created.state}`,
        },
      })
      .catch(() => undefined);

    return { success: true, location: created };
  }

  async updateGeneralEmergencyLines(
    adminUserId: string,
    body: { emergency_number: string; ambulance_number: string },
  ) {
    const emergencyNumber = body?.emergency_number?.trim();
    const ambulanceNumber = body?.ambulance_number?.trim();
    if (!emergencyNumber || !ambulanceNumber) {
      throw new BadRequestException('Both general emergency and ambulance numbers are required.');
    }

    if (!this.prisma.isConnected) {
      const entry = this.memoryLocations.find((l) => l.is_general_fallback);
      if (entry) {
        entry.emergency_number = emergencyNumber;
        entry.ambulance_number = ambulanceNumber;
      }
      return {
        success: true,
        general_emergency: {
          emergency_number: emergencyNumber,
          ambulance_number: ambulanceNumber,
        },
      };
    }

    await this.prisma.serviceLocation.upsert({
      where: { state: '__GENERAL_DEFAULT__' },
      update: {
        emergency_number: emergencyNumber,
        ambulance_number: ambulanceNumber,
        is_general_fallback: true,
      },
      create: {
        state: '__GENERAL_DEFAULT__',
        cities: [],
        is_active: true,
        emergency_number: emergencyNumber,
        ambulance_number: ambulanceNumber,
        is_general_fallback: true,
      },
    });

    await this.prisma.auditLog
      .create({
        data: {
          user_id: adminUserId,
          action: 'ADMIN_GENERAL_EMERGENCY_LINES_UPDATED',
          target_record: `EMERGENCY:${emergencyNumber}:AMB:${ambulanceNumber}`,
        },
      })
      .catch(() => undefined);

    return {
      success: true,
      general_emergency: {
        emergency_number: emergencyNumber,
        ambulance_number: ambulanceNumber,
      },
    };
  }

  async updateServiceLocation(
    locationId: string,
    adminUserId: string,
    body: {
      is_active?: boolean;
      cities?: string[] | string;
      emergency_number?: string | null;
      ambulance_number?: string | null;
    },
  ) {
    if (!this.prisma.isConnected) {
      const item = this.memoryLocations.find((l) => l.id === locationId);
      if (!item) throw new NotFoundException(`Location ${locationId} not found.`);
      if (typeof body.is_active === 'boolean') item.is_active = body.is_active;
      if (body.cities !== undefined) {
        item.cities = Array.isArray(body.cities)
          ? body.cities
          : String(body.cities)
              .split(',')
              .map((c) => c.trim())
              .filter(Boolean);
      }
      if (body.emergency_number !== undefined) {
        item.emergency_number = body.emergency_number?.trim() || null;
      }
      if (body.ambulance_number !== undefined) {
        item.ambulance_number = body.ambulance_number?.trim() || null;
      }
      return { success: true, location: item };
    }

    const existing = await this.prisma.serviceLocation.findUnique({ where: { id: locationId } });
    if (!existing) {
      throw new NotFoundException(`Location ${locationId} not found.`);
    }

    const updateData: any = {};
    if (typeof body.is_active === 'boolean') {
      updateData.is_active = body.is_active;
    }
    if (body.cities !== undefined) {
      updateData.cities = Array.isArray(body.cities)
        ? body.cities.map((c) => String(c).trim()).filter(Boolean)
        : String(body.cities)
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean);
    }
    if (body.emergency_number !== undefined) {
      updateData.emergency_number = body.emergency_number?.trim() || null;
    }
    if (body.ambulance_number !== undefined) {
      updateData.ambulance_number = body.ambulance_number?.trim() || null;
    }

    const updated = await this.prisma.serviceLocation.update({
      where: { id: locationId },
      data: updateData,
    });

    await this.prisma.auditLog
      .create({
        data: {
          user_id: adminUserId,
          action:
            typeof body.is_active === 'boolean'
              ? body.is_active
                ? 'ADMIN_LOCATION_ACTIVATED'
                : 'ADMIN_LOCATION_DEACTIVATED'
              : 'ADMIN_LOCATION_UPDATED',
          target_record: `LOCATION:${updated.state}`,
        },
      })
      .catch(() => undefined);

    return { success: true, location: updated };
  }

  /**
   * Admin Support Inbox & Email Response Workflow
   */
  async listSupportTickets(statusFilter = 'ALL', q = '') {
    if (!this.prisma.isConnected) {
      return [];
    }

    const normalizedStatus = (statusFilter || 'ALL').toUpperCase();
    const search = (q || '').trim();

    const where: any = {};
    if (normalizedStatus !== 'ALL') {
      where.status = normalizedStatus;
    }
    if (search) {
      where.OR = [
        { subject: { contains: search, mode: 'insensitive' } },
        { message: { contains: search, mode: 'insensitive' } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { user: { public_id: { contains: search.toUpperCase() } } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
      ];
    }

    return this.prisma.supportTicket.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            public_id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
      take: 100,
    });
  }

  async replySupportTicket(
    ticketId: string,
    adminUserId: string,
    body: { message: string; status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' },
  ) {
    const replyMessage = body?.message?.trim();
    if (!replyMessage) {
      throw new BadRequestException('Support feedback message cannot be empty.');
    }

    const nextStatus = body.status || 'RESOLVED';

    if (!this.prisma.isConnected) {
      return {
        success: true,
        ticket_id: ticketId,
        status: nextStatus,
        admin_reply: replyMessage,
        emailed: false,
      };
    }

    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        user: { select: { id: true, public_id: true, name: true, email: true, role: true } },
      },
    });
    if (!ticket) {
      throw new NotFoundException(`Support ticket ${ticketId} not found.`);
    }

    const updated = await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        admin_reply: replyMessage,
        replied_by_id: adminUserId,
        replied_at: new Date(),
        status: nextStatus,
      },
      include: {
        user: { select: { id: true, public_id: true, name: true, email: true, role: true } },
      },
    });

    if (ticket.user?.email) {
      await this.notifications?.sendSupportTicketReplyEmail({
        email: ticket.user.email,
        name: ticket.user.name || 'Member',
        ticketId: ticket.id,
        subject: ticket.subject,
        originalMessage: ticket.message,
        replyMessage,
        status: nextStatus,
      });
    }

    await this.prisma.auditLog
      .create({
        data: {
          user_id: adminUserId,
          action: 'ADMIN_SUPPORT_TICKET_REPLIED',
          target_record: `SUPPORT_TICKET:${ticket.id}:${nextStatus}`,
        },
      })
      .catch(() => undefined);

    return {
      success: true,
      ticket: updated,
      emailed: Boolean(ticket.user?.email),
      recipient_email: ticket.user?.email || null,
      message: ticket.user?.email
        ? `Response sent to ${ticket.user.email} and ticket marked ${nextStatus}.`
        : `Ticket updated to ${nextStatus} (no email address on user account).`,
    };
  }

  /**
   * Admin Communications & Broadcast Management (Announcements / Alerts / Notifications)
   */
  private memoryAnnouncements: Array<{
    id: string;
    title: string;
    message: string;
    type: string;
    target_audience: string;
    send_email: boolean;
    is_active: boolean;
    created_by_id: string | null;
    delivered_count: number;
    created_at: string;
    updated_at: string;
  }> = [];

  async listCommunications(audienceFilter = 'ALL_FILTER', typeFilter = 'ALL') {
    const audience = (audienceFilter || 'ALL_FILTER').toUpperCase();
    const type = (typeFilter || 'ALL').toUpperCase();

    if (!this.prisma.isConnected) {
      return this.memoryAnnouncements
        .filter((a) => (audience === 'ALL_FILTER' || audience === 'ALL_AUDIENCES' ? true : a.target_audience === audience))
        .filter((a) => (type === 'ALL' ? true : a.type === type))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    const where: any = {};
    if (audience !== 'ALL_FILTER' && audience !== 'ALL_AUDIENCES') {
      where.target_audience = audience;
    }
    if (type !== 'ALL') {
      where.type = type;
    }

    return this.prisma.platformAnnouncement.findMany({
      where,
      orderBy: { created_at: 'desc' },
      take: 100,
    });
  }

  async createCommunication(
    adminUserId: string,
    body: {
      title: string;
      message: string;
      type?: 'ANNOUNCEMENT' | 'ALERT' | 'NOTIFICATION';
      target_audience?: 'ALL' | 'PATIENT' | 'DOCTOR' | 'PARTNER';
      send_email?: boolean;
      is_active?: boolean;
    },
  ) {
    const title = body?.title?.trim();
    const messageText = body?.message?.trim();
    if (!title || !messageText) {
      throw new BadRequestException('Announcement title and message are required.');
    }

    const commType = body.type || 'ANNOUNCEMENT';
    const audience = (body.target_audience || 'ALL').toUpperCase();
    const sendEmail = Boolean(body.send_email);
    const isActive = body.is_active ?? true;

    if (!this.prisma.isConnected) {
      const memCount = Array.from(this.memoryOnboardedUsers.values()).filter((u) => {
        if (audience === 'ALL') return u.role !== 'ADMIN';
        if (audience === 'DOCTOR') return ['DOCTOR', 'THERAPIST', 'LOCUM'].includes(u.role);
        return u.role === audience;
      }).length;

      const created = {
        id: `comm-${Date.now()}`,
        title,
        message: messageText,
        type: commType,
        target_audience: audience,
        send_email: sendEmail,
        is_active: isActive,
        created_by_id: adminUserId || null,
        delivered_count: memCount,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      this.memoryAnnouncements.unshift(created);
      return {
        success: true,
        communication: created,
        delivered_count: memCount,
        emails_sent: 0,
        message: `Broadcast published to ${audience} audience.`,
      };
    }

    const roleCondition: Role[] =
      audience === 'PATIENT'
        ? [Role.PATIENT]
        : audience === 'DOCTOR'
        ? [Role.DOCTOR, Role.THERAPIST, Role.LOCUM]
        : audience === 'PARTNER'
        ? [Role.PARTNER]
        : [Role.PATIENT, Role.DOCTOR, Role.THERAPIST, Role.LOCUM, Role.PARTNER];

    const recipients = await this.prisma.user.findMany({
      where: {
        role: { in: roleCondition },
        is_suspended: false,
      },
      select: { id: true, name: true, email: true },
    });

    const created = await this.prisma.platformAnnouncement.create({
      data: {
        title,
        message: messageText,
        type: commType,
        target_audience: audience,
        send_email: sendEmail,
        is_active: isActive,
        created_by_id: adminUserId,
        delivered_count: recipients.length,
      },
    });

    let emailsSent = 0;
    if (sendEmail && this.notifications) {
      const emailRecipients = recipients.filter((r) => Boolean(r.email));
      for (const recipient of emailRecipients) {
        await this.notifications
          .sendBroadcastEmail({
            email: recipient.email!,
            name: recipient.name || 'Member',
            title,
            message: messageText,
            type: commType,
            announcementId: created.id,
          })
          .then((res) => {
            if (res?.delivered) emailsSent += 1;
          })
          .catch(() => undefined);
      }
    }

    await this.prisma.auditLog
      .create({
        data: {
          user_id: adminUserId,
          action: 'ADMIN_COMMUNICATION_BROADCAST',
          target_record: `${commType}:${audience}:COUNT=${recipients.length}`,
        },
      })
      .catch(() => undefined);

    return {
      success: true,
      communication: created,
      delivered_count: recipients.length,
      emails_sent: emailsSent,
      message: sendEmail
        ? `Published ${commType} to ${recipients.length} account(s) in ${audience} (${emailsSent} email(s) dispatched via Resend).`
        : `Published ${commType} to ${recipients.length} account(s) in ${audience}.`,
    };
  }

  async updateCommunication(
    id: string,
    adminUserId: string,
    body: { is_active?: boolean; title?: string; message?: string },
  ) {
    if (!this.prisma.isConnected) {
      const item = this.memoryAnnouncements.find((c) => c.id === id);
      if (!item) throw new NotFoundException(`Communication ${id} not found.`);
      if (typeof body.is_active === 'boolean') item.is_active = body.is_active;
      if (body.title?.trim()) item.title = body.title.trim();
      if (body.message?.trim()) item.message = body.message.trim();
      item.updated_at = new Date().toISOString();
      return { success: true, communication: item };
    }

    const existing = await this.prisma.platformAnnouncement.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Communication ${id} not found.`);

    const updateData: any = {};
    if (typeof body.is_active === 'boolean') updateData.is_active = body.is_active;
    if (body.title?.trim()) updateData.title = body.title.trim();
    if (body.message?.trim()) updateData.message = body.message.trim();

    const updated = await this.prisma.platformAnnouncement.update({
      where: { id },
      data: updateData,
    });

    await this.prisma.auditLog
      .create({
        data: {
          user_id: adminUserId,
          action: 'ADMIN_COMMUNICATION_UPDATED',
          target_record: `ANNOUNCEMENT:${updated.id}`,
        },
      })
      .catch(() => undefined);

    return { success: true, communication: updated };
  }

  async deleteCommunication(id: string) {
    if (!this.prisma.isConnected) {
      const idx = this.memoryAnnouncements.findIndex((c) => c.id === id);
      if (idx < 0) throw new NotFoundException(`Communication ${id} not found.`);
      this.memoryAnnouncements.splice(idx, 1);
      return { success: true, deleted_id: id };
    }

    const existing = await this.prisma.platformAnnouncement.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Communication ${id} not found.`);

    await this.prisma.platformAnnouncement.delete({ where: { id } });
    return { success: true, deleted_id: id };
  }

  /**
   * Detailed User Profile + Analytics (spendings, consultations, prescriptions, earnings, ratings, partner fulfillment)
   */
  async getUserDetails(userId: string) {
    if (!this.prisma.isConnected) {
      const mem = this.memoryOnboardedUsers.get(userId);
      if (!mem) throw new NotFoundException(`User ${userId} not found.`);
      return {
        user: mem,
        analytics: {
          total_spend_ngn: 0,
          bookings_count: 0,
          completed_consultations_count: 0,
          prescriptions_count: 0,
          total_earnings_ngn: 0,
          accrued_payout_ngn: 0,
          average_rating: null,
          rated_count: 0,
          fulfilled_prescriptions_count: 0,
          lookup_audit_count: 0,
        },
        recent_bookings: [],
        recent_prescriptions: [],
        recent_payments: [],
        recent_audit_logs: [],
      };
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        patient_profile: true,
        doctor_profile: true,
        partner_profile: true,
      },
    });
    if (!user || user.role === Role.ADMIN) {
      throw new NotFoundException(`User ${userId} not found in platform directory.`);
    }

    const isClinician =
      user.role === Role.DOCTOR || user.role === Role.THERAPIST || user.role === Role.LOCUM;
    const isPartner = user.role === Role.PARTNER;

    if (user.role === Role.PATIENT) {
      const bookings = await this.prisma.booking.findMany({
        where: { patient_id: user.id },
        include: {
          doctor: { select: { public_id: true, name: true, role: true } },
          consultation: { include: { prescriptions: true } },
          payments: true,
        },
        orderBy: { created_at: 'desc' },
        take: 25,
      });

      const completedCount = bookings.filter((b) => b.status === BookingStatus.COMPLETED).length;
      const prescriptions = bookings.flatMap((b) =>
        (b.consultation?.prescriptions || []).map((rx) => ({
          id: rx.id,
          created_at: rx.created_at,
          is_fulfilled: rx.is_fulfilled,
          fulfilled_at: rx.fulfilled_at,
          items: rx.items,
          doctor_name: b.doctor?.name || 'Clinician',
        })),
      );
      const payments = bookings.flatMap((b) => b.payments || []);
      const totalSpend = payments
        .filter((p) => p.status === 'SUCCESS')
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);

      return {
        user,
        analytics: {
          total_spend_ngn: totalSpend,
          bookings_count: bookings.length,
          completed_consultations_count: completedCount,
          prescriptions_count: prescriptions.length,
          total_earnings_ngn: 0,
          accrued_payout_ngn: 0,
          average_rating: null,
          rated_count: 0,
          fulfilled_prescriptions_count: 0,
          lookup_audit_count: 0,
        },
        recent_bookings: bookings.slice(0, 10).map((b) => ({
          id: b.id,
          booking_type: b.booking_type,
          status: b.status,
          payment_status: b.payment_status,
          created_at: b.created_at,
          doctor_name: b.doctor?.name || 'Pending / Lobby',
          doctor_public_id: b.doctor?.public_id || null,
          rating: b.consultation?.rating ?? null,
        })),
        recent_prescriptions: prescriptions.slice(0, 10),
        recent_payments: payments.slice(0, 10).map((p) => ({
          id: p.id,
          amount: Number(p.amount || 0),
          status: p.status,
          provider: p.provider,
          provider_reference: p.provider_reference,
          created_at: p.created_at,
        })),
        recent_audit_logs: [],
      };
    }

    if (isClinician) {
      const [bookings, payments] = await Promise.all([
        this.prisma.booking.findMany({
          where: { doctor_id: user.id },
          include: {
            patient: { select: { public_id: true, name: true } },
            consultation: { include: { prescriptions: true } },
          },
          orderBy: { created_at: 'desc' },
          take: 50,
        }),
        this.prisma.payment.findMany({
          where: { doctor_id: user.id, status: 'SUCCESS' },
          orderBy: { created_at: 'desc' },
          take: 50,
        }),
      ]);

      const completedCount = bookings.filter((b) => b.status === BookingStatus.COMPLETED).length;
      const ratings = bookings
        .map((b) => b.consultation?.rating)
        .filter((r): r is number => typeof r === 'number');
      const avgRating =
        ratings.length > 0
          ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 100) / 100
          : null;
      const prescriptions = bookings.flatMap((b) => b.consultation?.prescriptions || []);
      const totalEarnings = payments.reduce((sum, p) => sum + Number(p.doctor_accrued_fee || 0), 0);
      const accruedUnpaid = payments
        .filter((p) => p.payout_cycle_status === 'ACCRUED')
        .reduce((sum, p) => sum + Number(p.doctor_accrued_fee || 0), 0);

      return {
        user,
        analytics: {
          total_spend_ngn: 0,
          bookings_count: bookings.length,
          completed_consultations_count: completedCount,
          prescriptions_count: prescriptions.length,
          total_earnings_ngn: totalEarnings,
          accrued_payout_ngn: accruedUnpaid,
          average_rating: avgRating,
          rated_count: ratings.length,
          fulfilled_prescriptions_count: 0,
          lookup_audit_count: 0,
        },
        recent_bookings: bookings.slice(0, 10).map((b) => ({
          id: b.id,
          booking_type: b.booking_type,
          status: b.status,
          payment_status: b.payment_status,
          created_at: b.created_at,
          patient_name: b.patient?.name || 'Patient',
          patient_public_id: b.patient?.public_id || null,
          rating: b.consultation?.rating ?? null,
        })),
        recent_prescriptions: prescriptions.slice(0, 10),
        recent_payments: payments.slice(0, 10).map((p) => ({
          id: p.id,
          amount: Number(p.doctor_accrued_fee || p.amount || 0),
          status: p.payout_cycle_status,
          provider: p.provider,
          provider_reference: p.provider_reference,
          created_at: p.created_at,
        })),
        recent_audit_logs: [],
      };
    }

    if (isPartner) {
      const audits = await this.prisma.auditLog.findMany({
        where: { user_id: user.id },
        orderBy: { timestamp: 'desc' },
        take: 25,
      });
      const lookupCount = audits.filter((a) => a.action.includes('LOOKUP')).length;
      const fulfilledCount = audits.filter((a) => a.action.includes('FULFILL')).length;

      return {
        user,
        analytics: {
          total_spend_ngn: 0,
          bookings_count: 0,
          completed_consultations_count: 0,
          prescriptions_count: 0,
          total_earnings_ngn: 0,
          accrued_payout_ngn: 0,
          average_rating: null,
          rated_count: 0,
          fulfilled_prescriptions_count: fulfilledCount,
          lookup_audit_count: lookupCount,
        },
        recent_bookings: [],
        recent_prescriptions: [],
        recent_payments: [],
        recent_audit_logs: audits,
      };
    }

    return {
      user,
      analytics: {},
      recent_bookings: [],
      recent_prescriptions: [],
      recent_payments: [],
      recent_audit_logs: [],
    };
  }

  /**
   * Direct email message from Admin to any Patient, Doctor, or Partner
   */
  async sendDirectUserMessage(
    userId: string,
    adminUserId: string,
    body: { subject?: string; message: string },
  ) {
    const messageText = body?.message?.trim();
    if (!messageText) {
      throw new BadRequestException('Message body cannot be empty.');
    }

    let recipientEmail: string | null = null;
    let recipientName = 'Member';
    let publicId = userId;

    if (this.prisma.isConnected) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, public_id: true, name: true, email: true, role: true },
      });
      if (!user) throw new NotFoundException(`User ${userId} not found.`);
      recipientEmail = user.email;
      recipientName = user.name;
      publicId = user.public_id;
    } else {
      const mem = this.memoryOnboardedUsers.get(userId);
      if (!mem) throw new NotFoundException(`User ${userId} not found.`);
      recipientEmail = mem.email || null;
      recipientName = mem.name || 'Member';
      publicId = mem.public_id;
    }

    if (!recipientEmail) {
      throw new BadRequestException(
        `Cannot send email: ${publicId} does not have an email address on record.`,
      );
    }

    const subject = body.subject?.trim() || `Message from Manga Healthcare Operations (${publicId})`;
    await this.notifications?.sendBroadcastEmail({
      email: recipientEmail,
      name: recipientName,
      title: subject,
      message: messageText,
      type: 'NOTIFICATION',
      announcementId: `direct-${publicId}-${Date.now()}`,
    });

    if (this.prisma.isConnected) {
      await this.prisma.auditLog
        .create({
          data: {
            user_id: adminUserId,
            action: 'ADMIN_DIRECT_USER_MESSAGE',
            target_record: `USER:${publicId}`,
          },
        })
        .catch(() => undefined);
    }

    return {
      success: true,
      recipient_email: recipientEmail,
      message: `Message emailed directly to ${recipientName} (${recipientEmail}).`,
    };
  }

  /**
   * Authenticated Admin Self-Service Profile Details & Operational Notification Settings
   */
  private memoryAdminSelfProfiles = new Map<
    string,
    {
      id: string;
      public_id: string;
      name: string;
      email: string | null;
      phone: string;
      gender: string | null;
      rbac_role: string;
      permissions: string[];
      notification_preferences: Record<string, boolean>;
    }
  >();

  private getDefaultAdminNotificationPrefs(rbacRole: string): Record<string, boolean> {
    const role = normalizeAdminRole(rbacRole);
    return {
      emergency_triage_alerts: ['SUPER_ADMIN', 'CLINICAL_DIRECTOR', 'OPS_MANAGER'].includes(role),
      lobby_surge_alerts: ['SUPER_ADMIN', 'OPS_MANAGER', 'CLINICAL_DIRECTOR'].includes(role),
      verification_queue_alerts: ['SUPER_ADMIN', 'CLINICAL_DIRECTOR', 'OPS_MANAGER'].includes(role),
      support_ticket_alerts: ['SUPER_ADMIN', 'SUPPORT_AGENT', 'OPS_MANAGER', 'FINANCE_ADMIN'].includes(role),
      payout_finance_alerts: ['SUPER_ADMIN', 'FINANCE_ADMIN'].includes(role),
      compliance_audit_digests: ['SUPER_ADMIN', 'COMPLIANCE_AUDITOR', 'CLINICAL_DIRECTOR'].includes(role),
    };
  }

  async getMyAdminProfile(userId: string) {
    if (!this.prisma.isConnected) {
      const mem =
        this.memoryAdminSelfProfiles.get(userId) ||
        this.memoryAdminStaff.get(userId) || {
          id: userId,
          public_id: 'ADM-0001',
          name: 'Admin Staff',
          email: 'admin@mangahealthcare.com',
          phone: '+2348000000000',
          gender: null,
          rbac_role: 'SUPER_ADMIN',
          permissions: ADMIN_ROLE_DEFAULT_PERMISSIONS.SUPER_ADMIN,
          notification_preferences: this.getDefaultAdminNotificationPrefs('SUPER_ADMIN'),
        };
      this.memoryAdminSelfProfiles.set(userId, mem);
      return mem;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { admin_profile: true },
    });
    if (!user || user.role !== Role.ADMIN) {
      throw new NotFoundException('Authenticated admin profile not found.');
    }

    const normalizedRole = normalizeAdminRole(user.admin_profile?.rbac_role || 'SUPER_ADMIN');
    const perms =
      Array.isArray(user.admin_profile?.permissions) && user.admin_profile!.permissions.length > 0
        ? user.admin_profile!.permissions
        : ADMIN_ROLE_DEFAULT_PERMISSIONS[normalizedRole] || [];

    const savedPrefs =
      user.admin_profile?.notification_preferences &&
      typeof user.admin_profile.notification_preferences === 'object'
        ? (user.admin_profile.notification_preferences as Record<string, boolean>)
        : {};

    return {
      id: user.id,
      public_id: user.public_id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      gender: user.gender || null,
      rbac_role: normalizedRole,
      permissions: perms,
      is_active: user.admin_profile?.is_active ?? true,
      created_at: user.created_at,
      notification_preferences: {
        ...this.getDefaultAdminNotificationPrefs(normalizedRole),
        ...savedPrefs,
      },
    };
  }

  async updateMyAdminProfile(
    userId: string,
    body: { phone?: string; gender?: string | null },
  ) {
    const nextPhone = body?.phone?.trim();
    const nextGender =
      body?.gender === undefined
        ? undefined
        : body.gender
        ? body.gender.trim().toUpperCase()
        : null;

    if (!nextPhone && nextGender === undefined) {
      throw new BadRequestException('Provide phone number or gender to update.');
    }

    if (!this.prisma.isConnected) {
      const current = await this.getMyAdminProfile(userId);
      if (nextPhone) current.phone = nextPhone;
      if (nextGender !== undefined) current.gender = nextGender;
      this.memoryAdminSelfProfiles.set(userId, current);
      return {
        success: true,
        profile: current,
        message: 'Admin personal details updated.',
      };
    }

    if (nextPhone) {
      const conflict = await this.prisma.user.findFirst({
        where: { phone: nextPhone, id: { not: userId } },
      });
      if (conflict) {
        throw new ConflictException(`Phone number ${nextPhone} is already used by another account.`);
      }
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(nextPhone ? { phone: nextPhone } : {}),
        ...(nextGender !== undefined ? { gender: nextGender } : {}),
      },
    });

    await this.prisma.auditLog
      .create({
        data: {
          user_id: userId,
          action: 'ADMIN_SELF_PROFILE_UPDATED',
          target_record: `ADMIN:${userId}`,
        },
      })
      .catch(() => undefined);

    const profile = await this.getMyAdminProfile(userId);
    return {
      success: true,
      profile,
      message: 'Personal details saved (Phone & Gender updated).',
    };
  }

  async updateMyAdminNotifications(
    userId: string,
    prefs: Record<string, boolean>,
  ) {
    const sanitized: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(prefs || {})) {
      if (typeof v === 'boolean') {
        sanitized[k] = v;
      }
    }

    if (!this.prisma.isConnected) {
      const current = await this.getMyAdminProfile(userId);
      current.notification_preferences = {
        ...current.notification_preferences,
        ...sanitized,
      };
      this.memoryAdminSelfProfiles.set(userId, current);
      return {
        success: true,
        notification_preferences: current.notification_preferences,
        message: 'Notification settings updated.',
      };
    }

    const existing = await this.prisma.adminProfile.findUnique({ where: { user_id: userId } });
    if (!existing) {
      throw new NotFoundException('Admin profile configuration not found.');
    }

    const merged = {
      ...this.getDefaultAdminNotificationPrefs(existing.rbac_role),
      ...((existing.notification_preferences as Record<string, boolean> | null) || {}),
      ...sanitized,
    };

    await this.prisma.adminProfile.update({
      where: { user_id: userId },
      data: { notification_preferences: merged },
    });

    await this.prisma.auditLog
      .create({
        data: {
          user_id: userId,
          action: 'ADMIN_NOTIFICATION_PREFS_UPDATED',
          target_record: `ADMIN:${userId}`,
        },
      })
      .catch(() => undefined);

    return {
      success: true,
      notification_preferences: merged,
      message: 'Operational notification preferences saved.',
    };
  }

  private memoryPlatformPricing = {
    general_consultation_fee: 10000,
    general_followup_fee: 5000,
    mental_health_consultation_fee: 15000,
    mental_health_followup_fee: 7500,
    platform_commission_percent: 20,
  };

  async getPlatformPricingConfig() {
    if (this.prisma.isConnected) {
      const latest = await this.prisma.auditLog
        .findFirst({
          where: { action: 'PLATFORM_PRICING_CONFIG_UPDATED' },
          orderBy: { timestamp: 'desc' },
        })
        .catch(() => null);
      if (latest?.target_record) {
        try {
          const parsed = JSON.parse(latest.target_record);
          return {
            general_consultation_fee:
              Number(parsed.general_consultation_fee) ||
              this.memoryPlatformPricing.general_consultation_fee,
            general_followup_fee:
              parsed.general_followup_fee !== undefined
                ? Number(parsed.general_followup_fee)
                : this.memoryPlatformPricing.general_followup_fee,
            mental_health_consultation_fee:
              Number(parsed.mental_health_consultation_fee) ||
              this.memoryPlatformPricing.mental_health_consultation_fee,
            mental_health_followup_fee:
              parsed.mental_health_followup_fee !== undefined
                ? Number(parsed.mental_health_followup_fee)
                : this.memoryPlatformPricing.mental_health_followup_fee,
            platform_commission_percent:
              parsed.platform_commission_percent !== undefined
                ? Number(parsed.platform_commission_percent)
                : this.memoryPlatformPricing.platform_commission_percent,
            updated_at: latest.timestamp.toISOString(),
          };
        } catch {
          // ignore invalid JSON
        }
      }
    }

    return {
      ...this.memoryPlatformPricing,
      updated_at: new Date().toISOString(),
    };
  }

  async updatePlatformPricingConfig(
    adminUserId: string,
    body: {
      general_consultation_fee?: number;
      general_followup_fee?: number;
      mental_health_consultation_fee?: number;
      mental_health_followup_fee?: number;
      platform_commission_percent?: number;
    },
  ) {
    const current = await this.getPlatformPricingConfig();

    const generalFee = Number(
      body.general_consultation_fee ?? current.general_consultation_fee,
    );
    const generalFollowup = Number(
      body.general_followup_fee ?? current.general_followup_fee,
    );
    const mentalFee = Number(
      body.mental_health_consultation_fee ?? current.mental_health_consultation_fee,
    );
    const mentalFollowup = Number(
      body.mental_health_followup_fee ?? current.mental_health_followup_fee,
    );
    const commission = Number(
      body.platform_commission_percent ?? current.platform_commission_percent,
    );

    if (
      !Number.isFinite(generalFee) ||
      generalFee < 500 ||
      !Number.isFinite(generalFollowup) ||
      generalFollowup < 0 ||
      !Number.isFinite(mentalFee) ||
      mentalFee < 500 ||
      !Number.isFinite(mentalFollowup) ||
      mentalFollowup < 0
    ) {
      throw new BadRequestException(
        'Consultation fees must be at least ₦500 and follow-up fees must be non-negative.',
      );
    }

    if (!Number.isFinite(commission) || commission < 0 || commission > 90) {
      throw new BadRequestException(
        'Platform commission percentage must be between 0% and 90%.',
      );
    }

    const nextConfig = {
      general_consultation_fee: Math.round(generalFee),
      general_followup_fee: Math.round(generalFollowup),
      mental_health_consultation_fee: Math.round(mentalFee),
      mental_health_followup_fee: Math.round(mentalFollowup),
      platform_commission_percent: Math.round(commission * 100) / 100,
    };

    this.memoryPlatformPricing = nextConfig;

    if (this.prisma.isConnected) {
      await this.prisma.auditLog.create({
        data: {
          user_id: adminUserId || '00000000-0000-0000-0000-000000000000',
          action: 'PLATFORM_PRICING_CONFIG_UPDATED',
          target_record: JSON.stringify(nextConfig),
        },
      });
    }

    return {
      success: true,
      pricing_config: {
        ...nextConfig,
        updated_at: new Date().toISOString(),
      },
      message: `Platform pricing updated (General: ₦${nextConfig.general_consultation_fee.toLocaleString()}, Mental Health: ₦${nextConfig.mental_health_consultation_fee.toLocaleString()}, Platform Fee: ${nextConfig.platform_commission_percent}%).`,
    };
  }
}
