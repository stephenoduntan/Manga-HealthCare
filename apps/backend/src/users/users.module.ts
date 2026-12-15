import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Injectable,
  Logger,
  Module,
  Optional,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.module';
import { parseDeviceSessionMetadata } from '../common/utils/device.util';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import {
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import * as crypto from 'crypto';

export interface PatientNotificationPreferences {
  email_consultation_reminders: boolean;
  push_consultation_reminders: boolean;
  email_prescriptions_labs: boolean;
  push_prescriptions_labs: boolean;
  email_queue_alerts: boolean;
  push_queue_alerts: boolean;
  email_announcements: boolean;
  push_announcements: boolean;
}

const DEFAULT_NOTIFICATION_PREFS: PatientNotificationPreferences = {
  email_consultation_reminders: true,
  push_consultation_reminders: true,
  email_prescriptions_labs: true,
  push_prescriptions_labs: true,
  email_queue_alerts: true,
  push_queue_alerts: true,
  email_announcements: true,
  push_announcements: false,
};

export class UpdatePreferencesDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  location_state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  location_city?: string;

  @IsOptional()
  @IsIn(['LIGHT', 'DARK'])
  theme_preference?: 'LIGHT' | 'DARK';

  @IsOptional()
  @IsObject()
  notification_preferences?: Partial<PatientNotificationPreferences>;
}

export class DeactivateAccountDto {
  @IsBoolean()
  confirm!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  reason?: string;
}

export class ConfirmDeleteAccountDto {
  @IsString()
  @MinLength(6)
  @MaxLength(8)
  otp!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(40)
  confirmation_phrase!: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  reason?: string;
}

export class CreateSupportTicketDto {
  @IsOptional()
  @IsIn(['GENERAL', 'BILLING', 'CLINICAL', 'TECHNICAL'])
  category?: 'GENERAL' | 'BILLING' | 'CLINICAL' | 'TECHNICAL';

