import { PrismaClient, AttributeType, ProductStatus, HomepageSectionType, OfferType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding AV Brothers database...');

  // 1. Permissions & Roles
  const resources = [
    'products', 'categories', 'attributes', 'inventory', 'pricing',
    'offers', 'coupons', 'orders', 'payments', 'shipping',
    'returns', 'reviews', 'customers', 'cms', 'analytics', 'staff', 'settings',
  ];
  const actions = ['create', 'read', 'update', 'delete'];

  const permissionRecords = [];
  for (const resource of resources) {
    for (const action of actions) {
      const perm = await prisma.permission.upsert({
        where: { resource_action: { resource, action } },
        update: {},
        create: { resource, action, description: `${action} ${resource}` },
      });
      permissionRecords.push(perm);
    }
  }

  const roleDefs = [
    { name: 'SUPER_ADMIN', description: 'Full platform access', filter: () => true },
    {
      name: 'PRODUCT_MANAGER',
      description: 'Manages catalog, categories, attributes, collections',
      filter: (r: string) => ['products', 'categories', 'attributes', 'cms'].includes(r),
    },
    {
      name: 'INVENTORY_MANAGER',
      description: 'Manages stock levels and movements',
      filter: (r: string) => ['inventory', 'products'].includes(r),
    },
    {
      name: 'ORDER_MANAGER',
      description: 'Manages orders, shipping, and returns',
      filter: (r: string) => ['orders', 'shipping', 'returns', 'payments'].includes(r),
    },
    {
      name: 'MARKETING_MANAGER',
      description: 'Manages offers, coupons, CMS, and analytics',
      filter: (r: string) => ['offers', 'coupons', 'cms', 'analytics'].includes(r),
    },
    {
      name: 'CUSTOMER_SUPPORT',
      description: 'Handles customer inquiries, returns, reviews',
      filter: (r: string) => ['customers', 'orders', 'returns', 'reviews'].includes(r),
    },
  ];

  for (const roleDef of roleDefs) {
    const role = await prisma.role.upsert({
      where: { name: roleDef.name },
      update: { description: roleDef.description },
      create: { name: roleDef.name, description: roleDef.description },
    });

    const matchingPerms = permissionRecords.filter((p) => roleDef.filter(p.resource));
    for (const perm of matchingPerms) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
        update: {},
        create: { roleId: role.id, permissionId: perm.id },
      });
    }
  }

  // 2. Super Admin User
  const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'SUPER_ADMIN' } });
  const adminPasswordHash = await bcrypt.hash('Admin@123456', 12);
  const superAdmin = await prisma.adminUser.upsert({
    where: { email: 'admin@avbrand.com' },
    update: {},
    create: {
      email: 'admin@avbrand.com',
      name: 'AV Brothers Owner',
      passwordHash: adminPasswordHash,
      isActive: true,
    },
  });

  await prisma.adminUserRole.upsert({
    where: { adminUserId_roleId: { adminUserId: superAdmin.id, roleId: superAdminRole.id } },
    update: {},
    create: { adminUserId: superAdmin.id, roleId: superAdminRole.id },
  });

  // 3. Default Attributes (Size, Color, Fabric, Fit)
  const sizeAttr = await prisma.attribute.upsert({
    where: { slug: 'size' },
    update: {},
    create: {
      name: 'Size',
      slug: 'size',
      type: AttributeType.SELECT,
      isVariantAttribute: true,
      isFilterable: true,
      sortOrder: 1,
    },
  });

  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  for (let i = 0; i < sizes.length; i++) {
    await prisma.attributeValue.upsert({
      where: { attributeId_value: { attributeId: sizeAttr.id, value: sizes[i]! } },
      update: {},
      create: { attributeId: sizeAttr.id, value: sizes[i]!, displayValue: sizes[i]!, sortOrder: i },
    });
  }

  const colorAttr = await prisma.attribute.upsert({
    where: { slug: 'color' },
    update: {},
    create: {
      name: 'Color',
      slug: 'color',
      type: AttributeType.COLOR_SWATCH,
      isVariantAttribute: true,
      isFilterable: true,
      sortOrder: 2,
    },
  });

  const colors = [
    { value: 'Espresso Black', hex: '#1A1209' },
    { value: 'Warm Ivory', hex: '#FDFAF6' },
    { value: 'Sandstone Beige', hex: '#D4C4B4' },
    { value: 'Olive Moss', hex: '#4A5D3F' },
    { value: 'Midnight Navy', hex: '#1C2541' },
    { value: 'Burgundy Wine', hex: '#6B1D2F' },
  ];
  for (let i = 0; i < colors.length; i++) {
    await prisma.attributeValue.upsert({
      where: { attributeId_value: { attributeId: colorAttr.id, value: colors[i]!.value } },
      update: {},
      create: {
        attributeId: colorAttr.id,
        value: colors[i]!.value,
        displayValue: colors[i]!.value,
        colorHex: colors[i]!.hex,
        sortOrder: i,
      },
    });
  }

  const fabricAttr = await prisma.attribute.upsert({
    where: { slug: 'fabric' },
    update: {},
    create: {
      name: 'Fabric',
      slug: 'fabric',
      type: AttributeType.SELECT,
      isVariantAttribute: false,
      isFilterable: true,
      sortOrder: 3,
    },
  });
  for (const fab of ['100% Organic Cotton', 'Linen Blend', 'Heavyweight Fleece', 'Merino Wool', 'Denim']) {
    await prisma.attributeValue.upsert({
      where: { attributeId_value: { attributeId: fabricAttr.id, value: fab } },
      update: {},
      create: { attributeId: fabricAttr.id, value: fab, displayValue: fab },
    });
  }

  // 4. Initial Categories (dynamic, admin-editable)
  const men = await prisma.category.upsert({
    where: { slug: 'men' },
    update: {},
    create: {
      name: 'Men',
      slug: 'men',
      description: 'Refined menswear crafted for modern silhouettes',
      sortOrder: 1,
      level: 0,
      isVisible: true,
    },
  });

  const women = await prisma.category.upsert({
    where: { slug: 'women' },
    update: {},
    create: {
      name: 'Women',
      slug: 'women',
      description: 'Timeless womenswear with effortless drape',
      sortOrder: 2,
      level: 0,
      isVisible: true,
    },
  });

  const kids = await prisma.category.upsert({
    where: { slug: 'kids' },
    update: {},
    create: {
      name: 'Kids',
      slug: 'kids',
      description: 'Soft, durable everyday essentials for kids',
      sortOrder: 3,
      level: 0,
      isVisible: true,
    },
  });

  const menTshirts = await prisma.category.upsert({
    where: { slug: 'men-t-shirts' },
    update: {},
    create: { name: 'T-Shirts', slug: 'men-t-shirts', parentId: men.id, level: 1, sortOrder: 1 },
  });
  const menHoodies = await prisma.category.upsert({
    where: { slug: 'men-hoodies' },
    update: {},
    create: { name: 'Hoodies & Sweatshirts', slug: 'men-hoodies', parentId: men.id, level: 1, sortOrder: 2 },
  });
  const womenShirts = await prisma.category.upsert({
    where: { slug: 'women-shirts' },
    update: {},
    create: { name: 'Shirts & Tops', slug: 'women-shirts', parentId: women.id, level: 1, sortOrder: 1 },
  });

  // 5. Default Shipping Config
  const existingShipping = await prisma.shippingConfig.findFirst({ where: { isDefault: true } });
  if (!existingShipping) {
    await prisma.shippingConfig.create({
      data: {
        name: 'Standard India Shipping',
        flatRatePaise: 9900, // ₹99
        freeShippingThreshold: 99900, // Free above ₹999
        codExtraChargePaise: 4900, // ₹49 COD fee
        isDefault: true,
      },
    });
  }

  // 6. Welcome Coupon
  await prisma.coupon.upsert({
    where: { code: 'WELCOME10' },
    update: {},
    create: {
      code: 'WELCOME10',
      description: '10% off on your first order',
      type: OfferType.PERCENTAGE,
      value: 10,
      minOrderPaise: 99900,
      maxDiscountPaise: 50000,
      isFirstOrderOnly: true,
      isActive: true,
    },
  });

  // 7. Sample Product with Variants & Inventory
  const sizeM = await prisma.attributeValue.findUniqueOrThrow({
    where: { attributeId_value: { attributeId: sizeAttr.id, value: 'M' } },
  });
  const sizeL = await prisma.attributeValue.findUniqueOrThrow({
    where: { attributeId_value: { attributeId: sizeAttr.id, value: 'L' } },
  });
  const colorBlack = await prisma.attributeValue.findUniqueOrThrow({
    where: { attributeId_value: { attributeId: colorAttr.id, value: 'Espresso Black' } },
  });

  const sampleProduct = await prisma.product.upsert({
    where: { slug: 'av-essential-heavyweight-tee' },
    update: {},
    create: {
      categoryId: menTshirts.id,
      title: 'AV Essential Heavyweight Tee',
      slug: 'av-essential-heavyweight-tee',
      shortDescription: '260 GSM combed organic cotton relaxed-fit t-shirt.',
      description: '<p>Crafted from 260 GSM 100% combed organic cotton with a structured drop-shoulder silhouette and ribbed crew neckline.</p>',
      coverImageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=80',
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      isNewArrival: true,
      tags: ['essential', 'cotton', 'heavyweight', 't-shirt'],
    },
  });

  for (const [idx, sz] of [sizeM, sizeL].entries()) {
    const sku = `AV-TEE-BLK-${sz.value}`;
    const existingVar = await prisma.productVariant.findUnique({ where: { sku } });
    if (!existingVar) {
      const variant = await prisma.productVariant.create({
        data: {
          productId: sampleProduct.id,
          sku,
          title: `Espresso Black / ${sz.value}`,
          mrpPaise: 199900,
          sellingPricePaise: 149900,
          weightGrams: 320,
          isDefault: idx === 0,
          attributes: {
            create: [
              { attributeId: colorAttr.id, attributeValueId: colorBlack.id },
              { attributeId: sizeAttr.id, attributeValueId: sz.id },
            ],
          },
          inventory: {
            create: {
              quantityOnHand: 50,
              quantityReserved: 0,
              quantityAvailable: 50,
              lowStockThreshold: 5,
            },
          },
        },
      });
      console.log(`Created variant ${variant.sku}`);
    }
  }

  // 8. Sample Homepage Sections
  const existingSections = await prisma.homepageSection.count();
  if (existingSections === 0) {
    await prisma.homepageSection.createMany({
      data: [
        {
          type: HomepageSectionType.HERO_BANNER,
          title: 'Autumn / Winter Atelier',
          subtitle: 'Architectural silhouettes crafted in heavyweight organic cotton & brushed wool.',
          ctaText: 'Explore Collection',
          ctaLink: '/men',
          imageUrl: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1600&q=85',
          sortOrder: 1,
          isVisible: true,
        },
        {
          type: HomepageSectionType.FEATURED_CATEGORIES,
          title: 'Shop by Category',
          subtitle: 'Curated essentials for every season',
          sortOrder: 2,
          isVisible: true,
        },
        {
          type: HomepageSectionType.NEW_ARRIVALS,
          title: 'New Arrivals',
          subtitle: 'Fresh drops from our design studio',
          ctaText: 'View All',
          ctaLink: '/new-arrivals',
          sortOrder: 3,
          isVisible: true,
        },
      ],
    });
  }

  console.log('✅ Seed completed! Admin login: admin@avbrand.com / Admin@123456');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
