import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getDashboardKpis() {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalOrders,
      monthOrders,
      todayOrders,
      totalCustomers,
      lowStockCount,
      recentOrders,
      revenueAgg,
    ] = await Promise.all([
      this.prisma.order.count({ where: { status: { notIn: ['PAYMENT_FAILED', 'CANCELLED'] } } }),
      this.prisma.order.count({
        where: { createdAt: { gte: startOfMonth }, status: { notIn: ['PAYMENT_FAILED', 'CANCELLED'] } },
      }),
      this.prisma.order.count({
        where: { createdAt: { gte: startOfToday }, status: { notIn: ['PAYMENT_FAILED', 'CANCELLED'] } },
      }),
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.inventory.count({ where: { quantityAvailable: { lte: 5 } } }),
      this.prisma.order.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true, email: true } } },
      }),
      this.prisma.order.aggregate({
        where: { status: { notIn: ['PAYMENT_FAILED', 'CANCELLED'] } },
        _sum: { totalPaise: true },
        _avg: { totalPaise: true },
      }),
    ]);

    return {
      totalRevenuePaise: revenueAgg._sum.totalPaise ?? 0,
      averageOrderValuePaise: Math.round(revenueAgg._avg.totalPaise ?? 0),
      totalOrders,
      monthOrders,
      todayOrders,
      totalCustomers,
      lowStockCount,
      recentOrders,
    };
  }
}
