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
import { generatePublicId } from '../common/utils/public-id.util';
import * as crypto from 'crypto';

export const ADMIN_ROLE_DEFAULT_PERMISSIONS: Record<string, string[]> = {
  SUPER_ADMIN: [
    'manage_admins',
    'live_ops',
    'verify_providers',
    'compliance',
    'disputes',
    'analytics',
  ],
  CLINICAL_VERIFIER: ['verify_providers', 'live_ops'],
  OPS_DISPATCH: ['live_ops', 'analytics'],
  SUPPORT_AGENT: ['disputes', 'live_ops'],
  COMPLIANCE_AUDITOR: ['compliance', 'analytics'],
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
  ) {}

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

        if (includeAll) {
          const priority: Record<string, number> = {
            PENDING: 0,
            VERIFIED: 1,
            REJECTED: 2,
          };
          return rows.sort((a, b) => {
            const pDiff =
              (priority[a.verification_status] ?? 9) - (priority[b.verification_status] ?? 9);
            if (pDiff !== 0) return pDiff;
            return (
              new Date(b.user?.created_at || 0).getTime() -
              new Date(a.user?.created_at || 0).getTime()
            );
          });
        }
        return rows;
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
    const queue = await this.queueService.getQueueStatus();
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
        queue.items.length === 0
          ? this.prisma.booking.findMany({
              where: { status: BookingStatus.IN_QUEUE },
              include: {
                patient: { select: { id: true, public_id: true, name: true, phone: true } },
              },
              orderBy: { created_at: 'asc' },
              take: 50,
            })
          : Promise.resolve([]),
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

      if (queue.items.length === 0 && inQueueBookings.length > 0) {
        queue.items = inQueueBookings.map((b, idx) => ({
          booking_id: b.id,
          patient_id: b.patient?.public_id || b.patient_id,
          patient_name: b.patient?.name || 'Patient',
          patient_phone: b.patient?.phone || '',
          chief_complaint: 'Instant Consultation Queue',
          enqueued_at: b.created_at.toISOString(),
          priority: 1,
          current_position: idx + 1,
        }));
        queue.queue_length = queue.items.length;
        queue.estimated_wait_minutes = queue.items.length * 4;
        queue.is_surge = queue.items.length > 3 || queue.estimated_wait_minutes > 7;
      }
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

    const updated =
      body.action === 'REFUND'
        ? await this.prisma.booking.update({
            where: { id: bookingId },
            data: { status: BookingStatus.CANCELLED, payment_status: PaymentStatus.REFUNDED },
          })
        : await this.prisma.booking.update({
            where: { id: bookingId },
            data: {
              doctor_id: body.new_doctor_id || booking.doctor_id,
              status: BookingStatus.CONFIRMED,
            },
          });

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
        return await this.prisma.partnerProfile.findMany({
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
      return staff.map((u) => ({
        id: u.id,
        public_id: u.public_id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        rbac_role: u.admin_profile?.rbac_role || 'SUPER_ADMIN',
        permissions: u.admin_profile?.permissions || ADMIN_ROLE_DEFAULT_PERMISSIONS.SUPER_ADMIN,
        is_active: u.admin_profile?.is_active ?? true,
        created_at: u.created_at,
      }));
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
    const rbacRole = body.rbac_role?.trim() || 'OPS_DISPATCH';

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
    if (!ADMIN_ROLE_DEFAULT_PERMISSIONS[rbacRole]) {
      throw new BadRequestException(
        `Invalid RBAC role "${rbacRole}". Allowed roles: ${Object.keys(ADMIN_ROLE_DEFAULT_PERMISSIONS).join(', ')}.`,
      );
    }

    const permissions =
      Array.isArray(body.permissions) && body.permissions.length > 0
        ? body.permissions
        : ADMIN_ROLE_DEFAULT_PERMISSIONS[rbacRole];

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
        if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
        if (q && !`${u.name} ${u.public_id} ${u.email || ''}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      });
      return { page, limit, total: items.length, items: items.slice(skip, skip + limit) };
    }

    const where: any = {};
    if (roleFilter === 'CLINICIANS') {
      where.role = { in: [Role.DOCTOR, Role.THERAPIST, Role.LOCUM] };
    } else if (roleFilter !== 'ALL' && Role[roleFilter as keyof typeof Role]) {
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
}