  @IsString()
  @MinLength(3)
  @MaxLength(140)
  subject!: string;

  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  message!: string;
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  private memoryPrefs = new Map<string, UpdatePreferencesDto>();
  private memoryNotificationPrefs = new Map<string, PatientNotificationPreferences>();
  private memoryTickets = new Map<string, any>();
  private memoryDeleteOtps = new Map<
    string,
    { otp: string; expiresAt: number; attempts: number }
  >();
  private memoryRevokedOtherAt = new Map<string, string>();
  private memoryDeviceSessions = new Map<
    string,
    Map<
      string,
      {
        id: string;
        device_label: string;
        browser: string;
        os: string;
        last_active_at: string;
        revoked?: boolean;
      }
    >
  >();

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly notifications?: NotificationsService,
  ) {}

  private normalizeNotificationPrefs(
    incoming?: Partial<PatientNotificationPreferences> | null,
    base: PatientNotificationPreferences = DEFAULT_NOTIFICATION_PREFS,
  ): PatientNotificationPreferences {
    return {
      email_consultation_reminders:
        typeof incoming?.email_consultation_reminders === 'boolean'
          ? incoming.email_consultation_reminders
          : base.email_consultation_reminders,
      push_consultation_reminders:
        typeof incoming?.push_consultation_reminders === 'boolean'
          ? incoming.push_consultation_reminders
          : base.push_consultation_reminders,
      email_prescriptions_labs:
        typeof incoming?.email_prescriptions_labs === 'boolean'
          ? incoming.email_prescriptions_labs
          : base.email_prescriptions_labs,
      push_prescriptions_labs:
        typeof incoming?.push_prescriptions_labs === 'boolean'
          ? incoming.push_prescriptions_labs
          : base.push_prescriptions_labs,
      email_queue_alerts:
        typeof incoming?.email_queue_alerts === 'boolean'
          ? incoming.email_queue_alerts
          : base.email_queue_alerts,
      push_queue_alerts:
        typeof incoming?.push_queue_alerts === 'boolean'
          ? incoming.push_queue_alerts
          : base.push_queue_alerts,
      email_announcements:
        typeof incoming?.email_announcements === 'boolean'
          ? incoming.email_announcements
          : base.email_announcements,
      push_announcements:
        typeof incoming?.push_announcements === 'boolean'
          ? incoming.push_announcements
          : base.push_announcements,
    };
  }

  async getPreferences(userId: string) {
    let basePrefs = this.memoryNotificationPrefs.get(userId) || DEFAULT_NOTIFICATION_PREFS;
    let locationState = this.memoryPrefs.get(userId)?.location_state || 'Lagos';
    let locationCity = this.memoryPrefs.get(userId)?.location_city || 'Lagos';
    let themePreference = this.memoryPrefs.get(userId)?.theme_preference || 'LIGHT';

    if (this.prisma.isConnected) {
      const [userRow, latestPrefAudit] = await Promise.all([
        this.prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            public_id: true,
            location_state: true,
            location_city: true,
            theme_preference: true,
          },
        }),
        this.prisma.auditLog
          .findFirst({
            where: { user_id: userId, action: 'PATIENT_NOTIFICATION_PREFS_UPDATED' },
            orderBy: { timestamp: 'desc' },
          })
          .catch(() => null),
      ]);

      if (userRow) {
        locationState = userRow.location_state || locationState;
        locationCity = userRow.location_city || locationCity;
        themePreference = (userRow.theme_preference as 'LIGHT' | 'DARK') || themePreference;
      }

      if (latestPrefAudit?.target_record) {
        try {
          const parsed = JSON.parse(latestPrefAudit.target_record);
          basePrefs = this.normalizeNotificationPrefs(parsed, DEFAULT_NOTIFICATION_PREFS);
          this.memoryNotificationPrefs.set(userId, basePrefs);
        } catch {
          // ignore malformed log
        }
      }
    }

    return {
      location_state: locationState,
      location_city: locationCity,
      theme_preference: themePreference,
      notification_preferences: basePrefs,
    };
  }

  async updatePreferences(userId: string, dto: UpdatePreferencesDto) {
    const cleanState = dto.location_state?.trim();
    const cleanCity = dto.location_city?.trim();
    const theme = dto.theme_preference;
    let nextNotifPrefs: PatientNotificationPreferences | undefined;

    if (dto.notification_preferences) {
      const current = await this.getPreferences(userId);
      nextNotifPrefs = this.normalizeNotificationPrefs(
        dto.notification_preferences,
        current.notification_preferences,
      );
      this.memoryNotificationPrefs.set(userId, nextNotifPrefs);
    }

    if (this.prisma.isConnected) {
      try {
        const updated = await this.prisma.user.update({
          where: { id: userId },
          data: {
            ...(cleanState ? { location_state: cleanState } : {}),
            ...(cleanCity ? { location_city: cleanCity } : {}),
            ...(theme ? { theme_preference: theme } : {}),
          },
          select: {
            id: true,
            public_id: true,
            location_state: true,
            location_city: true,
            theme_preference: true,
          },
        });

        if (nextNotifPrefs) {
          await this.prisma.auditLog
            .create({
              data: {
                user_id: userId,
                action: 'PATIENT_NOTIFICATION_PREFS_UPDATED',
                target_record: JSON.stringify(nextNotifPrefs),
              },
            })
            .catch(() => undefined);
        }

        const currentNotif =
          nextNotifPrefs || (await this.getPreferences(userId)).notification_preferences;
        return {
          success: true,
          preferences: {
            ...updated,
            notification_preferences: currentNotif,
          },
        };
      } catch (err: any) {
        this.logger.warn(`Failed updating preferences in DB: ${err?.message}`);
      }
    }

    const prev = this.memoryPrefs.get(userId) || {};
    const next = {
      location_state: cleanState || prev.location_state || 'Lagos',
      location_city: cleanCity || prev.location_city || 'Lagos',
      theme_preference: theme || prev.theme_preference || 'LIGHT',
      notification_preferences:
        nextNotifPrefs || this.memoryNotificationPrefs.get(userId) || DEFAULT_NOTIFICATION_PREFS,
    };
    this.memoryPrefs.set(userId, next);
    return { success: true, preferences: next };
  }

  async listActiveLocations() {
    const FALLBACK_GENERAL = {
      emergency_number: '112',
      ambulance_number: '767',
    };
    const FALLBACK_LOCATIONS = [
      {
        id: 'default-lagos',
        state: 'Lagos',
        cities: ['Lagos', 'Ikeja', 'Lekki', 'Victoria Island', 'Yaba', 'Surulere'],
        is_active: true,
        emergency_number: '112',
        ambulance_number: '767',
        effective_emergency_number: '112',
        effective_ambulance_number: '767',
        uses_general_fallback: false,
      },
      {
        id: 'default-abuja',
        state: 'FCT Abuja',
        cities: ['Abuja', 'Garki', 'Wuse', 'Maitama', 'Gwarinpa'],
        is_active: true,
        emergency_number: '112',
        ambulance_number: '112',
        effective_emergency_number: '112',
        effective_ambulance_number: '112',
        uses_general_fallback: false,
      },
      {
        id: 'default-rivers',
        state: 'Rivers',
        cities: ['Port Harcourt', 'Obio-Akpor'],
        is_active: true,
        emergency_number: null,
        ambulance_number: null,
        effective_emergency_number: '112',
        effective_ambulance_number: '767',
        uses_general_fallback: true,
      },
    ];

    if (!this.prisma.isConnected) {
      return { general_emergency: FALLBACK_GENERAL, locations: FALLBACK_LOCATIONS };
    }

    try {
      const rows = await this.prisma.serviceLocation.findMany({
        orderBy: [{ is_general_fallback: 'desc' }, { state: 'asc' }],
      });
      const generalRow = rows.find(
        (r) => r.is_general_fallback || r.state === '__GENERAL_DEFAULT__',
      );
      const genEmerg = generalRow?.emergency_number || '112';
      const genAmb = generalRow?.ambulance_number || '767';
      const activeLocations = rows
        .filter((r) => r.is_active && !r.is_general_fallback && r.state !== '__GENERAL_DEFAULT__')
        .map((loc) => ({
          id: loc.id,
          state: loc.state,
          cities: Array.isArray(loc.cities) ? (loc.cities as string[]) : [],
          is_active: loc.is_active,
          emergency_number: loc.emergency_number,
          ambulance_number: loc.ambulance_number,
          effective_emergency_number: loc.emergency_number || genEmerg,
          effective_ambulance_number: loc.ambulance_number || genAmb,
          uses_general_fallback: !loc.emergency_number && !loc.ambulance_number,
        }));

      if (activeLocations.length === 0) {
        return {
          general_emergency: { emergency_number: genEmerg, ambulance_number: genAmb },
          locations: FALLBACK_LOCATIONS,
        };
      }

      return {
        general_emergency: { emergency_number: genEmerg, ambulance_number: genAmb },
        locations: activeLocations,
      };
    } catch (err: any) {
      this.logger.warn(`Failed loading active service locations: ${err?.message}`);
      return { general_emergency: FALLBACK_GENERAL, locations: FALLBACK_LOCATIONS };
    }
  }

  async listActiveAnnouncementsForUser(user: AuthenticatedUser) {
    if (!this.prisma.isConnected) {
      return [];
    }
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    try {
      return await this.prisma.platformAnnouncement.findMany({
        where: {
          is_active: true,
          target_audience: { in: ['ALL', user.role] },
          created_at: { gte: thirtyDaysAgo },
        },
        orderBy: { created_at: 'desc' },
        take: 30,
      });
    } catch {
      return [];
    }
  }

  async listUserNotifications(user: AuthenticatedUser) {
    const retentionDays = 30;
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
    if (!this.prisma.isConnected) {
      return { retention_days: retentionDays, total: 0, items: [] };
    }

    // Automatically purge persisted notification events older than 30 days from user's account
    await this.prisma.auditLog
      .deleteMany({
        where: {
          user_id: user.id,
          action: 'USER_NOTIFICATION_EVENT',
          timestamp: { lt: cutoff },
        },
      })
      .catch(() => undefined);

    const isDoctorRole =
      user.role === Role.DOCTOR ||
      user.role === Role.THERAPIST ||
      user.role === Role.LOCUM;

    const [announcements, notificationEvents, bookings, doctorProfile, partnerProfile] =
      await Promise.all([
        this.prisma.platformAnnouncement
          .findMany({
            where: {
              is_active: true,
              target_audience: { in: ['ALL', user.role] },
              created_at: { gte: cutoff },
            },
            orderBy: { created_at: 'desc' },
            take: 30,
          })
          .catch(() => []),
        this.prisma.auditLog
          .findMany({
            where: {
              user_id: user.id,
              action: 'USER_NOTIFICATION_EVENT',
              timestamp: { gte: cutoff },
            },
            orderBy: { timestamp: 'desc' },
            take: 80,
          })
          .catch(() => []),
        user.role === Role.PATIENT || isDoctorRole
          ? this.prisma.booking
              .findMany({
                where: {
                  ...(isDoctorRole ? { doctor_id: user.id } : { patient_id: user.id }),
                  OR: [
                    { created_at: { gte: cutoff } },
                    { slot: { start_time: { gte: cutoff } } },
                  ],
                },
                include: {
                  patient: { select: { name: true, public_id: true } },
                  doctor: { select: { name: true, public_id: true } },
                  slot: true,
                  consultation: { select: { id: true, notes: true } },
                },
                orderBy: { created_at: 'desc' },
                take: 40,
              })
              .catch(() => [])
          : Promise.resolve([]),
        isDoctorRole
          ? this.prisma.doctorProfile
              .findUnique({ where: { user_id: user.id } })
              .catch(() => null)
          : Promise.resolve(null),
        user.role === Role.PARTNER
          ? this.prisma.partnerProfile
              .findUnique({ where: { user_id: user.id } })
              .catch(() => null)
          : Promise.resolve(null),
      ]);

    const feed: Array<{
      id: string;
      category: 'ALERT' | 'ANNOUNCEMENT' | 'NOTIFICATION' | 'REMINDER';
      title: string;
      message: string;
      timestamp: string;
      href?: string;
      ctaLabel?: string;
      bookingId?: string;
    }> = [];

    for (const a of announcements) {
      const rawType = String(a?.type || 'ANNOUNCEMENT').toUpperCase();
      const category =
        rawType === 'ALERT'
          ? 'ALERT'
          : rawType === 'NOTIFICATION'
          ? 'NOTIFICATION'
          : 'ANNOUNCEMENT';
      feed.push({
        id: `ann-${a.id}`,
        category,
        title: a.title || 'Platform Notice',
        message: a.message || '',
        timestamp: a.created_at.toISOString(),
      });
    }

    for (const evt of notificationEvents) {
      try {
        const parsed = JSON.parse(evt.target_record);
        const bookingId = parsed.bookingId ? String(parsed.bookingId) : undefined;
        let href = parsed.href ? String(parsed.href) : undefined;
        let ctaLabel = parsed.ctaLabel ? String(parsed.ctaLabel) : undefined;
        if (bookingId) {
          href = isDoctorRole
            ? `/consultations?booking=${encodeURIComponent(bookingId)}`
            : `/book?booking=${encodeURIComponent(bookingId)}`;
          ctaLabel = 'View Appointment';
        }
        feed.push({
          id: `evt-${evt.id}`,
          category:
            parsed.category === 'ALERT' ||
            parsed.category === 'REMINDER' ||
            parsed.category === 'NOTIFICATION'
              ? parsed.category
              : 'NOTIFICATION',
          title: String(parsed.title || 'Notification'),
          message: String(parsed.message || ''),
          timestamp: (parsed.timestamp && String(parsed.timestamp)) || evt.timestamp.toISOString(),
          ...(href ? { href } : {}),
          ...(ctaLabel ? { ctaLabel } : {}),
          ...(bookingId ? { bookingId } : {}),
        });
      } catch {
        // skip malformed
      }
    }

    for (const b of bookings as any[]) {
      const notes = b?.consultation?.notes && typeof b.consultation.notes === 'object' ? b.consultation.notes : null;
      const isNoAttendance = notes?.attendance_outcome === 'NO_ATTENDANCE';
      const displayStatus = isNoAttendance ? 'NO ATTENDANCE' : b.status;
      const targetHref = isDoctorRole
        ? `/consultations?booking=${encodeURIComponent(b.id)}`
        : `/book?booking=${encodeURIComponent(b.id)}`;
      const schedLabel = b.slot?.start_time
        ? new Date(b.slot.start_time).toLocaleString('en-NG', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })
        : new Date(b.created_at).toLocaleString('en-NG', {
            dateStyle: 'medium',
            timeStyle: 'short',
          });

      feed.push({
        id: `bkg-${b.id}`,
        category: 'REMINDER',
        title: isDoctorRole
          ? `Consultation (${displayStatus})`
          : `Appointment (${displayStatus})`,
        message: isDoctorRole
          ? `${b.patient?.name || 'Patient'} (${b.patient?.public_id || 'PAT'}) • ${b.booking_type} • ${schedLabel}`
          : b.doctor
          ? `Clinician: ${b.doctor.name} (${b.doctor.public_id || 'DOC'}) • ${schedLabel}`
          : `Instant Lobby Queue • ${schedLabel}`,
        timestamp: (b.slot?.start_time || b.created_at).toISOString(),
        href: targetHref,
        ctaLabel: 'View Appointment',
        bookingId: b.id,
      });
    }

    if (doctorProfile) {
      const verStatus = doctorProfile.verification_status;
      feed.push({
        id: `doc-ver-${doctorProfile.id}-${verStatus}`,
        category: verStatus === 'REJECTED' ? 'ALERT' : 'NOTIFICATION',
        title:
          verStatus === 'VERIFIED'
            ? 'Clinician Credentials Verified'
            : verStatus === 'REJECTED'
            ? 'Clinician Verification Requires Action'
            : 'Clinician Verification Pending Admin Vetting',
        message:
          verStatus === 'VERIFIED'
            ? 'Your regulatory license and profile are verified for live patient care.'
            : verStatus === 'REJECTED'
            ? doctorProfile.rejection_reason ||
              'Operations requested updates to your submitted credentials.'
            : doctorProfile.profile_completed
            ? 'Your credentials are under Admin clinical review.'
            : 'Complete your onboarding profile to submit for Admin vetting.',
        timestamp: new Date().toISOString(),
        href: verStatus === 'VERIFIED' ? '/profile' : '/onboarding',
        ctaLabel: verStatus === 'VERIFIED' ? 'View Profile' : 'Review Onboarding',
      });
    }

    if (partnerProfile && partnerProfile.updated_at >= cutoff) {
      const verStatus = partnerProfile.verification_status;
      feed.push({
        id: `partner-ver-${partnerProfile.id}-${verStatus}`,
        category: verStatus === 'REJECTED' ? 'ALERT' : 'NOTIFICATION',
        title:
          verStatus === 'VERIFIED'
            ? 'Facility Accreditation Approved'
            : verStatus === 'REJECTED'
            ? 'Facility Accreditation Requires Attention'
            : 'Facility Accreditation Pending Vetting',
        message:
          verStatus === 'VERIFIED'
            ? `${partnerProfile.facility_name} is verified for Patient ID lookup & fulfillment.`
            : verStatus === 'REJECTED'
            ? partnerProfile.rejection_reason ||
              'Please review and re-upload your facility license.'
            : partnerProfile.profile_completed
            ? 'Your facility submission is under Admin Ops review.'
            : 'Complete your facility onboarding sections to submit for verification.',
        timestamp: partnerProfile.updated_at.toISOString(),
        href: verStatus === 'VERIFIED' ? '/profile' : '/onboarding',
        ctaLabel: verStatus === 'VERIFIED' ? 'View Profile' : 'Review Onboarding',
      });
    }

    const cutoffMs = cutoff.getTime();
    const sorted = feed
      .filter((item) => {
        const ts = new Date(item.timestamp).getTime();
        return Number.isFinite(ts) && ts >= cutoffMs;
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return {
      retention_days: retentionDays,
      total: sorted.length,
      items: sorted,
    };
  }

  async getDeviceSessions(userId: string, userAgent = '', deviceId = '') {
    const current = parseDeviceSessionMetadata(userAgent, deviceId);
    const activeDeviceId = current.id;
    const nowIso = new Date().toISOString();

    let lastRevokedAllAt: string | null = this.memoryRevokedOtherAt.get(userId) || null;
    const devicesMap = new Map<
      string,
      {
        id: string;
        device_label: string;
        browser: string;
        os: string;
        last_active_at: string;
        revoked?: boolean;
      }
    >();

    // Record/refresh current active device in memory map
    let userMemMap = this.memoryDeviceSessions.get(userId);
    if (!userMemMap) {
      userMemMap = new Map();
      this.memoryDeviceSessions.set(userId, userMemMap);
    }
    userMemMap.set(activeDeviceId, {
      id: activeDeviceId,
      device_label: current.device_label,
      browser: current.browser,
      os: current.os,
      last_active_at: nowIso,
      revoked: false,
    });

    if (this.prisma.isConnected) {
      // Persist current device heartbeat in AuditLog
      await this.prisma.auditLog
        .create({
          data: {
            user_id: userId,
            action: 'USER_DEVICE_SESSION_ACTIVE',
            target_record: JSON.stringify({
              id: activeDeviceId,
              device_label: current.device_label,
              browser: current.browser,
              os: current.os,
              last_active_at: nowIso,
            }),
          },
        })
        .catch(() => undefined);

      const logs = await this.prisma.auditLog
        .findMany({
          where: {
            user_id: userId,
            action: {
              in: [
                'USER_DEVICE_SESSION_ACTIVE',
                'USER_DEVICE_SESSION_REVOKED',
                'USER_SESSIONS_REVOKED',
              ],
            },
          },
          orderBy: { timestamp: 'desc' },
          take: 60,
        })
        .catch(() => []);

      const revokedAllLog = logs.find((l) => l.action === 'USER_SESSIONS_REVOKED');
      const revokedAllMs = revokedAllLog ? revokedAllLog.timestamp.getTime() : 0;
      if (revokedAllLog) {
        lastRevokedAllAt = revokedAllLog.timestamp.toISOString();
      }

      const revokedIds = new Map<string, number>();
      for (const l of logs) {
        if (l.action === 'USER_DEVICE_SESSION_REVOKED') {
          const targetId = l.target_record.replace('SESSION_REVOKED:', '').trim();
          const prevTs = revokedIds.get(targetId) || 0;
          if (l.timestamp.getTime() > prevTs) {
            revokedIds.set(targetId, l.timestamp.getTime());
          }
        }
      }

      for (const l of logs) {
        if (l.action !== 'USER_DEVICE_SESSION_ACTIVE') continue;
        try {
          const parsed = JSON.parse(l.target_record);
          const id = String(parsed?.id || '');
          if (!id || devicesMap.has(id)) continue;
          const logMs = l.timestamp.getTime();
          if (id !== activeDeviceId) {
            if (revokedAllMs && logMs <= revokedAllMs) continue;
            const revokedAtMs = revokedIds.get(id) || 0;
            if (revokedAtMs && logMs <= revokedAtMs) continue;
          }
          devicesMap.set(id, {
            id,
            device_label: parsed.device_label || 'Web Browser',
            browser: parsed.browser || 'Browser',
            os: parsed.os || 'Desktop',
            last_active_at: parsed.last_active_at || l.timestamp.toISOString(),
          });
        } catch {
          // skip malformed
        }
      }
    } else {
      for (const dev of userMemMap.values()) {
        if (!dev.revoked || dev.id === activeDeviceId) {
          devicesMap.set(dev.id, dev);
        }
      }
    }

    if (!devicesMap.has(activeDeviceId)) {
      devicesMap.set(activeDeviceId, {
        id: activeDeviceId,
        device_label: current.device_label,
        browser: current.browser,
        os: current.os,
        last_active_at: nowIso,
      });
    }

    const fallbackCurrentSession = {
      id: activeDeviceId,
      device_label: current.device_label,
      browser: current.browser,
      os: current.os,
      last_active_at: nowIso,
      is_current: true,
      status: 'ACTIVE',
    };

    const sessions = Array.from(devicesMap.values())
      .map((s) => ({
        ...s,
        is_current: s.id === activeDeviceId,
        status: 'ACTIVE',
      }))
      .sort((a, b) => (a.is_current === b.is_current ? 0 : a.is_current ? -1 : 1));

    return {
      current_session: sessions.find((s) => s.is_current) ?? fallbackCurrentSession,
      sessions,
      last_revoked_other_at: lastRevokedAllAt,
    };
  }

  async revokeSpecificSession(userId: string, sessionId: string, currentDeviceId = '') {
    const cleanTarget = (sessionId || '').trim();
    if (!cleanTarget) {
      throw new BadRequestException('Session ID is required.');
    }
    if (cleanTarget === currentDeviceId?.trim()) {
      throw new BadRequestException(
        'Cannot revoke your currently active device session from Device Management.',
      );
    }

    const userMemMap = this.memoryDeviceSessions.get(userId);
    const existingMem = userMemMap?.get(cleanTarget);
    if (existingMem) {
      existingMem.revoked = true;
    }

    if (this.prisma.isConnected) {
      await this.prisma.auditLog
        .create({
          data: {
            user_id: userId,
            action: 'USER_DEVICE_SESSION_REVOKED',
            target_record: `SESSION_REVOKED:${cleanTarget}`,
          },
        })
        .catch(() => undefined);
    }

    return {
      success: true,
      revoked_session_id: cleanTarget,
      message: 'Selected device session has been signed out.',
    };
  }

  async revokeOtherSessions(userId: string, currentDeviceId = '') {
    const timestamp = new Date().toISOString();
    this.memoryRevokedOtherAt.set(userId, timestamp);

    const userMemMap = this.memoryDeviceSessions.get(userId);
    if (userMemMap) {
      for (const dev of userMemMap.values()) {
        if (dev.id !== currentDeviceId?.trim()) {
          dev.revoked = true;
        }
      }
    }

    if (this.prisma.isConnected) {
      await this.prisma.auditLog
        .create({
          data: {
            user_id: userId,
            action: 'USER_SESSIONS_REVOKED',
            target_record: `SESSIONS:${userId}:REVOKED_OTHERS`,
          },
        })
        .catch(() => undefined);
    }

    return {
      success: true,
      revoked_at: timestamp,
      message: 'All other device sessions have been signed out.',
    };
  }

  async deactivateAccount(userId: string, dto: DeactivateAccountDto) {
    if (!dto?.confirm) {
      throw new BadRequestException('Explicit confirmation is required to deactivate your account.');
    }
    const reason = dto.reason?.trim() || 'User-requested temporary deactivation';

    if (this.prisma.isConnected) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { is_suspended: true, fcm_token: null },
      });
      await this.prisma.auditLog
        .create({
          data: {
            user_id: userId,
            action: 'ACCOUNT_DEACTIVATED',
            target_record: `USER:${userId}:${reason.slice(0, 120)}`,
          },
        })
        .catch(() => undefined);
    }

    return {
      success: true,
      status: 'DEACTIVATED',
      message:
        'Your Manga Healthcare account has been deactivated. Contact Support or an Admin if you wish to reactivate later.',
    };
  }

  async requestAccountDeletionOtp(user: AuthenticatedUser) {
    let targetEmail = user.email || null;
    let targetName = user.name || 'Patient';

    if (this.prisma.isConnected) {
      const dbUser = await this.prisma.user.findUnique({
        where: { id: user.id },
        select: { email: true, name: true },
      });
      if (dbUser) {
        targetEmail = dbUser.email;
        targetName = dbUser.name;
      }
    }

    if (!targetEmail) {
      throw new BadRequestException(
        'An email address must be on file to receive a permanent account deletion OTP.',
      );
    }

    const otp = String(crypto.randomInt(100000, 999999));
    this.memoryDeleteOtps.set(user.id, {
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000,
      attempts: 0,
    });

    const mailRes = await this.notifications?.sendAccountDeletionOtpEmail({
      email: targetEmail,
      name: targetName,
      otp,
    });

    if (this.prisma.isConnected) {
      await this.prisma.auditLog
        .create({
          data: {
            user_id: user.id,
            action: 'ACCOUNT_DELETE_OTP_REQUESTED',
            target_record: `USER:${user.id}`,
          },
        })
        .catch(() => undefined);
    }

    const liveDelivered = Boolean(mailRes?.live && mailRes?.delivered);
    const [localPart, domain] = targetEmail.split('@');
    const maskedEmail =
      localPart && domain
        ? `${localPart.slice(0, 2)}${'*'.repeat(Math.max(1, localPart.length - 2))}@${domain}`
        : targetEmail;

    return {
      success: true,
      masked_email: maskedEmail,
      live_delivered: liveDelivered,
      expires_in_seconds: 600,
      message: liveDelivered
        ? `A 6-digit security verification OTP has been sent to ${maskedEmail}.`
        : `Verification OTP generated for ${maskedEmail}. (${mailRes?.errorMessage || 'Sandbox delivery active in this environment'})`,
      ...(!liveDelivered && process.env.NODE_ENV !== 'production' ? { sandbox_otp: otp } : {}),
    };
  }

  async confirmAccountDeletion(userId: string, dto: ConfirmDeleteAccountDto) {
    const phrase = (dto.confirmation_phrase || '').trim().toUpperCase();
    if (phrase !== 'DELETE MY ACCOUNT') {
      throw new BadRequestException('Type "DELETE MY ACCOUNT" exactly to confirm permanent deletion.');
    }

    const record = this.memoryDeleteOtps.get(userId);
    if (!record) {
      throw new BadRequestException('No active deletion OTP found. Request a new verification code.');
    }
    if (Date.now() > record.expiresAt) {
      this.memoryDeleteOtps.delete(userId);
      throw new BadRequestException('Your deletion verification OTP has expired. Request a new code.');
    }
    if (record.attempts >= 5) {
      this.memoryDeleteOtps.delete(userId);
      throw new BadRequestException('Too many incorrect OTP attempts. Request a new code.');
    }
    if (record.otp !== (dto.otp || '').trim()) {
      record.attempts += 1;
      throw new BadRequestException('Invalid 6-digit verification OTP.');
    }

    this.memoryDeleteOtps.delete(userId);
    const reason = dto.reason?.trim() || 'User-requested permanent deletion';

    if (this.prisma.isConnected) {
      const anonymizedSuffix = `${userId.replace(/-/g, '').slice(0, 8)}${Date.now()
        .toString(36)
        .slice(-4)}`;
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          name: 'Deleted Account',
          email: null,
          phone: `DEL-${anonymizedSuffix}`,
          gender: null,
          fcm_token: null,
          is_suspended: true,
        },
      });
      await this.prisma.auditLog
        .create({
          data: {
            user_id: userId,
            action: 'ACCOUNT_DELETED',
            target_record: `USER:${userId}:ANONYMIZED:${reason.slice(0, 100)}`,
          },
        })
        .catch(() => undefined);
    }

    return {
      success: true,
      status: 'DELETED',
      message: 'Your account has been permanently anonymized and closed.',
    };
  }

  async globalSearch(user: AuthenticatedUser, rawQuery: string) {
    const q = (rawQuery || '').trim().toLowerCase();
    if (!q || !this.prisma.isConnected) {
      return { query: rawQuery || '', results: [] };
    }

    const results: Array<{
      id: string;
      title: string;
      subtitle?: string;
      category: string;
      href: string;
    }> = [];

    if (user.role === Role.ADMIN) {
      const [users, bookings] = await Promise.all([
        this.prisma.user.findMany({
          where: {
            OR: [
              { public_id: { contains: q.toUpperCase() } },
              { name: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
            ],
          },
          take: 8,
          select: { id: true, public_id: true, name: true, role: true, email: true },
        }),
        this.prisma.booking.findMany({
          orderBy: { created_at: 'desc' },
          take: 40,
          include: {
            patient: { select: { public_id: true, name: true } },
            payments: { take: 1, select: { provider_reference: true } },
          },
        }),
      ]);

      for (const u of users) {
        results.push({
          id: `user-${u.id}`,
          title: `${u.name} (${u.public_id})`,
          subtitle: `${u.role} • ${u.email || 'No email'}`,
          category: 'USER',
          href: '/admin/users',
        });
      }

      for (const b of bookings) {
        const ref = b.payments?.[0]?.provider_reference || '';
        if (
          b.id.toLowerCase().includes(q) ||
          (b.patient?.public_id || '').toLowerCase().includes(q) ||
          ref.toLowerCase().includes(q)
        ) {
          results.push({
            id: `bkg-${b.id}`,
            title: `Booking ${b.id.slice(0, 8)} (${b.status})`,
            subtitle: `${b.patient?.public_id || ''} ${ref ? `• ${ref}` : ''}`.trim(),
            category: 'BOOKING',
            href: '/bookings',
          });
        }
        if (results.length >= 12) break;
      }
      return { query: rawQuery, results: results.slice(0, 12) };
    }

    if (user.role === Role.PARTNER) {
      const patients = await this.prisma.user.findMany({
        where: {
          role: Role.PATIENT,
          OR: [
            { public_id: { contains: q.toUpperCase() } },
            { name: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 8,
        select: { id: true, public_id: true, name: true },
      });
      for (const p of patients) {
        results.push({
          id: p.id,
          title: `${p.public_id} — ${p.name}`,
          subtitle: 'Inspect assigned prescriptions & lab requests',
          category: 'PATIENT_ID',
          href: `/partner/patient/${encodeURIComponent(p.public_id)}`,
        });
      }
      return { query: rawQuery, results };
    }

    if (user.role === Role.DOCTOR || user.role === Role.THERAPIST || user.role === Role.LOCUM) {
      const myBookings = await this.prisma.booking.findMany({
        where: { doctor_id: user.id },
        orderBy: { created_at: 'desc' },
        take: 40,
        include: {
          patient: { select: { public_id: true, name: true } },
          consultation: { select: { id: true } },
        },
      });
      for (const b of myBookings) {
        if (
          (b.patient?.name || '').toLowerCase().includes(q) ||
          (b.patient?.public_id || '').toLowerCase().includes(q) ||
          b.id.toLowerCase().includes(q)
        ) {
          results.push({
            id: b.id,
            title: `${b.patient?.name || 'Patient'} (${b.patient?.public_id || ''})`,
            subtitle: `Booking ${b.status} • ${new Date(b.created_at).toLocaleDateString()}`,
            category: 'PATIENT',
            href: b.consultation?.id
              ? `/doctor/consultation/${encodeURIComponent(b.consultation.id)}`
              : '/doctor/dashboard',
          });
        }
      }
      return { query: rawQuery, results: results.slice(0, 10) };
    }

    // PATIENT
    const [doctors, myBookings] = await Promise.all([
      this.prisma.doctorProfile.findMany({
        where: {
          verification_status: 'VERIFIED',
          OR: [
            { specialty: { contains: q, mode: 'insensitive' } },
            { user: { name: { contains: q, mode: 'insensitive' } } },
          ],
        },
        take: 6,
        include: { user: { select: { public_id: true, name: true } } },
      }),
      this.prisma.booking.findMany({
        where: { patient_id: user.id },
        orderBy: { created_at: 'desc' },
        take: 25,
        include: {
          doctor: { select: { name: true, public_id: true } },
          consultation: { select: { id: true } },
        },
      }),
    ]);

    for (const d of doctors) {
      results.push({
        id: `doc-${d.id}`,
        title: `${d.user?.name || 'Clinician'} (${d.specialty})`,
        subtitle: `Fee: ₦${Number(d.consultation_fee || 0).toLocaleString()}`,
        category: 'CLINICIAN',
        href: '/patient/book',
      });
    }

    for (const b of myBookings) {
      if (
        (b.doctor?.name || '').toLowerCase().includes(q) ||
        b.status.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q)
      ) {
        results.push({
          id: `bkg-${b.id}`,
          title: `${b.doctor?.name || 'Consultation'} (${b.status})`,
          subtitle: new Date(b.created_at).toLocaleDateString(),
          category: 'RECORD',
          href: b.consultation?.id
            ? `/patient/consultation/${encodeURIComponent(b.consultation.id)}`
            : '/patient/records',
        });
      }
    }

    return { query: rawQuery, results: results.slice(0, 10) };
  }

  async createSupportTicket(user: AuthenticatedUser, dto: CreateSupportTicketDto) {
    const subject = dto.subject?.trim();
    const message = dto.message?.trim();
    if (!subject || !message) {
      throw new BadRequestException('Subject and message are required.');
    }
    const category = dto.category || 'GENERAL';

    if (this.prisma.isConnected) {
      try {
        const ticket = await this.prisma.supportTicket.create({
          data: {
            id: crypto.randomUUID(),
            user_id: user.id,
            portal_role: user.role,
            category,
            subject,
            message,
            status: 'OPEN',
          },
        });
        await this.prisma.auditLog
          .create({
            data: {
              user_id: user.id,
              action: 'SUPPORT_TICKET_CREATED',
              target_record: `SUPPORT_TICKET:${ticket.id}:${category}`,
            },
          })
          .catch(() => undefined);
        return {
          success: true,
          ticket,
          message: 'Support ticket submitted to Manga Healthcare Operations.',
        };
      } catch (err: any) {
        this.logger.warn(`Failed persisting support ticket: ${err?.message}`);
      }
    }

    const memTicket = {
      id: crypto.randomUUID(),
      user_id: user.id,
      portal_role: user.role,
      category,
      subject,
      message,
      status: 'OPEN',
      created_at: new Date().toISOString(),
    };
    this.memoryTickets.set(memTicket.id, memTicket);
    return {
      success: true,
      ticket: memTicket,
      message: 'Support ticket submitted to Manga Healthcare Operations.',
    };
  }

  async getPlatformPricingConfig() {
    const fallback = {
      general_consultation_fee: 10000,
      general_followup_fee: 5000,
      mental_health_consultation_fee: 15000,
      mental_health_followup_fee: 7500,
      platform_commission_percent: 20,
    };
    if (!this.prisma.isConnected) return fallback;
    try {
      const latest = await this.prisma.auditLog.findFirst({
        where: { action: 'PLATFORM_PRICING_CONFIG_UPDATED' },
        orderBy: { timestamp: 'desc' },
      });
      if (latest?.target_record) {
        const parsed = JSON.parse(latest.target_record);
        return {
          general_consultation_fee:
            Number(parsed.general_consultation_fee) || fallback.general_consultation_fee,
          general_followup_fee:
            parsed.general_followup_fee !== undefined
              ? Number(parsed.general_followup_fee)
              : fallback.general_followup_fee,
          mental_health_consultation_fee:
            Number(parsed.mental_health_consultation_fee) ||
            fallback.mental_health_consultation_fee,
          mental_health_followup_fee:
            parsed.mental_health_followup_fee !== undefined
              ? Number(parsed.mental_health_followup_fee)
              : fallback.mental_health_followup_fee,
          platform_commission_percent:
            parsed.platform_commission_percent !== undefined
              ? Number(parsed.platform_commission_percent)
              : fallback.platform_commission_percent,
        };
      }
    } catch {
      // fallback
    }
    return fallback;
  }

  async listSupportTickets(user: AuthenticatedUser) {
    if (this.prisma.isConnected) {
      return this.prisma.supportTicket.findMany({
        where: user.role === Role.ADMIN ? {} : { user_id: user.id },
        include: {
          user: { select: { id: true, public_id: true, name: true, role: true, email: true } },
        },
        orderBy: { created_at: 'desc' },
        take: 100,
      });
    }

    const all = Array.from(this.memoryTickets.values());
    return user.role === Role.ADMIN ? all : all.filter((t) => t.user_id === user.id);
  }
}

@Public()
@Controller('api/v1/locations')
export class LocationsPublicController {
  constructor(private readonly usersService: UsersService) {}

  @Public()
  @Get()
  async listActiveLocations() {
    return this.usersService.listActiveLocations();
  }
}

@Controller('api/v1/users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me/preferences')
  async getPreferences(@CurrentUser('id') userId: string) {
    return this.usersService.getPreferences(userId);
  }

  @Patch('me/preferences')
  @HttpCode(HttpStatus.OK)
  async updatePreferences(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.usersService.updatePreferences(userId, dto);
  }

  @Get('me/announcements')
  async getAnnouncements(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.listActiveAnnouncementsForUser(user);
  }

  @Get('me/notifications')
  async getNotifications(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.listUserNotifications(user);
  }

  @Get('me/sessions')
  async getSessions(
    @CurrentUser('id') userId: string,
    @Headers('user-agent') userAgent = '',
    @Headers('x-device-id') deviceId = '',
  ) {
    return this.usersService.getDeviceSessions(userId, userAgent, deviceId);
  }

  @Post('me/sessions/:sessionId/revoke')
  @HttpCode(HttpStatus.OK)
  async revokeSpecificSession(
    @CurrentUser('id') userId: string,
    @Param('sessionId') sessionId: string,
    @Headers('x-device-id') deviceId = '',
  ) {
    return this.usersService.revokeSpecificSession(userId, sessionId, deviceId);
  }

  @Post('me/sessions/revoke-others')
  @HttpCode(HttpStatus.OK)
  async revokeOtherSessions(
    @CurrentUser('id') userId: string,
    @Headers('x-device-id') deviceId = '',
  ) {
    return this.usersService.revokeOtherSessions(userId, deviceId);
  }

  @Post('me/deactivate')
  @HttpCode(HttpStatus.OK)
  async deactivateAccount(
    @CurrentUser('id') userId: string,
    @Body() dto: DeactivateAccountDto,
  ) {
    return this.usersService.deactivateAccount(userId, dto);
  }

  @Post('me/delete/request-otp')
  @HttpCode(HttpStatus.OK)
  async requestDeletionOtp(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.requestAccountDeletionOtp(user);
  }

  @Post('me/delete/confirm')
  @HttpCode(HttpStatus.OK)
  async confirmDeletion(
    @CurrentUser('id') userId: string,
    @Body() dto: ConfirmDeleteAccountDto,
  ) {
    return this.usersService.confirmAccountDeletion(userId, dto);
  }
}

@Controller('api/v1/search')
@UseGuards(JwtAuthGuard)
export class SearchController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async search(@CurrentUser() user: AuthenticatedUser, @Query('q') q = '') {
    return this.usersService.globalSearch(user, q);
  }
}

@Controller('api/v1/support')
@UseGuards(JwtAuthGuard)
export class SupportController {
  constructor(private readonly usersService: UsersService) {}

  @Post('tickets')
  @HttpCode(HttpStatus.CREATED)
  async createTicket(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSupportTicketDto,
  ) {
    return this.usersService.createSupportTicket(user, dto);
  }

  @Get('tickets')
  async listTickets(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.listSupportTickets(user);
  }
}

@Public()
@Controller('api/v1/pricing')
export class PricingPublicController {
  constructor(private readonly usersService: UsersService) {}

  @Public()
  @Get()
  async getPublicPricing() {
    return this.usersService.getPlatformPricingConfig();
  }
}

@Module({
  controllers: [
    LocationsPublicController,
    PricingPublicController,
    UsersController,
    SearchController,
    SupportController,
  ],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
