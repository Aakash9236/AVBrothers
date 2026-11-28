import { Injectable, Inject } from '@nestjs/common';
import type { Redis } from 'ioredis';

@Injectable()
export class RedisService {
  private readonly memoryFallback = new Map<string, { value: string; expiresAt?: number }>();

  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {}

  private get isReady(): boolean {
    return this.redis.status === 'ready';
  }

  async get(key: string): Promise<string | null> {
    if (this.isReady) {
      try {
        return await this.redis.get(key);
      } catch {
        // fallback below
      }
    }
    const entry = this.memoryFallback.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.memoryFallback.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (this.isReady) {
      try {
        if (ttlSeconds) {
          await this.redis.setex(key, ttlSeconds, value);
        } else {
          await this.redis.set(key, value);
        }
        return;
      } catch {
        // fallback below
      }
    }
    this.memoryFallback.set(key, {
      value,
      expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined,
    });
  }

  async getJson<T>(key: string): Promise<T | null> {
    const data = await this.get(key);
    if (!data) return null;
    try {
      return JSON.parse(data) as T;
    } catch {
      return null;
    }
  }

  async setJson<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    await this.set(key, JSON.stringify(value), ttlSeconds);
  }

  async del(key: string): Promise<void> {
    this.memoryFallback.delete(key);
    if (this.isReady) {
      await this.redis.del(key).catch(() => {});
    }
  }

  async delPattern(pattern: string): Promise<void> {
    const prefix = pattern.replace(/\*$/, '');
    for (const k of this.memoryFallback.keys()) {
      if (k.startsWith(prefix)) this.memoryFallback.delete(k);
    }
    if (this.isReady) {
      const keys = await this.redis.keys(pattern).catch(() => []);
      if (keys.length > 0) {
        await this.redis.del(...keys).catch(() => {});
      }
    }
  }

  async exists(key: string): Promise<boolean> {
    return (await this.get(key)) !== null;
  }

  async incr(key: string): Promise<number> {
    if (this.isReady) {
      try {
        return await this.redis.incr(key);
      } catch {
        // fallback below
      }
    }
    const next = Number((await this.get(key)) || '0') + 1;
    await this.set(key, String(next));
    return next;
  }

  async expire(key: string, seconds: number): Promise<void> {
    if (this.isReady) {
      await this.redis.expire(key, seconds).catch(() => {});
    }
  }

  async cacheOrFetch<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttlSeconds: number = 300,
  ): Promise<T> {
    const cached = await this.getJson<T>(key);
    if (cached !== null) return cached;
    const fresh = await fetchFn();
    await this.setJson(key, fresh, ttlSeconds);
    return fresh;
  }
}
