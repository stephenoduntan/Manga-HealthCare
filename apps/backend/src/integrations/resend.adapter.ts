import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

export interface ResendSendResult {
  delivered: boolean;
  live: boolean;
  emailId?: string;
  errorMessage?: string;
  fromUsed?: string;
}

/**
 * Official Resend Node SDK adapter for Transactional App Email, Templates, Contacts, Broadcasts & Webhooks.
 */
@Injectable()
export class ResendAdapter implements OnModuleInit {
  private readonly logger = new Logger(ResendAdapter.name);
  private readonly client: Resend | null;
  private verifiedDomains = new Set<string>();
  private domainsCheckedAt = 0;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY')?.trim();
    this.client = apiKey ? new Resend(apiKey) : null;
  }

  async onModuleInit() {
    await this.syncVerifiedDomains();
  }

  isConfigured(): boolean {
    return Boolean(this.client);
  }

  async syncVerifiedDomains(force = false): Promise<void> {
    if (!this.client) return;
    if (!force && this.domainsCheckedAt > 0 && Date.now() - this.domainsCheckedAt < 10 * 60 * 1000) {
      return;
    }

    try {
      const { data, error } = await this.client.domains.list();
      this.domainsCheckedAt = Date.now();
      if (error) {
        this.logger.warn(`Unable to query Resend domains: ${error.message}`);
        return;
      }
      const list: Array<{ name?: string; status?: string }> = Array.isArray((data as any)?.data)
        ? (data as any).data
        : Array.isArray(data)
        ? (data as any)
        : [];
      const nextSet = new Set<string>();
      for (const item of list) {
        if (item?.status === 'verified' && item?.name) {
          nextSet.add(item.name.trim().toLowerCase());
        }
      }
      this.verifiedDomains = nextSet;
      if (nextSet.size > 0) {
        this.logger.log(`[RESEND DOMAINS VERIFIED] ${Array.from(nextSet).join(', ')}`);
      }
    } catch (err: any) {
      this.domainsCheckedAt = Date.now();
      this.logger.warn(`Resend domain lookup skipped: ${err?.message}`);
    }
  }

  getVerifiedDomains(): string[] {
    return Array.from(this.verifiedDomains);
  }

  private extractSenderDomain(address: string): string | null {
    const bracketMatch = address.match(/<[^<>]*@([^<>\s]+)>/);
    const emailDomain = bracketMatch
      ? bracketMatch[1]
      : address.includes('@')
      ? address.split('@').pop()?.trim()
      : null;
    return emailDomain ? emailDomain.toLowerCase() : null;
  }

  private pickBestVerifiedFrom(purpose: 'app' | 'marketing' = 'app'): string {
    const preferredOrder =
      purpose === 'marketing'
        ? ['updates.mangahealthcare.com', 'mail.mangahealthcare.com', 'mangahealthcare.com']
        : ['mail.mangahealthcare.com', 'mangahealthcare.com', 'updates.mangahealthcare.com'];

    const chosen =
      preferredOrder.find((d) => this.verifiedDomains.has(d)) ||
      Array.from(this.verifiedDomains)[0];

    if (!chosen) {
      return purpose === 'marketing'
        ? 'Manga Healthcare Updates <onboarding@resend.dev>'
        : 'Manga Healthcare <onboarding@resend.dev>';
    }

    return purpose === 'marketing'
      ? `Manga Healthcare Updates <no-reply@${chosen}>`
      : `Manga Healthcare <no-reply@${chosen}>`;
  }

  isDomainVerified(fromAddress?: string): boolean {
    if (this.verifiedDomains.size > 0) {
      if (fromAddress) {
        const domain = this.extractSenderDomain(fromAddress);
        return Boolean(domain && this.verifiedDomains.has(domain));
      }
      return true;
    }
    return this.configService.get<string>('RESEND_DOMAIN_VERIFIED')?.trim().toLowerCase() === 'true';
  }

  resolveFromAddress(purpose: 'app' | 'marketing' = 'app'): string {
    const configured =
      purpose === 'marketing'
        ? this.configService.get<string>('RESEND_FROM_MARKETING_EMAIL') ||
          this.configService.get<string>('RESEND_FROM_EMAIL')
        : this.configService.get<string>('RESEND_FROM_EMAIL');

    if (configured?.trim()) {
      const trimmed = configured.trim();
      if (trimmed.includes('resend.dev')) {
        return this.verifiedDomains.size > 0 ? this.pickBestVerifiedFrom(purpose) : trimmed;
      }
      if (this.isDomainVerified(trimmed)) {
        return trimmed;
      }
      if (this.verifiedDomains.size > 0) {
        return this.pickBestVerifiedFrom(purpose);
      }
      this.logger.warn(
        `RESEND_DOMAIN_VERIFIED is not "true"; falling back from "${trimmed}" to "Manga Healthcare <onboarding@resend.dev>" until DNS verification completes.`,
      );
      return purpose === 'marketing'
        ? 'Manga Healthcare Updates <onboarding@resend.dev>'
        : 'Manga Healthcare <onboarding@resend.dev>';
    }

    if (this.verifiedDomains.size > 0) {
      return this.pickBestVerifiedFrom(purpose);
    }

    return purpose === 'marketing'
      ? 'Manga Healthcare Updates <onboarding@resend.dev>'
      : 'Manga Healthcare <onboarding@resend.dev>';
  }

  async sendEmail(params: {
    to: string | string[];
    subject: string;
    html?: string;
    text?: string;
    from?: string;
    replyTo?: string | string[];
    idempotencyKey?: string;
    scheduledAt?: string;
    tags?: Array<{ name: string; value: string }>;
    template?: { id: string; variables?: Record<string, string | number> };
    attachments?: Array<{ filename: string; content: Buffer }>;
    purpose?: 'app' | 'marketing';
  }): Promise<ResendSendResult> {
    if (this.client && this.domainsCheckedAt === 0 && !params.from) {
      await this.syncVerifiedDomains();
    }
    let from = params.from || this.resolveFromAddress(params.purpose || 'app');

    if (!this.client) {
      this.logger.log(
        `[RESEND SANDBOX] From: ${from} | To: ${Array.isArray(params.to) ? params.to.join(', ') : params.to} | Subject: ${params.subject}`,
      );
      return { delivered: true, live: false, fromUsed: from };
    }

    const basePayload: Record<string, any> = {
      from,
      to: Array.isArray(params.to) ? params.to : [params.to],
      subject: params.subject,
      ...(params.replyTo ? { replyTo: params.replyTo } : {}),
      ...(params.scheduledAt ? { scheduledAt: params.scheduledAt } : {}),
      ...(params.tags ? { tags: params.tags } : {}),
      ...(params.attachments
        ? {
            attachments: params.attachments.map((a) => ({
              filename: a.filename,
              content: a.content,
            })),
          }
        : {}),
    };

    if (params.template?.id) {
      // Resend API rule: template is mutually exclusive with html/text
      basePayload.template = {
        id: params.template.id,
        ...(params.template.variables ? { variables: params.template.variables } : {}),
      };
    } else {
      basePayload.html = params.html || `<p>${params.subject}</p>`;
      if (params.text) basePayload.text = params.text;
    }

    let recoveredDomainOnce = false;
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const { data, error } = await this.client.emails.send(
          basePayload as any,
          params.idempotencyKey ? { idempotencyKey: params.idempotencyKey.slice(0, 256) } : undefined,
        );

        if (!error && data?.id) {
          this.logger.log(`[RESEND SENT] ID: ${data.id} | From: ${from}`);
          return { delivered: true, live: true, emailId: data.id, fromUsed: from };
        }

        const statusCode = (error as any)?.statusCode as number | undefined;
        const message = error?.message || 'Resend email send failed';

        if (
          !recoveredDomainOnce &&
          !params.from &&
          (message.includes('verify a domain') || message.includes('onboarding@resend.dev'))
        ) {
          recoveredDomainOnce = true;
          await this.syncVerifiedDomains(true);
          const refreshedFrom = this.resolveFromAddress(params.purpose || 'app');
          if (refreshedFrom !== from) {
            from = refreshedFrom;
            basePayload.from = refreshedFrom;
            continue;
          }
        }

        const isRetryable = statusCode === 429 || (typeof statusCode === 'number' && statusCode >= 500);

        if (!isRetryable || attempt === maxAttempts) {
          this.logger.warn(`[RESEND ERROR] Status: ${statusCode ?? 'N/A'} | ${message}`);
          return { delivered: false, live: true, errorMessage: message, fromUsed: from };
        }
      } catch (err: any) {
        if (attempt === maxAttempts) {
          this.logger.warn(`[RESEND NETWORK ERROR] ${err?.message}`);
          return { delivered: false, live: true, errorMessage: err?.message, fromUsed: from };
        }
      }

      await new Promise((resolve) => setTimeout(resolve, attempt * 350));
    }

    return { delivered: false, live: true, fromUsed: from };
  }

  async createOrSubscribeContact(params: {
    email: string;
    firstName?: string;
    lastName?: string;
    segmentId?: string;
    unsubscribed?: boolean;
  }): Promise<{ created: boolean; live: boolean; contactId?: string; errorMessage?: string }> {
    const resolvedSegmentId =
      params.segmentId || this.configService.get<string>('RESEND_MARKETING_SEGMENT_ID')?.trim();

    if (!this.client) {
      this.logger.log(`[RESEND CONTACTS SANDBOX] Subscribed ${params.email}`);
      return { created: true, live: false, contactId: `sandbox_contact_${Date.now()}` };
    }

    const { data, error } = await this.client.contacts.create({
      email: params.email,
      ...(params.firstName ? { firstName: params.firstName } : {}),
      ...(params.lastName ? { lastName: params.lastName } : {}),
      unsubscribed: params.unsubscribed ?? false,
      ...(resolvedSegmentId ? { segments: [{ id: resolvedSegmentId }] } : {}),
    });

    if (error) {
      this.logger.warn(`[RESEND CONTACTS ERROR] ${error.message}`);
      return { created: false, live: true, errorMessage: error.message };
    }

    return { created: true, live: true, contactId: data?.id };
  }

  async markContactUnsubscribed(email: string): Promise<{ updated: boolean; live: boolean }> {
    if (!this.client) {
      return { updated: true, live: false };
    }

    const { error } = await this.client.contacts.update({
      email,
      unsubscribed: true,
    });
    if (error) {
      this.logger.warn(`[RESEND UNSUBSCRIBE ERROR] ${email}: ${error.message}`);
      return { updated: false, live: true };
    }
    return { updated: true, live: true };
  }

  async createBroadcast(params: {
    segmentId?: string;
    subject: string;
    html: string;
    from?: string;
    send?: boolean;
    scheduledAt?: string;
  }): Promise<{ created: boolean; live: boolean; broadcastId?: string; errorMessage?: string }> {
    const segmentId =
      params.segmentId || this.configService.get<string>('RESEND_MARKETING_SEGMENT_ID')?.trim();

    if (!segmentId) {
      return {
        created: false,
        live: Boolean(this.client),
        errorMessage: 'RESEND_MARKETING_SEGMENT_ID or segment_id is required to create a broadcast.',
      };
    }

    const htmlWithUnsubscribe = params.html.includes('RESEND_UNSUBSCRIBE_URL')
      ? params.html
      : `${params.html}<p style="font-size:12px;color:#747679;margin-top:24px;">To stop receiving health updates, <a href="{{{RESEND_UNSUBSCRIBE_URL}}}">unsubscribe here</a>.</p>`;

    const from = params.from || this.resolveFromAddress('marketing');

    if (!this.client) {
      this.logger.log(`[RESEND BROADCAST SANDBOX] Segment: ${segmentId} | Subject: ${params.subject}`);
      return { created: true, live: false, broadcastId: `sandbox_bcast_${Date.now()}` };
    }

    const payload = params.send
      ? {
          segmentId,
          from,
          subject: params.subject,
          html: htmlWithUnsubscribe,
          send: true as const,
          ...(params.scheduledAt ? { scheduledAt: params.scheduledAt } : {}),
        }
      : {
          segmentId,
          from,
          subject: params.subject,
          html: htmlWithUnsubscribe,
        };

    const { data, error } = await this.client.broadcasts.create(payload);

    if (error) {
      this.logger.warn(`[RESEND BROADCAST ERROR] ${error.message}`);
      return { created: false, live: true, errorMessage: error.message };
    }

    return { created: true, live: true, broadcastId: data?.id };
  }

  verifyWebhook(params: {
    rawPayload: string;
    svixId?: string;
    svixTimestamp?: string;
    svixSignature?: string;
  }): { valid: boolean; event?: any } {
    const webhookSecret = this.configService.get<string>('RESEND_WEBHOOK_SECRET')?.trim();
    if (!webhookSecret) {
      if (process.env.NODE_ENV === 'production') {
        return { valid: false };
      }
      try {
        return { valid: true, event: JSON.parse(params.rawPayload || '{}') };
      } catch {
        return { valid: false };
      }
    }

    if (!this.client || !params.svixId || !params.svixTimestamp || !params.svixSignature) {
      return { valid: false };
    }

    try {
      const event = this.client.webhooks.verify({
        payload: params.rawPayload,
        headers: {
          id: params.svixId,
          timestamp: params.svixTimestamp,
          signature: params.svixSignature,
        },
        webhookSecret,
      });
      return { valid: true, event };
    } catch (err: any) {
      this.logger.warn(`Resend webhook signature verification failed: ${err?.message}`);
      return { valid: false };
    }
  }
}
