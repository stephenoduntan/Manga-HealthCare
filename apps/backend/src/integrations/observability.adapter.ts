import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Sentry from '@sentry/node';

const SENSITIVE_KEYS = new Set([
  'otp',
  'password',
  'token',
  'access_token',
  'refresh_token',
  'authorization',
  'allergies',
  'existing_conditions',
  'current_medications',
  'notes',
  'chief_complaint',
  'phone',
  'email',
]);

/**
 * Observability adapter for Sentry (@sentry/node, PHI/PII scrubbed).
 */
@Injectable()
export class ObservabilityAdapter {
  private readonly logger = new Logger(ObservabilityAdapter.name);
  private readonly sentryEnabled: boolean;

  constructor(private readonly configService: ConfigService) {
    const dsn = this.configService.get<string>('SENTRY_DSN')?.trim();
    if (dsn && dsn.startsWith('https://')) {
      Sentry.init({
        dsn,
        environment: this.configService.get<string>('NODE_ENV') || 'production',
        tracesSampleRate: 0.2,
        beforeSend: (event) => {
          delete event.user;
          if (event.request) {
            delete event.request.cookies;
            delete event.request.headers;
          }
          if (event.extra) {
            event.extra = this.scrubPhi(event.extra) as Record<string, unknown>;
          }
          if (event.contexts) {
            event.contexts = this.scrubPhi(event.contexts) as typeof event.contexts;
          }
          return event;
        },
      });
      this.sentryEnabled = true;
    } else {
      this.sentryEnabled = false;
    }
  }

  isSentryConfigured(): boolean {
    return this.sentryEnabled;
  }

  scrubPhi(payload: unknown): unknown {
    if (!payload || typeof payload !== 'object') {
      return payload;
    }
    if (Array.isArray(payload)) {
      return payload.map((item) => this.scrubPhi(item));
    }

    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        sanitized[key] = '[REDACTED_PHI]';
      } else if (value && typeof value === 'object') {
        sanitized[key] = this.scrubPhi(value);
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  }

  async captureException(error: Error, context?: Record<string, unknown>): Promise<void> {
    const safeContext = this.scrubPhi(context) as Record<string, unknown> | undefined;
    if (!this.sentryEnabled) {
      this.logger.error(`[SENTRY_SANDBOX] ${error.message}`, JSON.stringify(safeContext));
      return;
    }

    Sentry.captureException(error, { extra: safeContext });
  }

  async streamLog(
    level: 'INFO' | 'WARN' | 'ERROR' | 'TRIAGE_ALERT',
    message: string,
    meta?: Record<string, unknown>,
  ): Promise<void> {
    const safeMeta = this.scrubPhi(meta) as Record<string, unknown> | undefined;
    if (this.sentryEnabled && (level === 'ERROR' || level === 'TRIAGE_ALERT')) {
      Sentry.captureMessage(`[${level}] ${message}`, {
        level: level === 'ERROR' ? 'error' : 'warning',
        extra: safeMeta,
      });
    }
    if (level === 'TRIAGE_ALERT') {
      this.logger.warn(`[${level}] ${message} ${safeMeta ? JSON.stringify(safeMeta) : ''}`);
    }
  }
}
