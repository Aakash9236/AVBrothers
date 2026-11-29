import { PrismaClient, ProductStatus } from '@prisma/client';

const prisma = new PrismaClient();

const CATEGORY_GALLERIES: Record<string, { title: string; mrp: number; price: number; imgs: string[] }> = {
  shirts: {
    title: 'AV Brothers Crisp Poplin Tailored Shirt',
    mrp: 399900,
    price: 299900,
    imgs: [
      'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=900&q=80',
      'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=900&q=80',
      'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=900&q=80',
      'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=900&q=80',
    ],
  },
  't-shirts': {
    title: 'AV Brothers 260 GSM Heavyweight Tee',
    mrp: 199900,
    price: 149900,
    imgs: [
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=80',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=900&q=80',
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900&q=80',
      'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=900&q=80',
    ],
  },
  hoodies: {
    title: 'AV Brothers Brushed Fleece Hoodie',
    mrp: 449900,
    price: 329900,
    imgs: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900&q=80',
      'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=900&q=80',
      'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?w=900&q=80',
      'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=900&q=80',
    ],
  },
  jeans: {
    title: 'AV Brothers Selvedge Tapered Denim',
    mrp: 599900,
    price: 479900,
    imgs: [
      'https://images.unsplash.com/photo-1542272604-787c3835535d?w=900&q=80',
      'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=900&q=80',
      'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=900&q=80',
      'https://images.unsplash.com/photo-1582552938357-32b906df40cb?w=900&q=80',
    ],
  },
  suits: {
    title: 'AV Brothers Tailored Two-Piece Wool Suit',
    mrp: 2499900,
    price: 1999900,
    imgs: [
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=900&q=80',
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=900&q=80',
      'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=900&q=80',
      'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=900&q=80',
    ],
  },
  women: {
    title: 'AV Brothers Draped Silk-Blend Tunic',
    mrp: 499900,
    price: 369900,
    imgs: [
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&q=80',
      'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=900&q=80',
      'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=900&q=80',
      'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=900&q=80',
    ],
  },
  kids: {
    title: 'AV Brothers Organic Cotton Kids Set',
    mrp: 229900,
    price: 169900,
    imgs: [
      'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=900&q=80',
      'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=900&q=80',
      'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=900&q=80',
      'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=900&q=80',
    ],
  },
};

function pickGallery(slugOrName: string) {
  const s = slugOrName.toLowerCase();
  if (s.includes('t-shirt') || s.includes('tee')) return CATEGORY_GALLERIES['t-shirts']!;
  if (s.includes('shirt') || s.includes('top') || s.includes('blouse')) return CATEGORY_GALLERIES['shirts']!;
  if (s.includes('hoodie') || s.includes('sweat') || s.includes('jacket')) return CATEGORY_GALLERIES['hoodies']!;
  if (s.includes('jean') || s.includes('trouser') || s.includes('pant')) return CATEGORY_GALLERIES['jeans']!;
  if (s.includes('suit') || s.includes('blazer')) return CATEGORY_GALLERIES['suits']!;
  if (s.includes('kid')) return CATEGORY_GALLERIES['kids']!;
  if (s.includes('women') || s.includes('dress') || s.includes('kurti')) return CATEGORY_GALLERIES['women']!;
  return CATEGORY_GALLERIES['shirts']!;
}

