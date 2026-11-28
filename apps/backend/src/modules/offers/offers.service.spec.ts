import { OffersService } from './offers.service';
import { OfferAppliesTo, OfferType } from '@prisma/client';

describe('OffersService', () => {
  const mockPrisma = {
    offer: {
      findMany: jest.fn(),
    },
  };

  let service: OffersService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new OffersService(mockPrisma as never);
  });

  it('calculates percentage offer with maxDiscount cap', async () => {
    mockPrisma.offer.findMany.mockResolvedValue([
      {
        id: 'o1',
        name: 'Summer 20%',
        type: OfferType.PERCENTAGE,
        appliesTo: OfferAppliesTo.ALL,
        value: 20,
        minOrderPaise: 100000,
        maxDiscountPaise: 30000,
        isStackable: false,
        products: [],
        categories: [],
        collections: [],
      },
    ]);

    const discount = await service.calculateOfferDiscount(
      [{ productId: 'p1', categoryId: 'c1', quantity: 2, unitPricePaise: 100000 }],
      200000,
    );
    expect(discount).toBe(30000); // 20% of 200000 = 40000, capped at 30000
  });

  it('calculates Buy 2 Get 1 Free correctly', async () => {
    mockPrisma.offer.findMany.mockResolvedValue([
      {
        id: 'o2',
        name: 'B2G1',
        type: OfferType.BUY_X_GET_Y,
        appliesTo: OfferAppliesTo.CATEGORIES,
        value: 0,
        buyQuantity: 2,
        getQuantity: 1,
        minOrderPaise: null,
        maxDiscountPaise: null,
        isStackable: false,
        products: [],
        categories: [{ categoryId: 'c1' }],
        collections: [],
      },
    ]);

    const discount = await service.calculateOfferDiscount(
      [{ productId: 'p1', categoryId: 'c1', quantity: 3, unitPricePaise: 149900 }],
      449700,
    );
    expect(discount).toBe(149900);
  });
});
