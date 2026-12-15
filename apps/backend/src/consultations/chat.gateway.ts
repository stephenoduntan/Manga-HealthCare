import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Server as HttpServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { PrismaService } from '../common/prisma/prisma.service';

interface ChatClient {
  socket: WebSocket;
  roomId: string;
  userId: string;
  role: string;
}

/**
 * Authenticated WebSocket gateway mounted at `/chat` (wss://api.mangahealthcare.com/chat).
 * Verifies JWT token on connection and checks consultation participant membership.
 */
@Injectable()
export class ConsultationChatGateway {
  private readonly logger = new Logger(ConsultationChatGateway.name);
  private wss: WebSocketServer | null = null;
  private rooms = new Map<string, Set<ChatClient>>();
  private readonly jwtVerifier: JwtService;

  constructor(
    @Optional() private readonly configService?: ConfigService,
    @Optional() private readonly prisma?: PrismaService,
  ) {
    const secret = this.configService?.get<string>('JWT_SECRET')?.trim();
    if (process.env.NODE_ENV === 'production' && !secret) {
      throw new Error('JWT_SECRET environment variable must be configured in production.');
    }
    this.jwtVerifier = new JwtService({ secret: secret || 'manga-healthcare-jwt-secret-key-2026' });
  }

  private async isAuthorizedForRoom(roomId: string, userId: string, role: string): Promise<boolean> {
    if (!this.prisma?.isConnected || role === 'ADMIN') return true;
    const consultation = await this.prisma.consultation
      .findFirst({
        where: { OR: [{ id: roomId }, { booking_id: roomId }] },
        include: { booking: { select: { patient_id: true, doctor_id: true } } },
      })
      .catch(() => null);
    if (!consultation?.booking) {
      const booking = await this.prisma.booking
        .findUnique({
          where: { id: roomId },
          select: { patient_id: true, doctor_id: true },
        })
        .catch(() => null);
      if (!booking) return false;
      return booking.patient_id === userId || booking.doctor_id === userId;
    }
    return (
      consultation.booking.patient_id === userId ||
      consultation.booking.doctor_id === userId
    );
  }

  attach(httpServer: HttpServer): void {
    if (this.wss) return;
    this.wss = new WebSocketServer({ server: httpServer, path: '/chat' });

    this.wss.on('connection', async (socket, req) => {
      const url = new URL(req.url || '/chat', 'http://localhost');
      const roomId = url.searchParams.get('room') || '';
      const rawAuthHeader = String(req.headers?.authorization || '');
      const headerToken = rawAuthHeader.toLowerCase().startsWith('bearer ')
        ? rawAuthHeader.slice(7).trim()
        : '';
      const token = url.searchParams.get('token') || headerToken;

      if (!token || !roomId) {
        socket.close(4401, 'Missing authentication token or consultation room ID');
        return;
      }

      let verified: { sub?: string; role?: string } | null = null;
      try {
        verified = this.jwtVerifier.verify(token);
      } catch {
        socket.close(4401, 'Invalid or expired authentication token');
        return;
      }

      const userId = String(verified?.sub || '');
      const role = String(verified?.role || 'PATIENT');
      if (!userId) {
        socket.close(4401, 'Unauthorized');
        return;
      }

      if (this.prisma?.isConnected) {
        const dbUser = await this.prisma.user
          .findUnique({ where: { id: userId }, select: { is_suspended: true } })
          .catch(() => null);
        if (!dbUser || dbUser.is_suspended) {
          socket.close(4401, 'Account unavailable or suspended');
          return;
        }
      }

      const permitted = await this.isAuthorizedForRoom(roomId, userId, role);
      if (!permitted) {
        socket.close(4403, 'Not authorized for this consultation room');
        return;
      }

      const client: ChatClient = { socket, roomId, userId, role };
      this.joinRoom(roomId, client);

      socket.send(
        JSON.stringify({
          event: 'connected',
          room: roomId,
          timestamp: new Date().toISOString(),
        }),
      );

      socket.on('message', async (raw) => {
        try {
          const parsed = JSON.parse(raw.toString()) as {
            event?: string;
            room?: string;
            payload?: unknown;
          };
          const targetRoom = parsed.room || client.roomId;
          if (targetRoom !== client.roomId) {
            const canSwitch = await this.isAuthorizedForRoom(targetRoom, client.userId, client.role);
            if (!canSwitch) {
              socket.send(JSON.stringify({ event: 'error', message: 'Forbidden room access' }));
              return;
            }
          }
          if (parsed.event === 'join_room' && parsed.room) {
            this.leaveRoom(client);
            client.roomId = parsed.room;
            this.joinRoom(parsed.room, client);
            return;
          }

          this.broadcast(targetRoom, {
            event: parsed.event || 'chat_message',
            sender_id: client.userId,
            sender_role: client.role,
            room: targetRoom,
            payload: parsed.payload ?? null,
            timestamp: new Date().toISOString(),
          });
        } catch {
          socket.send(JSON.stringify({ event: 'error', message: 'Invalid JSON payload' }));
        }
      });

      socket.on('close', () => {
        this.leaveRoom(client);
      });
    });

    this.logger.log('Authenticated WebSocket chat gateway attached at /chat');
  }

  broadcast(roomId: string, message: Record<string, unknown>): void {
    const clients = this.rooms.get(roomId);
    if (!clients) return;
    const serialized = JSON.stringify(message);
    for (const c of clients) {
      if (c.socket.readyState === WebSocket.OPEN) {
        c.socket.send(serialized);
      }
    }
  }

  private joinRoom(roomId: string, client: ChatClient): void {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new Set());
    }
    this.rooms.get(roomId)!.add(client);
  }

  private leaveRoom(client: ChatClient): void {
    const clients = this.rooms.get(client.roomId);
    if (!clients) return;
    clients.delete(client);
    if (clients.size === 0) {
      this.rooms.delete(client.roomId);
    }
  }
}
