import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service';

@Global()
@Module({
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: async (configService: ConfigService) => {
        const Redis = await import('ioredis').then((m) => m.default);
        const redisUrl = configService.get<string>('app.redis.url', 'redis://localhost:6379');
        const client = new Redis(redisUrl, {
          maxRetriesPerRequest: 1,
          enableOfflineQueue: false,
          retryStrategy: () => null,
          lazyConnect: true,
        });
        client.on('connect', () => console.log('✅ Redis connected'));
        client.on('error', () => {
          // Handled gracefully by RedisService in-memory fallback when Redis is offline
        });
        client.connect().catch(() => {
          console.warn('⚠️  Redis unavailable — using in-memory fallback cache');
        });
        return client;
      },
      inject: [ConfigService],
    },
    RedisService,
  ],
  exports: ['REDIS_CLIENT', RedisService],
})
export class RedisModule {}
