import { ConflictException } from '@nestjs/common';
import { PaymentMethod } from '@prisma/client';
import * as crypto from 'crypto';
import { CheckoutService } from './checkout.service';

describe('CheckoutService', () => {
  const mockPrisma = {
    idempotencyRecord: { findUnique: jest.fn(), create: jest.fn() },
    address: { findFirst: jest.fn() },
    payment: { create: jest.fn() },
    $transaction: jest.fn(),
  };
  const mockConfig = { get: jest.fn(() => true) };
  const mockCart = { getOrCreateCart: jest.fn() };
  const mockInventory = { reserveStockInTx: jest.fn(), fulfillOrderReservationsInTx: jest.fn() };
  const mockPayments = { createRazorpayOrder: jest.fn() };
  const mockGst = { calculateInclusiveGst: jest.fn(() => ({ totalTaxPaise: 0, cgstPaise: 0, sgstPaise: 0, igstPaise: 0 })) };
  const mockOutbox = { publishInTx: jest.fn() };

  let service: CheckoutService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CheckoutService(
      mockPrisma as never,
      mockConfig as never,
      mockCart as never,
      mockInventory as never,
      mockPayments as never,
      mockGst as never,
      mockOutbox as never,
    );
  });

  it('returns cached response when Idempotency-Key matches request hash', async () => {
    const dto = { addressId: 'addr-1', paymentMethod: PaymentMethod.COD };
    const hash = crypto
      .createHash('sha256')
      .update(JSON.stringify({ userId: 'u1', addressId: 'addr-1', paymentMethod: PaymentMethod.COD, notes: null }))
      .digest('hex');

    mockPrisma.idempotencyRecord.findUnique.mockResolvedValue({
      key: 'idem-1',
      userId: 'u1',
      requestHash: hash,
      responseBody: { order: { orderNumber: 'AV-202611-123456' }, razorpayOrder: null },
    });

    const result = await service.placeOrder('u1', dto, 'idem-1');
    expect(result).toEqual({ order: { orderNumber: 'AV-202611-123456' }, razorpayOrder: null });
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it('throws ConflictException when Idempotency-Key is reused with different payload', async () => {
    mockPrisma.idempotencyRecord.findUnique.mockResolvedValue({
      key: 'idem-1',
      userId: 'u1',
      requestHash: 'different_hash',
      responseBody: {},
    });

    await expect(
      service.placeOrder('u1', { addressId: 'addr-2', paymentMethod: PaymentMethod.COD }, 'idem-1'),
    ).rejects.toThrow(ConflictException);
  });
});
