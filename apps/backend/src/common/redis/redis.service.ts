import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private isRedisConnected = false;
  private readonly keyPrefix: string;

  // In-memory fallback stores
  private memoryStore = new Map<string, { value: string; expiresAt?: number }>();
  private memoryQueues = new Map<string, any[]>();

  constructor(private configService: ConfigService) {
    const explicitPrefix = configService.get<string>('REDIS_KEY_PREFIX')?.trim();
    this.keyPrefix =
      explicitPrefix || (process.env.NODE_ENV === 'production' ? 'prod:' : 'dev:');
  }

  private prefixedKey(key: string): string {
    if (key.startsWith(this.keyPrefix)) return key;
    return `${this.keyPrefix}${key}`;
  }

  async onModuleInit() {
    if (process.env.NODE_ENV === 'test' || Boolean(process.env.JEST_WORKER_ID)) {
      this.isRedisConnected = false;
      this.client = null;
      return;
    }

    const rawUrl = this.configService.get<string>('REDIS_URL');
    const redisUrl = rawUrl?.trim().replace(/^['"]+|['"]+$/g, '');
    if (redisUrl && !redisUrl.includes('localhost:6379')) {
      try {
        this.client = new Redis(redisUrl, {
          lazyConnect: true,
          maxRetriesPerRequest: 3,
          connectTimeout: 10000,
          ...(redisUrl.startsWith('rediss://') ? { tls: {} } : {}),
        });

        await this.client.connect();
        this.isRedisConnected = true;
        this.logger.log('Connected to remote Redis instance successfully.');
      } catch (err: any) {
        this.logger.warn(`Redis connection failed (${err?.message}). Using resilient in-memory fallback.`);
        this.isRedisConnected = false;
        this.client = null;
      }
    } else {
      this.logger.log('Using in-memory store for OTP & Queue state (development/testing mode).');
    }
  }

  get isConnected(): boolean {
    return this.isRedisConnected;
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit();
    }
  }

  async get(key: string): Promise<string | null> {
    const fullKey = this.prefixedKey(key);
    if (this.isRedisConnected && this.client) {
      try {
        return await this.client.get(fullKey);
      } catch (e) {
        this.logger.error(`Redis GET error for key ${fullKey}, falling back to memory:`, e);
      }
    }

    const item = this.memoryStore.get(fullKey);
    if (!item) return null;
    if (item.expiresAt && Date.now() > item.expiresAt) {
      this.memoryStore.delete(fullKey);
      return null;
    }
    return item.value;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    const fullKey = this.prefixedKey(key);
    if (this.isRedisConnected && this.client) {
      try {
        if (ttlSeconds) {
          await this.client.set(fullKey, value, 'EX', ttlSeconds);
        } else {
          await this.client.set(fullKey, value);
        }
        return;
      } catch (e) {
        this.logger.error(`Redis SET error for key ${fullKey}, falling back to memory:`, e);
      }
    }

    const expiresAt = ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined;
    this.memoryStore.set(fullKey, { value, expiresAt });
  }

  async del(key: string): Promise<void> {
    const fullKey = this.prefixedKey(key);
    if (this.isRedisConnected && this.client) {
      try {
        await this.client.del(fullKey);
        return;
      } catch (e) {
        this.logger.error(`Redis DEL error for key ${fullKey}, falling back to memory:`, e);
      }
    }
    this.memoryStore.delete(fullKey);
  }

  // Queue Operations for Instant Lobby ("Talk to Doctor Now")
  async pushQueue(queueName: string, item: any): Promise<number> {
    const fullQueue = this.prefixedKey(queueName);
    const payload = typeof item === 'string' ? item : JSON.stringify(item);

    if (this.isRedisConnected && this.client) {
      try {
        return await this.client.rpush(fullQueue, payload);
      } catch (e) {
        this.logger.error(`Redis RPUSH error for queue ${fullQueue}:`, e);
      }
    }

    if (!this.memoryQueues.has(fullQueue)) {
      this.memoryQueues.set(fullQueue, []);
    }
    const q = this.memoryQueues.get(fullQueue)!;
    q.push(payload);
    return q.length;
  }

  async popQueue(queueName: string): Promise<any | null> {
    const fullQueue = this.prefixedKey(queueName);
    if (this.isRedisConnected && this.client) {
      try {
        const item = await this.client.lpop(fullQueue);
        if (!item) return null;
        try {
          return JSON.parse(item);
        } catch {
          return item;
        }
      } catch (e) {
        this.logger.error(`Redis LPOP error for queue ${fullQueue}:`, e);
      }
    }

    const q = this.memoryQueues.get(fullQueue);
    if (!q || q.length === 0) return null;
    const item = q.shift();
    try {
      return JSON.parse(item);
    } catch {
      return item;
    }
  }

  async getQueue(queueName: string): Promise<any[]> {
    const fullQueue = this.prefixedKey(queueName);
    if (this.isRedisConnected && this.client) {
      try {
        const items = await this.client.lrange(fullQueue, 0, -1);
        return items.map((i) => {
          try {
            return JSON.parse(i);
          } catch {
            return i;
          }
        });
      } catch (e) {
        this.logger.error(`Redis LRANGE error for queue ${fullQueue}:`, e);
      }
    }

    const q = this.memoryQueues.get(fullQueue) || [];
    return q.map((i) => {
      try {
        return JSON.parse(i);
      } catch {
        return i;
      }
    });
  }

  async getQueueLength(queueName: string): Promise<number> {
    const fullQueue = this.prefixedKey(queueName);
    if (this.isRedisConnected && this.client) {
      try {
        return await this.client.llen(fullQueue);
      } catch (e) {
        this.logger.error(`Redis LLEN error for queue ${fullQueue}:`, e);
      }
    }

    const q = this.memoryQueues.get(fullQueue);
    return q ? q.length : 0;
  }

  async removeFromQueue(queueName: string, identifierKey: string, identifierValue: string): Promise<boolean> {
    const fullQueue = this.prefixedKey(queueName);
    const items = await this.getQueue(queueName);
    const index = items.findIndex((it) => it[identifierKey] === identifierValue);
    if (index === -1) return false;

    if (this.isRedisConnected && this.client) {
      try {
        const raw = JSON.stringify(items[index]);
        await this.client.lrem(fullQueue, 1, raw);
        return true;
      } catch (e) {
        this.logger.error(`Redis LREM error for queue ${fullQueue}:`, e);
      }
    }

    const q = this.memoryQueues.get(fullQueue);
    if (q) {
      q.splice(index, 1);
      return true;
    }
    return false;
  }
}
