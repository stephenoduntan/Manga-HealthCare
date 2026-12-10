import { Injectable, Logger, Optional } from '@nestjs/common';
import { BookingStatus, Role, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';

export interface QueueEntry {
  booking_id: string;
  patient_id: string;
  patient_name: string;
  patient_phone: string;
  chief_complaint: string;
  enqueued_at: string;
  priority: number;
}

export interface SurgeAlert {
  id: string;
  triggered_at: string;
  queue_depth: number;
  estimated_wait_minutes: number;
  message: string;
  status: 'ACTIVE' | 'RESOLVED';
}

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);
  private readonly QUEUE_KEY = 'lobby:doctor_now';
  private activeSurgeAlert: SurgeAlert | null = null;
  private surgeHistory: SurgeAlert[] = [];

  constructor(
    private redis: RedisService,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  /**
   * Enqueues patient for "Talk to Doctor Now" instant lobby
   */
  async enqueuePatient(
    bookingId: string,
    patientId: string,
    patientName: string,
    patientPhone: string,
    chiefComplaint: string,
  ) {
    const entry: QueueEntry = {
      booking_id: bookingId,
      patient_id: patientId,
      patient_name: patientName,
      patient_phone: patientPhone,
      chief_complaint: chiefComplaint,
      enqueued_at: new Date().toISOString(),
      priority: 1,
    };

    const newLength = await this.redis.pushQueue(this.QUEUE_KEY, entry);
    const position = newLength;
    const estimatedWaitMinutes = position * 4; // Average 4 mins per consultation slot

    this.logger.log(
      `[LOBBY QUEUE] Patient ${patientName} (${patientId}) joined queue at position #${position}. Est wait: ${estimatedWaitMinutes}m`,
    );

    // PRD Rule: Trigger LOCUM_SURGE_ALERT if wait exceeds 7 minutes or queue depth spikes (>3)
    if (estimatedWaitMinutes > 7 || newLength > 3) {
      this.triggerSurgeAlert(newLength, estimatedWaitMinutes);
    }

    return {
      queue_position: position,
      estimated_wait_minutes: estimatedWaitMinutes,
      is_surge_active: !!this.activeSurgeAlert,
    };
  }

  /**
   * Trigger Locum Surge Alert
   */
  private triggerSurgeAlert(depth: number, waitMinutes: number) {
    const alert: SurgeAlert = {
      id: `surge_${Date.now()}`,
      triggered_at: new Date().toISOString(),
      queue_depth: depth,
      estimated_wait_minutes: waitMinutes,
      message: `LOCUM_SURGE_ALERT: Lobby queue exceeds safe threshold (Queue Depth: ${depth}, Estimated Wait: ${waitMinutes} mins > 7 mins limit). Urgent: Deploy on-demand locum doctors.`,
      status: 'ACTIVE',
    };

    this.activeSurgeAlert = alert;
    this.surgeHistory.unshift(alert);

    this.logger.error(`[LOCUM_SURGE_ALERT] ${alert.message}`);
  }

  /**
   * Doctor claims next patient from the lobby queue
   */
  async claimNextPatient(): Promise<QueueEntry | null> {
    const nextPatient = await this.redis.popQueue(this.QUEUE_KEY);
    if (!nextPatient) {
      return null;
    }

    const remaining = await this.redis.getQueueLength(this.QUEUE_KEY);
    const remainingWait = remaining * 4;

    if (remaining <= 2 && remainingWait <= 7 && this.activeSurgeAlert) {
      this.activeSurgeAlert.status = 'RESOLVED';
      this.logger.log('[SURGE RESOLVED] Lobby queue normalized below surge threshold.');
      this.activeSurgeAlert = null;
    }

    return nextPatient;
  }

  private buildQueueMetrics(
    rawItems: Array<{
      booking_id: string;
      patient_id: string;
      patient_name: string;
      patient_phone: string;
      chief_complaint: string;
      enqueued_at: string;
      priority: number;
    }>,
    onlineCliniciansCount?: number,
  ) {
    const length = rawItems.length;
    const nowMs = Date.now();
    const waitSamples = rawItems
      .map((item) => {
        const ts = item?.enqueued_at ? new Date(item.enqueued_at).getTime() : NaN;
        return Number.isFinite(ts) ? Math.max(0, Math.round((nowMs - ts) / 1000)) : null;
      })
      .filter((v): v is number => v !== null);
    const averageWaitSeconds =
      waitSamples.length > 0
        ? Math.round(waitSamples.reduce((sum, s) => sum + s, 0) / waitSamples.length)
        : 0;
    const estimatedWaitMinutes =
      length === 0 ? 0 : Math.max(Math.round(averageWaitSeconds / 60), length * 4);

    return {
      queue_length: length,
      estimated_wait_minutes: estimatedWaitMinutes,
      average_wait_seconds: averageWaitSeconds,
      ...(typeof onlineCliniciansCount === 'number'
        ? { online_clinicians_count: onlineCliniciansCount }
        : {}),
      is_surge: length > 3 || estimatedWaitMinutes > 7,
      active_surge_alert: this.activeSurgeAlert,
      items: rawItems.map((item, index) => ({
        ...item,
        current_position: index + 1,
      })),
      server_timestamp: new Date().toISOString(),
    };
  }

  /**
   * Current queue status (exact liveOps computation shared with Admin Dashboard)
   */
  async getQueueStatus() {
    if (this.prisma?.isConnected) {
      try {
        const [inQueueBookings, onlineCliniciansCount] = await Promise.all([
          this.prisma.booking.findMany({
            where: {
              status: BookingStatus.IN_QUEUE,
              patient: { role: Role.PATIENT },
            },
            include: {
              patient: { select: { id: true, public_id: true, name: true, phone: true } },
            },
            orderBy: { created_at: 'asc' },
          }),
          this.prisma.doctorProfile.count({
            where: {
              is_online: true,
              verification_status: VerificationStatus.VERIFIED,
            },
          }),
        ]);

        const mapped = inQueueBookings.map((b) => ({
          booking_id: b.id,
          patient_id: b.patient?.public_id || b.patient_id,
          patient_name: b.patient?.name || 'Patient',
          patient_phone: b.patient?.phone || '',
          chief_complaint: 'Instant Consultation Queue',
          enqueued_at: b.created_at.toISOString(),
          priority: 1,
        }));

        return this.buildQueueMetrics(mapped, onlineCliniciansCount);
      } catch (err: any) {
        this.logger.warn(`Queue DB query fallback to Redis: ${err?.message}`);
      }
    }

    const items = await this.redis.getQueue(this.QUEUE_KEY);
    return this.buildQueueMetrics(items);
  }

  /**
   * Remove specific booking if cancelled
   */
  async removePatient(bookingId: string): Promise<boolean> {
    return this.redis.removeFromQueue(this.QUEUE_KEY, 'booking_id', bookingId);
  }

  /**
   * Admin Surge Alerts query
   */
  getSurgeAlerts() {
    return {
      active_surge: this.activeSurgeAlert,
      history: this.surgeHistory,
    };
  }
}
