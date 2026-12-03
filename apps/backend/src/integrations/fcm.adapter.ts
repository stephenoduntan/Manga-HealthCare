import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

/**
 * Firebase Cloud Messaging (FCM HTTP v1) push notification adapter.
 * Supports Service Account OAuth2 token minting (FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY)
 * or FIREBASE_SERVICE_ACCOUNT_JSON, as well as direct FIREBASE_ACCESS_TOKEN.
 */
@Injectable()
export class FcmAdapter {
  private readonly logger = new Logger(FcmAdapter.name);
  private cachedToken: { token: string; expiresAtMs: number } | null = null;

  constructor(private readonly configService: ConfigService) {}

  private parseServiceAccount(): {
    projectId?: string;
    clientEmail?: string;
    privateKey?: string;
    isWebAppId: boolean;
  } {
    const rawJson = this.configService.get<string>('FIREBASE_SERVICE_ACCOUNT_JSON')?.trim();
    if (rawJson) {
      try {
        const parsed = JSON.parse(rawJson);
        const projectId = typeof parsed.project_id === 'string' ? parsed.project_id.trim() : undefined;
        return {
          projectId,
          clientEmail: typeof parsed.client_email === 'string' ? parsed.client_email.trim() : undefined,
          privateKey:
            typeof parsed.private_key === 'string'
              ? parsed.private_key.replace(/\\n/g, '\n')
              : undefined,
          isWebAppId: Boolean(projectId && projectId.startsWith('1:')),
        };
      } catch {
        this.logger.warn('Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON.');
      }
    }

    const projectId = this.configService.get<string>('FIREBASE_PROJECT_ID')?.trim();
    const clientEmail = this.configService.get<string>('FIREBASE_CLIENT_EMAIL')?.trim();
    const rawKey = this.configService.get<string>('FIREBASE_PRIVATE_KEY')?.trim();
    const privateKey = rawKey ? rawKey.replace(/\\n/g, '\n') : undefined;

    return {
      projectId,
      clientEmail,
      privateKey,
      isWebAppId: Boolean(projectId && projectId.startsWith('1:')),
    };
  }

  getConfigurationStatus(): {
    configured: boolean;
    project_id_set: boolean;
    service_account_set: boolean;
    warning?: string;
  } {
    const { projectId, clientEmail, privateKey, isWebAppId } = this.parseServiceAccount();
    const staticAccessToken = this.configService.get<string>('FIREBASE_ACCESS_TOKEN')?.trim();
    const hasValidProjectId = Boolean(projectId && !isWebAppId);
    const hasServiceAccount = Boolean(clientEmail && privateKey);
    const configured = hasValidProjectId && (hasServiceAccount || Boolean(staticAccessToken));

    let warning: string | undefined;
    if (isWebAppId) {
      warning =
        'FIREBASE_PROJECT_ID contains a Firebase Web App ID (1:...) instead of the Project ID slug, and Admin Service Account credentials (FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) are missing.';
    } else if (projectId && !hasServiceAccount && !staticAccessToken) {
      warning =
        'FIREBASE_PROJECT_ID is set, but FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY (or FIREBASE_ACCESS_TOKEN) is missing for backend FCM HTTP v1.';
    }

    return {
      configured,
      project_id_set: hasValidProjectId,
      service_account_set: hasServiceAccount,
      ...(warning ? { warning } : {}),
    };
  }

  isConfigured(): boolean {
    return this.getConfigurationStatus().configured;
  }

  private async getAccessToken(): Promise<{ projectId: string; accessToken: string } | null> {
    const { projectId, clientEmail, privateKey, isWebAppId } = this.parseServiceAccount();
    if (!projectId || isWebAppId) {
      return null;
    }

    const staticAccessToken = this.configService.get<string>('FIREBASE_ACCESS_TOKEN')?.trim();
    if (staticAccessToken) {
      return { projectId, accessToken: staticAccessToken };
    }

    if (!clientEmail || !privateKey) {
      return null;
    }

    if (this.cachedToken && Date.now() < this.cachedToken.expiresAtMs - 60_000) {
      return { projectId, accessToken: this.cachedToken.token };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claim = Buffer.from(
      JSON.stringify({
        iss: clientEmail,
        scope: 'https://www.googleapis.com/auth/firebase.messaging',
        aud: 'https://oauth2.googleapis.com/token',
        iat: nowSec,
        exp: nowSec + 3600,
      }),
    ).toString('base64url');

    const signature = crypto
      .createSign('RSA-SHA256')
      .update(`${header}.${claim}`)
      .sign(privateKey, 'base64url');

    const assertion = `${header}.${claim}.${signature}`;
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });
    const json: any = await res.json().catch(() => null);
    if (!res.ok || !json?.access_token) {
      this.logger.warn(`Firebase OAuth2 token exchange failed (${res.status}): ${json?.error_description || json?.error}`);
      return null;
    }

    const expiresInSec = Number(json.expires_in) || 3600;
    this.cachedToken = {
      token: json.access_token,
      expiresAtMs: Date.now() + expiresInSec * 1000,
    };
    return { projectId, accessToken: json.access_token };
  }

  async sendPush(params: {
    token?: string | null;
    topic?: string;
    title: string;
    body: string;
    data?: Record<string, string>;
  }): Promise<{ delivered: boolean; live: boolean }> {
    if (!params.token && !params.topic) {
      this.logger.log(`[FCM SANDBOX] "${params.title}" — ${params.body}`);
      return { delivered: true, live: false };
    }

    try {
      const creds = await this.getAccessToken();
      if (!creds) {
        this.logger.log(`[FCM SANDBOX] "${params.title}" — ${params.body}`);
        return { delivered: true, live: false };
      }

      const messagePayload: Record<string, unknown> = {
        notification: { title: params.title, body: params.body },
        data: params.data || {},
      };
      if (params.token) {
        messagePayload.token = params.token;
      } else if (params.topic) {
        messagePayload.topic = params.topic;
      }

      const response = await fetch(
        `https://fcm.googleapis.com/v1/projects/${creds.projectId}/messages:send`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${creds.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ message: messagePayload }),
        },
      );
      return { delivered: response.ok, live: true };
    } catch (err: any) {
      this.logger.warn(`FCM push failed: ${err?.message}`);
      return { delivered: false, live: true };
    }
  }
}
