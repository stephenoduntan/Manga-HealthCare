import { Controller, Get, Optional } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';
import { PrismaService } from './common/prisma/prisma.service';
import { RedisService } from './common/redis/redis.service';
import { ResendAdapter } from './integrations/resend.adapter';
import { PaystackAdapter } from './integrations/paystack.adapter';
import { DailyAdapter } from './integrations/daily.adapter';
import { S3Adapter } from './integrations/s3.adapter';
import { FcmAdapter } from './integrations/fcm.adapter';
import { ObservabilityAdapter } from './integrations/observability.adapter';

@Controller()
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly redis?: RedisService,
    @Optional() private readonly resend?: ResendAdapter,
    @Optional() private readonly paystack?: PaystackAdapter,
    @Optional() private readonly daily?: DailyAdapter,
    @Optional() private readonly s3?: S3Adapter,
    @Optional() private readonly fcm?: FcmAdapter,
    @Optional() private readonly observability?: ObservabilityAdapter,
  ) {}

  private buildPlatformReport() {
    const r2Status = this.s3?.getConfigurationStatus();
    const fcmStatus = this.fcm?.getConfigurationStatus();
    const warnings: string[] = [];
    if (r2Status?.warning) warnings.push(r2Status.warning);
    if (fcmStatus?.warning) warnings.push(fcmStatus.warning);

    return {
      platforms: {
        postgresql_aiven: this.prisma.isConnected,
        redis_upstash: this.redis?.isConnected ?? false,
        resend: this.resend?.isConfigured() ?? false,
        paystack: this.paystack?.isConfigured() ?? false,
        daily_co: this.daily?.isConfigured() ?? false,
        object_storage_r2: r2Status?.configured ?? false,
        firebase_fcm: fcmStatus?.configured ?? false,
        sentry: this.observability?.isSentryConfigured() ?? false,
      },
      warnings,
    };
  }

  @Public()
  @Get()
  getRootInfo() {
    return {
      status: 'ok',
      service: 'manga-healthcare-backend',
      version: '1.0.0-beta',
      docs: '/api/docs',
      health: '/api/v1/health',
      api_base: '/api/v1',
      db_connected: this.prisma.isConnected,
      redis_connected: this.redis?.isConnected ?? false,
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('api/v1/health')
  getApiHealth() {
    const report = this.buildPlatformReport();
    return {
      status: 'ok',
      service: 'manga-healthcare-backend',
      git_commit: process.env.RENDER_GIT_COMMIT || process.env.VERCEL_GIT_COMMIT_SHA || 'local',
      db_connected: this.prisma.isConnected,
      redis_connected: this.redis?.isConnected ?? false,
      ...report,
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('health')
  getRootHealth() {
    return this.getApiHealth();
  }
}
