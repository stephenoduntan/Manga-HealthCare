import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Logger,
  Module,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import * as crypto from 'crypto';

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
  private memoryTickets = new Map<string, any>();

  constructor(private readonly prisma: PrismaService) {}

  async updatePreferences(userId: string, dto: UpdatePreferencesDto) {
    const cleanState = dto.location_state?.trim();
    const cleanCity = dto.location_city?.trim();
    const theme = dto.theme_preference;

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
        return { success: true, preferences: updated };
      } catch (err: any) {
        this.logger.warn(`Failed updating preferences in DB: ${err?.message}`);
      }
    }

    const prev = this.memoryPrefs.get(userId) || {};
    const next = {
      location_state: cleanState || prev.location_state || 'Lagos',
      location_city: cleanCity || prev.location_city || 'Lagos',
      theme_preference: theme || prev.theme_preference || 'LIGHT',
    };
    this.memoryPrefs.set(userId, next);
    return { success: true, preferences: next };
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
            href: '/admin/disputes',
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

@Controller('api/v1/users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Patch('me/preferences')
  @HttpCode(HttpStatus.OK)
  async updatePreferences(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.usersService.updatePreferences(userId, dto);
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

@Module({
  controllers: [UsersController, SearchController, SupportController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
