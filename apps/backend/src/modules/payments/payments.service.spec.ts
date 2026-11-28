import * as crypto from 'crypto';
import { PaymentsService } from './payments.service';
import { BadRequestException } from '@nestjs/common';

describe('PaymentsService', () => {
  const mockPrisma = {
    payment: { findUnique: jest.fn(), update: jest.fn() },
    order: { update: jest.fn() },
    orderTimeline: { create: jest.fn() },
    $transaction: jest.fn(),
  };
  const mockConfig = {
    get: jest.fn((key: string) => {
      if (key === 'app.razorpay.keySecret') return 'test_secret_123';
      if (key === 'app.razorpay.webhookSecret') return 'wh_secret_123';
      return '';
    }),
  };
  const mockInventory = {
    fulfillOrderReservationsInTx: jest.fn(),
    releaseOrderReservationsInTx: jest.fn(),
  };
  const mockOutbox = { publishInTx: jest.fn() };

  let service: PaymentsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new PaymentsService(
      mockPrisma as never,
      mockConfig as never,
      mockInventory as never,
      mockOutbox as never,
    );
  });

  it('rejects invalid Razorpay signature', async () => {
    await expect(
      service.verifyClientPayment({
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_456',
        razorpaySignature: 'invalid_sig',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('accepts valid HMAC-SHA256 Razorpay signature', async () => {
    const sig = crypto
      .createHmac('sha256', 'test_secret_123')
      .update('order_123|pay_456')
      .digest('hex');

    mockPrisma.payment.findUnique.mockResolvedValue({
      id: 'p1',
      orderId: 'o1',
      status: 'CAPTURED',
      order: { orderNumber: 'AV-202611-000001' },
    });

    const result = await service.verifyClientPayment({
      razorpayOrderId: 'order_123',
      razorpayPaymentId: 'pay_456',
      razorpaySignature: sig,
    });

    expect(result).toEqual({ verified: true, orderNumber: 'AV-202611-000001' });
  });
});
