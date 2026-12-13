import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { StorageService, type StorageFolder } from '../common/storage/storage.service';

/**
 * Encrypted object storage adapter supporting Cloudflare R2 (S3-compatible) and AWS S3,
 * with local StorageService fallback when credentials are not configured.
 */
@Injectable()
export class S3Adapter {
  private readonly logger = new Logger(S3Adapter.name);
  private readonly client: S3Client | null;
  private readonly bucket: string;
  private readonly endpoint?: string;
  private readonly isR2: boolean;
  private readonly configWarning?: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly storageService: StorageService,
  ) {
    const accessKeyId =
      this.configService.get<string>('CLOUDFLARE_R2_ACCESS_KEY_ID')?.trim() ||
      this.configService.get<string>('AWS_ACCESS_KEY_ID')?.trim();
    const secretAccessKey =
      this.configService.get<string>('CLOUDFLARE_R2_SECRET_ACCESS_KEY')?.trim() ||
      this.configService.get<string>('AWS_SECRET_ACCESS_KEY')?.trim();

    let endpoint =
      this.configService.get<string>('CLOUDFLARE_R2_ENDPOINT')?.trim() ||
      this.configService.get<string>('S3_ENDPOINT')?.trim() ||
      undefined;

    const rawBucket =
      this.configService.get<string>('CLOUDFLARE_R2_BUCKET')?.trim() ||
      this.configService.get<string>('AWS_S3_BUCKET')?.trim() ||
      'manga-healthcare-documents';

    let bucket = rawBucket;
    if (rawBucket.startsWith('https://') || rawBucket.startsWith('http://')) {
      try {
        const parsed = new URL(rawBucket);
        endpoint = endpoint || parsed.origin;
        const pathBucket = parsed.pathname.replace(/^\/+|\/+$/g, '');
        bucket = pathBucket || 'manga-healthcare-documents';
      } catch {
        // Keep rawBucket if URL parsing fails
      }
    }

    this.bucket = bucket;
    this.endpoint = endpoint;
    this.isR2 = Boolean(
      endpoint?.includes('r2.cloudflarestorage.com') ||
        this.configService.get<string>('CLOUDFLARE_R2_BUCKET')?.trim(),
    );

    const rawRegion =
      this.configService.get<string>('CLOUDFLARE_REGION')?.trim() ||
      this.configService.get<string>('AWS_REGION')?.trim() ||
      'eu-west-1';
    const region = this.isR2 ? 'auto' : rawRegion;

    const hasValidKeys =
      Boolean(accessKeyId && secretAccessKey) &&
      accessKeyId !== '...' &&
      secretAccessKey !== '...';

    if (hasValidKeys) {
      this.client = new S3Client({
        region,
        ...(endpoint ? { endpoint, forcePathStyle: true } : {}),
        credentials: {
          accessKeyId: accessKeyId!,
          secretAccessKey: secretAccessKey!,
        },
      });
    } else {
      this.client = null;
      if (this.isR2 || this.configService.get<string>('CLOUDFLARE_R2_BUCKET')?.trim()) {
        this.configWarning =
          'Cloudflare R2 bucket URL is set, but CLOUDFLARE_R2_ACCESS_KEY_ID and CLOUDFLARE_R2_SECRET_ACCESS_KEY are missing.';
      }
    }
  }

  isConfigured(): boolean {
    return this.client !== null;
  }

  getConfigurationStatus(): {
    configured: boolean;
    provider: 'cloudflare-r2' | 'aws-s3' | 'local-fallback';
    bucket: string;
    endpoint: string | null;
    warning?: string;
  } {
    return {
      configured: this.client !== null,
      provider: this.client ? (this.isR2 ? 'cloudflare-r2' : 'aws-s3') : 'local-fallback',
      bucket: this.bucket,
      endpoint: this.endpoint || null,
      ...(this.configWarning ? { warning: this.configWarning } : {}),
    };
  }

  async uploadEncryptedFile(
    folder: StorageFolder,
    fileName: string,
    buffer: Buffer,
    contentType: string,
  ): Promise<string> {
    if (!this.client) {
      return this.storageService.saveFile(folder, fileName, buffer);
    }

    const key = `${folder}/${fileName}`;
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: buffer,
          ContentType: contentType,
          ...(!this.isR2 ? { ServerSideEncryption: 'AES256' } : {}),
        }),
      );
      return `s3://${this.bucket}/${key}`;
    } catch (err: any) {
      this.logger.warn(`Object storage upload failed (${err?.message}); falling back to local path.`);
      return this.storageService.saveFile(folder, fileName, buffer);
    }
  }

  async createPresignedUploadUrl(
    folder: StorageFolder,
    fileName: string,
    contentType = 'image/jpeg',
  ): Promise<{ upload_url: string; file_key: string; expires_in_seconds: number; s3_enabled: boolean }> {
    const key = `${folder}/${fileName}`;
    if (!this.client) {
      return {
        upload_url: `/api/v1/consultations/documents/local/${key}`,
        file_key: key,
        expires_in_seconds: 300,
        s3_enabled: false,
      };
    }

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
      ...(!this.isR2 ? { ServerSideEncryption: 'AES256' } : {}),
    });
    const uploadUrl = await getSignedUrl(this.client, command, { expiresIn: 300 });
    return {
      upload_url: uploadUrl,
      file_key: key,
      expires_in_seconds: 300,
      s3_enabled: true,
    };
  }

  async createPresignedDownloadUrl(storedUrl: string, fallbackRoute: string): Promise<string> {
    if (!this.client || !storedUrl.startsWith('s3://')) {
      return storedUrl || fallbackRoute;
    }

    const withoutScheme = storedUrl.replace(/^s3:\/\//, '');
    const slashIdx = withoutScheme.indexOf('/');
    const key = slashIdx >= 0 ? withoutScheme.slice(slashIdx + 1) : withoutScheme;

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    return getSignedUrl(this.client, command, { expiresIn: 900 });
  }

  async getFileBuffer(storedUrl: string): Promise<Buffer | null> {
    if (!this.client || !storedUrl.startsWith('s3://')) {
      return null;
    }
    const withoutScheme = storedUrl.replace(/^s3:\/\//, '');
    const slashIdx = withoutScheme.indexOf('/');
    const key = slashIdx >= 0 ? withoutScheme.slice(slashIdx + 1) : withoutScheme;
    try {
      const response = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
      if (!response.Body) return null;
      const chunks: Uint8Array[] = [];
      for await (const chunk of response.Body as AsyncIterable<Uint8Array>) {
        chunks.push(chunk);
      }
      return Buffer.concat(chunks);
    } catch (err: any) {
      this.logger.warn(`Failed to fetch R2 object buffer for ${key}: ${err?.message}`);
      return null;
    }
  }
}
