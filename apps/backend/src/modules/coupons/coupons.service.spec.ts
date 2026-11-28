import { BadRequestException } from '@nestjs/common';
import { OfferType } from '@prisma/client';
import { CouponsService } from './coupons.service';

describe('CouponsService', () => {
  const mockPrisma = {
    coupon: { findUnique: jest.fn() },
    couponUsage: { count: jest.fn() },
    order: { count: jest.fn() },
  };

  let service: CouponsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CouponsService(mockPrisma as never);
  });

  it('applies percentage coupon with maxDiscount cap for eligible first-time buyer', async () => {
    mockPrisma.coupon.findUnique.mockResolvedValue({
      id: 'c1',
      code: 'WELCOME10',
      type: OfferType.PERCENTAGE,
      value: 10,
      minOrderPaise: 99900,
      maxDiscountPaise: 50000,
      usageLimit: null,
      usageCount: 0,
      perUserLimit: null,
      isFirstOrderOnly: true,
      startDate: null,
      endDate: null,
      isActive: true,
    });
    mockPrisma.order.count.mockResolvedValue(0);

    const result = await service.validateAndCalculateDiscount('WELCOME10', 600000, 'u1');
    expect(result.discountPaise).toBe(50000);
  });

  it('rejects first-order coupon when user has prior orders', async () => {
    mockPrisma.coupon.findUnique.mockResolvedValue({
      id: 'c1',
      code: 'WELCOME10',
      type: OfferType.PERCENTAGE,
      value: 10,
      minOrderPaise: 99900,
      maxDiscountPaise: 50000,
      usageLimit: null,
      usageCount: 0,
      perUserLimit: null,
      isFirstOrderOnly: true,
      startDate: null,
      endDate: null,
      isActive: true,
    });
    mockPrisma.order.count.mockResolvedValue(2);

    await expect(service.validateAndCalculateDiscount('WELCOME10', 200000, 'u1')).rejects.toThrow(
      BadRequestException,
    );
  });
});
