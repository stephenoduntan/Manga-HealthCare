import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as express from 'express';
import { AppModule } from './app.module';
import { ConsultationChatGateway } from './consultations/chat.gateway';

function isAllowedOrigin(origin: string | undefined, configuredOrigins: string[]): boolean {
  if (!origin) return true; // Mobile apps, server-to-server webhooks, curl
  if (configuredOrigins.includes('*') || configuredOrigins.includes(origin)) return true;

  const extraRootDomains = (process.env.ALLOWED_ROOT_DOMAINS || '')
    .split(',')
    .map((d) => d.trim().toLowerCase().replace(/^\.+/, ''))
    .filter(Boolean);
  const rootDomains = ['mangahealthcare.com', ...extraRootDomains];
  const allowVercelPreviews = process.env.ALLOW_VERCEL_PREVIEW_ORIGINS !== 'false';
  const vercelPrefixes = (process.env.ALLOWED_VERCEL_PREFIXES || 'manga-healthcare')
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);

  try {
    const { hostname } = new URL(origin);
    const lowerHost = hostname.toLowerCase();
    const isAllowedVercelPreview =
      allowVercelPreviews &&
      lowerHost.endsWith('.vercel.app') &&
      vercelPrefixes.some((prefix) => lowerHost.startsWith(prefix));
    return (
      rootDomains.some((root) => lowerHost === root || lowerHost.endsWith(`.${root}`)) ||
      isAllowedVercelPreview ||
      lowerHost === 'localhost' ||
      lowerHost === '127.0.0.1' ||
      lowerHost.endsWith('.localhost')
    );
  } catch {
    return false;
  }
}

async function bootstrap() {
  const logger = new Logger('MangaHealthcareAPI');
  const app = await NestFactory.create(AppModule, { rawBody: true });

  // Security headers (Helmet-equivalent baseline)
  app.use((_req: express.Request, res: express.Response, next: express.NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  });

  // Subdomain & deployment CORS whitelist
  const configuredOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (isAllowedOrigin(origin, configuredOrigins)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not permitted by CORS`), false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Triage-Clearance-Token', 'x-device-id'],
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  const port = Number(process.env.PORT) || 4000;
  // Swagger OpenAPI documentation (disabled in production unless explicitly opted in)
  if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_SWAGGER_DOCS === 'true') {
    const config = new DocumentBuilder()
      .setTitle('MANGA HEALTHCARE — Telemedicine Backend API')
      .setDescription(
        'Core clinical backend engine for Manga Healthcare Beta. Supports Auth & OTP, Emergency-Symptom Triage, Instant Lobby Queue, Paystack/Flutterwave Payments, Consultations, Clinical Docs & E-Prescriptions, Partners, Admin Ops, and NDPR Auditing.',
      )
      .setVersion('1.0.0-beta')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
    logger.log(`API Documentation available at http://0.0.0.0:${port}/api/docs`);
  }

  const httpServer = app.getHttpServer();
  app.get(ConsultationChatGateway).attach(httpServer);

  await app.listen(port, '0.0.0.0');
  logger.log(`MANGA HEALTHCARE Backend running on http://0.0.0.0:${port}`);
}

bootstrap();
