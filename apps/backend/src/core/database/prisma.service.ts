import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'stdout', level: 'info' },
        { emit: 'stdout', level: 'warn' },
        { emit: 'stdout', level: 'error' },
      ],
      errorFormat: 'colorless',
    });
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Database connected successfully');

    // Log slow queries in development
    if (process.env.NODE_ENV === 'development') {
      this.$on('query' as never, (event: { duration: number; query: string }) => {
        if (event.duration > 100) {
          this.logger.warn(`Slow query (${event.duration}ms): ${event.query.substring(0, 200)}`);
        }
      });
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Database disconnected');
  }

  /**
   * Soft delete helper: sets deleted_at timestamp
   */
  async softDelete(model: string, id: string): Promise<void> {
    await (this as unknown as Record<string, { update: (args: object) => Promise<unknown> }>)[model].update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
