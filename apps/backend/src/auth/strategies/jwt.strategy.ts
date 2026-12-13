import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { PrismaService } from '../../common/prisma/prisma.service';
import { parseDeviceSessionMetadata } from '../../common/utils/device.util';

export interface JwtPayload {
  sub: string;
  public_id: string;
  role: string;
  name: string;
  phone: string;
  email?: string;
  telemedicine_consent: boolean;
  ndpr_consent: boolean;
  verification_status?: string;
  rbac_role?: string;
  permissions?: string[];
  iat?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const jwtSecret = configService.get<string>('JWT_SECRET')?.trim();
    if (process.env.NODE_ENV === 'production' && !jwtSecret) {
      throw new Error('JWT_SECRET environment variable must be configured in production.');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtSecret || 'manga-healthcare-jwt-secret-key-2026',
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: JwtPayload) {
    if (!payload || !payload.sub) {
      throw new UnauthorizedException('Invalid or expired authentication token');
    }

    if (this.prisma.isConnected) {
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: {
          doctor_profile: true,
          patient_profile: true,
          partner_profile: true,
          admin_profile: true,
        },
      });

      if (!user) {
        if (process.env.NODE_ENV !== 'test') {
          throw new UnauthorizedException('Account no longer exists. Please sign in again.');
        }
      } else {
        if (user.is_suspended) {
          throw new UnauthorizedException('Your account has been suspended. Contact support.');
        }
        if (user.role === 'ADMIN' && user.admin_profile && !user.admin_profile.is_active) {
          throw new UnauthorizedException('Admin account is deactivated');
        }

        // Enforce device-level and "sign out other devices" revocation
        const issuedAtMs = typeof payload.iat === 'number' ? payload.iat * 1000 : 0;
        if (issuedAtMs > 0) {
          const deviceMeta = parseDeviceSessionMetadata(
            String(req?.headers?.['user-agent'] || ''),
            String(req?.headers?.['x-device-id'] || ''),
          );
          const revocationLogs = await this.prisma.auditLog
            .findMany({
              where: {
                user_id: user.id,
                action: { in: ['USER_DEVICE_SESSION_REVOKED', 'USER_SESSIONS_REVOKED'] },
                timestamp: { gt: new Date(issuedAtMs) },
              },
              orderBy: { timestamp: 'desc' },
              take: 20,
            })
            .catch(() => []);

          for (const log of revocationLogs) {
            if (
              log.action === 'USER_DEVICE_SESSION_REVOKED' &&
              log.target_record === `SESSION_REVOKED:${deviceMeta.id}`
            ) {
              throw new UnauthorizedException(
                'This device session has been signed out. Please log in again.',
              );
            }
            if (log.action === 'USER_SESSIONS_REVOKED') {
              const activeAfterRevoke = await this.prisma.auditLog
                .findFirst({
                  where: {
                    user_id: user.id,
                    action: 'USER_DEVICE_SESSION_ACTIVE',
                    target_record: { contains: `"id":"${deviceMeta.id}"` },
                    timestamp: { gt: log.timestamp },
                  },
                })
                .catch(() => null);
              if (!activeAfterRevoke) {
                throw new UnauthorizedException(
                  'All other device sessions were signed out. Please log in again.',
                );
              }
            }
          }
        }

        return {
          id: user.id,
          public_id: user.public_id,
          role: user.role,
          name: user.name,
          phone: user.phone,
          email: user.email,
          telemedicine_consent: user.telemedicine_consent,
          ndpr_consent: user.ndpr_consent,
          onboarding_tour_completed: user.onboarding_tour_completed,
          is_locum: user.doctor_profile?.is_locum ?? (user.role === 'LOCUM'),
          verification_status:
            user.doctor_profile?.verification_status ??
            user.partner_profile?.verification_status,
          rbac_role: user.admin_profile?.rbac_role ?? payload.rbac_role,
          permissions: user.admin_profile?.permissions ?? payload.permissions ?? [],
        };
      }
    }

    return {
      id: payload.sub,
      public_id: payload.public_id,
      role: payload.role,
      name: payload.name,
      phone: payload.phone,
      email: payload.email,
      telemedicine_consent: payload.telemedicine_consent,
      ndpr_consent: payload.ndpr_consent,
      is_locum: payload.role === 'LOCUM',
      verification_status: payload.verification_status,
      rbac_role: payload.rbac_role,
      permissions: payload.permissions ?? [],
    };
  }
}
