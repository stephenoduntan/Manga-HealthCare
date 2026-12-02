import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ResendAdapter } from '../integrations/resend.adapter';
import { NotificationsService } from '../notifications/notifications.module';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Injectable()
export class MarketingService {
  constructor(
    private readonly resend: ResendAdapter,
    private readonly notifications: NotificationsService,
    private readonly configService: ConfigService,
  ) {}

  getStatus() {
    return {
      resend_configured: this.resend.isConfigured(),
      domain_verified: this.resend.isDomainVerified(),
      app_from: this.resend.resolveFromAddress('app'),
      marketing_from: this.resend.resolveFromAddress('marketing'),
      segment_configured: Boolean(this.configService.get<string>('RESEND_MARKETING_SEGMENT_ID')?.trim()),
    };
  }

  async subscribeContact(body: {
    email: string;
    first_name?: string;
    last_name?: string;
    segment_id?: string;
    opted_in: boolean;
  }) {
    const email = body.email?.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('A valid email address is required.');
    }
    if (!body.opted_in) {
      throw new BadRequestException('Explicit user opt-in (opted_in: true) is required before subscribing.');
    }

    const contactResult = await this.resend.createOrSubscribeContact({
      email,
      firstName: body.first_name?.trim(),
      lastName: body.last_name?.trim(),
      segmentId: body.segment_id?.trim(),
      unsubscribed: false,
    });

    if (!contactResult.created) {
      throw new BadRequestException(contactResult.errorMessage || 'Failed to subscribe contact.');
    }

    // Non-blocking welcome email with idempotency key
    void this.notifications.sendWelcomeEmail({
      userId: contactResult.contactId || email,
      email,
      name: body.first_name?.trim() || 'Subscriber',
      publicId: 'SUBSCRIBER',
    });

    return {
      success: true,
      contact_id: contactResult.contactId,
      live: contactResult.live,
      message: 'Subscribed to Manga Healthcare marketing updates.',
    };
  }

  async createBroadcast(body: {
    segment_id?: string;
    subject: string;
    html: string;
    send?: boolean;
    scheduled_at?: string;
  }) {
    if (!body.subject?.trim() || !body.html?.trim()) {
      throw new BadRequestException('Broadcast subject and html content are required.');
    }

    const result = await this.resend.createBroadcast({
      segmentId: body.segment_id?.trim(),
      subject: body.subject.trim(),
      html: body.html,
      send: body.send,
      scheduledAt: body.scheduled_at,
    });

    if (!result.created) {
      throw new BadRequestException(result.errorMessage || 'Failed to create broadcast.');
    }

    return {
      success: true,
      broadcast_id: result.broadcastId,
      live: result.live,
      sent: Boolean(body.send),
    };
  }
}

@Controller('api/v1/marketing')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MarketingController {
  constructor(private readonly marketingService: MarketingService) {}

  @Public()
  @Post('subscribe')
  @HttpCode(HttpStatus.CREATED)
  async subscribe(
    @Body()
    body: {
      email: string;
      first_name?: string;
      last_name?: string;
      segment_id?: string;
      opted_in: boolean;
    },
  ) {
    return this.marketingService.subscribeContact(body);
  }

  @Post('broadcasts')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  async createBroadcast(
    @Body()
    body: {
      segment_id?: string;
      subject: string;
      html: string;
      send?: boolean;
      scheduled_at?: string;
    },
  ) {
    return this.marketingService.createBroadcast(body);
  }

  @Get('status')
  @Roles('ADMIN')
  getStatus() {
    return this.marketingService.getStatus();
  }
}

@Module({
  controllers: [MarketingController],
  providers: [MarketingService],
  exports: [MarketingService],
})
export class MarketingModule {}
