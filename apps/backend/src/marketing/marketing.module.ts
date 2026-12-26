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
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ResendAdapter } from '../integrations/resend.adapter';
import { NotificationsService } from '../notifications/notifications.module';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

export class ContactInquiryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  full_name!: string;

  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  organization?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  role_or_topic?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  portal_surface?: string;

  @IsString()
  @MinLength(5)
  @MaxLength(4000)
  message!: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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

  async submitContactInquiry(body: ContactInquiryDto) {
    const fullName = body.full_name?.trim();
    const email = body.email?.trim().toLowerCase();
    const message = body.message?.trim();

    if (!fullName || !email || !message) {
      throw new BadRequestException('Full name, email address, and message are required.');
    }

    const phone = body.phone?.trim() || 'Not provided';
    const organization = body.organization?.trim() || 'Not provided';
    const topic = body.role_or_topic?.trim() || 'General Inquiry';
    const surface = body.portal_surface?.trim() || 'marketing';
    const recipient = 'admin@mangahealthcare.com';

    const subject = `[Manga Contact] ${topic} — ${fullName}`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #080331; max-width: 600px;">
        <h2 style="margin: 0 0 12px; color: #0a3922;">New Contact Inquiry</h2>
        <p style="font-size: 14px; color: #5a5c63; margin: 0 0 20px;">Submitted from <strong>${escapeHtml(surface)}</strong> portal contact form.</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 20px;">
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #efeeeb; color: #747679; width: 140px;">Full Name</td><td style="padding: 8px 0; border-bottom: 1px solid #efeeeb;"><strong>${escapeHtml(fullName)}</strong></td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #efeeeb; color: #747679;">Email</td><td style="padding: 8px 0; border-bottom: 1px solid #efeeeb;"><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #efeeeb; color: #747679;">Phone</td><td style="padding: 8px 0; border-bottom: 1px solid #efeeeb;">${escapeHtml(phone)}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #efeeeb; color: #747679;">Organization</td><td style="padding: 8px 0; border-bottom: 1px solid #efeeeb;">${escapeHtml(organization)}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #efeeeb; color: #747679;">Topic</td><td style="padding: 8px 0; border-bottom: 1px solid #efeeeb;">${escapeHtml(topic)}</td></tr>
        </table>
        <div style="background: #f8f3eb; border: 1px solid #e6e3dc; border-radius: 12px; padding: 16px;">
          <strong style="font-size: 12px; text-transform: uppercase; color: #0f3e17; display: block; margin-bottom: 6px;">Message</strong>
          <p style="margin: 0; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(message)}</p>
        </div>
      </div>
    `;

    const text = [
      `New Manga Healthcare Contact Inquiry (${surface})`,
      `Name: ${fullName}`,
      `Email: ${email}`,
      `Phone: ${phone}`,
      `Organization: ${organization}`,
      `Topic: ${topic}`,
      '',
      'Message:',
      message,
    ].join('\n');

    const sendResult = await this.resend.sendEmail({
      to: recipient,
      replyTo: email,
      subject,
      html,
      text,
      purpose: 'app',
      tags: [
        { name: 'source', value: 'contact_form' },
        { name: 'portal', value: surface },
      ],
    });

    if (!sendResult.delivered) {
      throw new BadRequestException(
        sendResult.errorMessage || 'Unable to send your message right now. Please try emailing admin@mangahealthcare.com directly.',
      );
    }

    return {
      success: true,
      recipient,
      delivered: sendResult.delivered,
      live: sendResult.live,
      message: 'Your message has been sent to admin@mangahealthcare.com. We will get in touch with you shortly.',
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

  @Public()
  @Post('contact')
  @HttpCode(HttpStatus.CREATED)
  async submitContact(@Body() body: ContactInquiryDto) {
    return this.marketingService.submitContactInquiry(body);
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