async function main() {
  console.log('🏭 Seeding AV Brothers Warehouses, Full Category Coverage & Extra Images...');

  // 1. Seed Warehouses (Ludhiana HQ + Khalilabad UP)
  await prisma.warehouse.upsert({
    where: { code: 'HQ-LDH-01' },
    update: {},
    create: {
      code: 'HQ-LDH-01',
      name: 'AV Brothers Ludhiana HQ',
      addressLine: 'Aman Enclave, Near Swimming Pool, Meharban',
      city: 'Ludhiana',
      state: 'Punjab',
      pincode: '141007',
      isDefault: true,
      isActive: true,
    },
  });

  await prisma.warehouse.upsert({
    where: { code: 'WH-KLD-02' },
    update: {},
    create: {
      code: 'WH-KLD-02',
      name: 'AV Brothers Khalilabad Warehouse',
      addressLine: 'Bardahiya Market, Khalilabad',
      city: 'Sant Kabir Nagar',
      state: 'Uttar Pradesh',
      pincode: '272175',
      isDefault: false,
      isActive: true,
    },
  });

  // 2. Ensure every category has at least 1 active product with variants + inventory + 4 images
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
  });

  const sizeAttr = await prisma.attribute.findUnique({ where: { slug: 'size' } });
  const colorAttr = await prisma.attribute.findUnique({ where: { slug: 'color' } });
  const sizeValues = sizeAttr
    ? await prisma.attributeValue.findMany({
        where: { attributeId: sizeAttr.id, value: { in: ['M', 'L', 'XL'] } },
      })
    : [];
  const defaultColor = colorAttr
    ? await prisma.attributeValue.findFirst({ where: { attributeId: colorAttr.id } })
    : null;

  for (const cat of categories) {
    if (cat._count.products === 0) {
      const template = pickGallery(`${cat.slug} ${cat.name}`);
      const prodSlug = `avb-${cat.slug}-signature`;
      const existing = await prisma.product.findUnique({ where: { slug: prodSlug } });
      if (!existing) {
        const created = await prisma.product.create({
          data: {
            categoryId: cat.id,
            title: `${cat.name} — ${template.title.replace('AV Brothers ', '')}`,
            slug: prodSlug,
            shortDescription: `Signature AV Brothers ${cat.name.toLowerCase()} crafted for tailored comfort.`,
            description: `<p>Tailored by AV Brothers (Ludhiana &amp; Khalilabad) using premium breathable fabrics and reinforced seams.</p>`,
            coverImageUrl: template.imgs[0],
            status: ProductStatus.ACTIVE,
            isFeatured: true,
            isNewArrival: true,
            tags: ['av-brothers', cat.slug],
            images: {
              create: template.imgs.map((url, idx) => ({
                url,
                altText: `${cat.name} view ${idx + 1}`,
                sortOrder: idx,
              })),
            },
          },
        });

        // Add variants M, L, XL
        const sizes = sizeValues.length > 0 ? sizeValues : [null];
        for (let i = 0; i < sizes.length; i++) {
          const sz = sizes[i];
          const label = sz ? sz.value : 'Standard';
          const sku = `AVB-${cat.slug.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}-${label}-${created.id.slice(0, 4).toUpperCase()}`;
          await prisma.productVariant.create({
            data: {
              productId: created.id,
              sku,
              title: `${defaultColor?.value ?? 'Classic'} / ${label}`,
              mrpPaise: template.mrp,
              sellingPricePaise: template.price,
              isDefault: i === 0,
              ...(sz && defaultColor && sizeAttr && colorAttr
                ? {
                    attributes: {
                      create: [
                        { attributeId: colorAttr.id, attributeValueId: defaultColor.id },
                        { attributeId: sizeAttr.id, attributeValueId: sz.id },
                      ],
                    },
                  }
                : {}),
              inventory: {
                create: {
                  quantityOnHand: 35,
                  quantityReserved: 0,
                  quantityAvailable: 35,
                  lowStockThreshold: 5,
                },
              },
            },
          });
        }
        console.log(`✅ Added product to empty category: ${cat.name}`);
      }
    }
  }

  // 3. Ensure ALL existing products have coverImageUrl + 3-4 gallery images & at least 1 variant
  const allProducts = await prisma.product.findMany({
    include: { category: true, images: true, variants: true },
  });

  for (const prod of allProducts) {
    const template = pickGallery(`${prod.category?.slug ?? ''} ${prod.title}`);
    if (!prod.coverImageUrl) {
      await prisma.product.update({
        where: { id: prod.id },
        data: { coverImageUrl: template.imgs[0] },
      });
    }

    const existingUrls = new Set(prod.images.map((i) => i.url));
    const missingImgs = template.imgs.filter((u) => !existingUrls.has(u));
    const needed = Math.max(0, 4 - prod.images.length);
    if (needed > 0 && missingImgs.length > 0) {
      const toAdd = missingImgs.slice(0, needed);
      await prisma.productImage.createMany({
        data: toAdd.map((url, idx) => ({
          productId: prod.id,
          url,
          altText: `${prod.title} gallery ${prod.images.length + idx + 1}`,
          sortOrder: prod.images.length + idx,
        })),
      });
      console.log(`🖼️ Added ${toAdd.length} extra images to: ${prod.title}`);
    }

    if (prod.variants.length === 0) {
      const sku = `AVB-FIX-${prod.id.slice(0, 8).toUpperCase()}`;
      await prisma.productVariant.create({
        data: {
          productId: prod.id,
          sku,
          title: 'Classic / M',
          mrpPaise: template.mrp,
          sellingPricePaise: template.price,
          isDefault: true,
          inventory: {
            create: {
              quantityOnHand: 25,
              quantityReserved: 0,
              quantityAvailable: 25,
              lowStockThreshold: 5,
            },
          },
        },
      });
      console.log(`🏷️ Added default variant to: ${prod.title}`);
    }
  }

  // 4. Fix any legacy CMS links (/men -> /products?category=men, /new-arrivals -> /products?newArrival=true)
  await prisma.homepageSection.updateMany({
    where: { ctaLink: '/men' },
    data: { ctaLink: '/products?category=men' },
  });
  await prisma.homepageSection.updateMany({
    where: { ctaLink: '/new-arrivals' },
    data: { ctaLink: '/products?newArrival=true' },
  });
  await prisma.homepageSection.updateMany({
    where: { title: 'Autumn / Winter Atelier' },
    data: { title: 'AV Brothers — Autumn / Winter Collection' },
  });

  console.log('🎉 Full catalog, warehouses & gallery enrichment complete!');
}

main()
  .catch((e) => {
    console.error('❌ Catalog enrichment failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
