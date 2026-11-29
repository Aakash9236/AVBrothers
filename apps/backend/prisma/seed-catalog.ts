import { AttributeType, PrismaClient, ProductStatus } from '@prisma/client';

const prisma = new PrismaClient();

const FASHION_COLORS = [
  { value: 'Espresso Black', hex: '#1A1209' },
  { value: 'Ivory Cream', hex: '#F3EFE8' },
  { value: 'Navy Indigo', hex: '#1E293B' },
  { value: 'Olive Sage', hex: '#4D5D43' },
  { value: 'Burgundy Wine', hex: '#6B1D2F' },
  { value: 'Charcoal Slate', hex: '#374151' },
  { value: 'Sand Beige', hex: '#D6C7B2' },
  { value: 'Camel Tan', hex: '#B8864B' },
];

interface ProductBlueprint {
  titleSuffix: string;
  mrp: number;
  price: number;
  colors: string[];
  imgs: string[];
}

const CATEGORY_POOLS: Record<string, ProductBlueprint[]> = {
  shirts: [
    {
      titleSuffix: 'Crisp Poplin Tailored Shirt',
      mrp: 399900,
      price: 279900,
      colors: ['Ivory Cream', 'Navy Indigo', 'Burgundy Wine'],
      imgs: [
        'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=900&q=80',
        'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=900&q=80',
        'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Oxford Button-Down Shirt',
      mrp: 369900,
      price: 259900,
      colors: ['Navy Indigo', 'Ivory Cream', 'Olive Sage'],
      imgs: [
        'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=900&q=80',
        'https://images.unsplash.com/photo-1603252109303-2751441dd157?w=900&q=80',
        'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Belgian Linen Mandarin Shirt',
      mrp: 429900,
      price: 319900,
      colors: ['Sand Beige', 'Olive Sage', 'Espresso Black'],
      imgs: [
        'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=900&q=80',
        'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=900&q=80',
        'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Brushed Twill Overshirt',
      mrp: 499900,
      price: 369900,
      colors: ['Charcoal Slate', 'Camel Tan', 'Espresso Black'],
      imgs: [
        'https://images.unsplash.com/photo-1603252109303-2751441dd157?w=900&q=80',
        'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=900&q=80',
        'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Evening Satin-Weave Shirt',
      mrp: 459900,
      price: 339900,
      colors: ['Espresso Black', 'Burgundy Wine', 'Ivory Cream'],
      imgs: [
        'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=900&q=80',
        'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=900&q=80',
        'https://images.unsplash.com/photo-1603252109303-2751441dd157?w=900&q=80',
      ],
    },
  ],
  't-shirts': [
    {
      titleSuffix: '260 GSM Heavyweight Crew Tee',
      mrp: 199900,
      price: 139900,
      colors: ['Espresso Black', 'Ivory Cream', 'Olive Sage'],
      imgs: [
        'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=80',
        'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=900&q=80',
        'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Supima Cotton Relaxed Tee',
      mrp: 219900,
      price: 159900,
      colors: ['Sand Beige', 'Navy Indigo', 'Charcoal Slate'],
      imgs: [
        'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=900&q=80',
        'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=900&q=80',
        'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Drop-Shoulder Architectural Tee',
      mrp: 229900,
      price: 169900,
      colors: ['Burgundy Wine', 'Espresso Black', 'Sand Beige'],
      imgs: [
        'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900&q=80',
        'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=80',
        'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Mercerized Pique Polo Tee',
      mrp: 279900,
      price: 199900,
      colors: ['Navy Indigo', 'Ivory Cream', 'Camel Tan'],
      imgs: [
        'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=900&q=80',
        'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900&q=80',
        'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Ribbed Henley Essential Tee',
      mrp: 249900,
      price: 179900,
      colors: ['Olive Sage', 'Charcoal Slate', 'Ivory Cream'],
      imgs: [
        'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=80',
        'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=900&q=80',
        'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900&q=80',
      ],
    },
  ],
  hoodies: [
    {
      titleSuffix: '420 GSM Loopback Hoodie',
      mrp: 449900,
      price: 329900,
      colors: ['Espresso Black', 'Charcoal Slate', 'Sand Beige'],
      imgs: [
        'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900&q=80',
        'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=900&q=80',
        'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Brushed Fleece Pullover',
      mrp: 419900,
      price: 299900,
      colors: ['Olive Sage', 'Navy Indigo', 'Ivory Cream'],
      imgs: [
        'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=900&q=80',
        'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=900&q=80',
        'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Zip-Through Tech Sweatshirt',
      mrp: 479900,
      price: 349900,
      colors: ['Charcoal Slate', 'Burgundy Wine', 'Espresso Black'],
      imgs: [
        'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?w=900&q=80',
        'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900&q=80',
        'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Drop-Shoulder Crew Sweatshirt',
      mrp: 389900,
      price: 279900,
      colors: ['Camel Tan', 'Ivory Cream', 'Navy Indigo'],
      imgs: [
        'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=900&q=80',
        'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=900&q=80',
        'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Heavyweight Atelier Hoodie',
      mrp: 499900,
      price: 369900,
      colors: ['Burgundy Wine', 'Olive Sage', 'Espresso Black'],
      imgs: [
        'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900&q=80',
        'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?w=900&q=80',
        'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=900&q=80',
      ],
    },
  ],
  jeans: [
    {
      titleSuffix: 'Selvedge Tapered Denim',
      mrp: 599900,
      price: 449900,
      colors: ['Navy Indigo', 'Espresso Black', 'Charcoal Slate'],
      imgs: [
        'https://images.unsplash.com/photo-1542272604-787c3835535d?w=900&q=80',
        'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=900&q=80',
        'https://images.unsplash.com/photo-1582552938357-32b906df40cb?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Pleated Wool-Blend Trousers',
      mrp: 549900,
      price: 399900,
      colors: ['Charcoal Slate', 'Sand Beige', 'Espresso Black'],
      imgs: [
        'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=900&q=80',
        'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=900&q=80',
        'https://images.unsplash.com/photo-1542272604-787c3835535d?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Straight-Fit Stretch Chinos',
      mrp: 429900,
      price: 319900,
      colors: ['Camel Tan', 'Olive Sage', 'Navy Indigo'],
      imgs: [
        'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=900&q=80',
        'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=900&q=80',
        'https://images.unsplash.com/photo-1582552938357-32b906df40cb?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Raw Wash Slim Denim',
      mrp: 529900,
      price: 389900,
      colors: ['Espresso Black', 'Navy Indigo', 'Charcoal Slate'],
      imgs: [
        'https://images.unsplash.com/photo-1582552938357-32b906df40cb?w=900&q=80',
        'https://images.unsplash.com/photo-1542272604-787c3835535d?w=900&q=80',
        'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Relaxed Linen Drawstring Pants',
      mrp: 449900,
      price: 329900,
      colors: ['Sand Beige', 'Ivory Cream', 'Olive Sage'],
      imgs: [
        'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=900&q=80',
        'https://images.unsplash.com/photo-1582552938357-32b906df40cb?w=900&q=80',
        'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=900&q=80',
      ],
    },
  ],
  suits: [
    {
      titleSuffix: 'Tailored Two-Piece Wool Suit',
      mrp: 2499900,
      price: 1899900,
      colors: ['Navy Indigo', 'Charcoal Slate', 'Espresso Black'],
      imgs: [
        'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=900&q=80',
        'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=900&q=80',
        'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Double-Breasted Peak Blazer',
      mrp: 1599900,
      price: 1199900,
      colors: ['Espresso Black', 'Burgundy Wine', 'Camel Tan'],
      imgs: [
        'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=900&q=80',
        'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=900&q=80',
        'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Unstructured Linen Blazer',
      mrp: 1299900,
      price: 949900,
      colors: ['Sand Beige', 'Olive Sage', 'Navy Indigo'],
      imgs: [
        'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=900&q=80',
        'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=900&q=80',
        'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Bandhgala Heritage Blazer',
      mrp: 1799900,
      price: 1399900,
      colors: ['Burgundy Wine', 'Espresso Black', 'Navy Indigo'],
      imgs: [
        'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=900&q=80',
        'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=900&q=80',
        'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Italian Wool Three-Piece Suit',
      mrp: 2999900,
      price: 2299900,
      colors: ['Charcoal Slate', 'Navy Indigo', 'Camel Tan'],
      imgs: [
        'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=900&q=80',
        'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=900&q=80',
        'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=900&q=80',
      ],
    },
  ],
  women: [
    {
      titleSuffix: 'Silk-Linen Relaxed Blouse',
      mrp: 449900,
      price: 329900,
      colors: ['Ivory Cream', 'Sand Beige', 'Burgundy Wine'],
      imgs: [
        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&q=80',
        'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=900&q=80',
        'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Pleated Midi Wrap Dress',
      mrp: 599900,
      price: 449900,
      colors: ['Burgundy Wine', 'Espresso Black', 'Olive Sage'],
      imgs: [
        'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=900&q=80',
        'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=900&q=80',
        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Tailored High-Waist Co-ord',
      mrp: 699900,
      price: 519900,
      colors: ['Camel Tan', 'Ivory Cream', 'Navy Indigo'],
      imgs: [
        'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=900&q=80',
        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&q=80',
        'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Embroidered Festive Kurti Set',
      mrp: 549900,
      price: 399900,
      colors: ['Burgundy Wine', 'Ivory Cream', 'Olive Sage'],
      imgs: [
        'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=900&q=80',
        'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=900&q=80',
        'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Merino High-Neck Knit Top',
      mrp: 499900,
      price: 369900,
      colors: ['Charcoal Slate', 'Sand Beige', 'Espresso Black'],
      imgs: [
        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&q=80',
        'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=900&q=80',
        'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=900&q=80',
      ],
    },
  ],
  kids: [
    {
      titleSuffix: 'Organic Cotton Crew Set',
      mrp: 229900,
      price: 159900,
      colors: ['Navy Indigo', 'Sand Beige', 'Olive Sage'],
      imgs: [
        'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=900&q=80',
        'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=900&q=80',
        'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Junior Denim Jacket & Tee',
      mrp: 299900,
      price: 219900,
      colors: ['Navy Indigo', 'Charcoal Slate', 'Camel Tan'],
      imgs: [
        'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=900&q=80',
        'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=900&q=80',
        'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Soft Fleece Kids Hoodie',
      mrp: 249900,
      price: 179900,
      colors: ['Burgundy Wine', 'Olive Sage', 'Ivory Cream'],
      imgs: [
        'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=900&q=80',
        'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=900&q=80',
        'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Striped Linen Junior Shirt',
      mrp: 219900,
      price: 149900,
      colors: ['Ivory Cream', 'Sand Beige', 'Navy Indigo'],
      imgs: [
        'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=900&q=80',
        'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=900&q=80',
        'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=900&q=80',
      ],
    },
    {
      titleSuffix: 'Everyday Play Chino Set',
      mrp: 259900,
      price: 189900,
      colors: ['Camel Tan', 'Espresso Black', 'Olive Sage'],
      imgs: [
        'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=900&q=80',
        'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=900&q=80',
        'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=900&q=80',
      ],
    },
  ],
};

function selectPool(slug: string, name: string): ProductBlueprint[] {
  const key = `${slug} ${name}`.toLowerCase();
  if (key.includes('t-shirt') || key.includes('tee')) return CATEGORY_POOLS['t-shirts']!;
  if (key.includes('hoodie') || key.includes('sweat') || key.includes('jacket')) return CATEGORY_POOLS['hoodies']!;
  if (key.includes('jean') || key.includes('trouser') || key.includes('pant')) return CATEGORY_POOLS['jeans']!;
  if (key.includes('suit') || key.includes('blazer')) return CATEGORY_POOLS['suits']!;
  if (key.includes('kid')) return CATEGORY_POOLS['kids']!;
  if (key.includes('women') || key.includes('lahnga') || key.includes('kurti') || key.includes('dress') || key.includes('top')) {
    return CATEGORY_POOLS['women']!;
  }
  return CATEGORY_POOLS['shirts']!;
}

async function main() {
  console.log('🎨 Ensuring 5+ color-rich products with consistent galleries in EVERY category...');

  // 1. Ensure Size & Color attributes + rich color palette exist
  const sizeAttr = await prisma.attribute.upsert({
    where: { slug: 'size' },
    update: {},
    create: { name: 'Size', slug: 'size', type: AttributeType.SELECT, isVariantAttribute: true, isFilterable: true, sortOrder: 1 },
  });
  const colorAttr = await prisma.attribute.upsert({
    where: { slug: 'color' },
    update: {},
    create: { name: 'Color', slug: 'color', type: AttributeType.COLOR_SWATCH, isVariantAttribute: true, isFilterable: true, sortOrder: 2 },
  });

  const sizeMap = new Map<string, string>();
  for (const [i, sz] of ['XS', 'S', 'M', 'L', 'XL', 'XXL'].entries()) {
    const rec = await prisma.attributeValue.upsert({
      where: { attributeId_value: { attributeId: sizeAttr.id, value: sz } },
      update: {},
      create: { attributeId: sizeAttr.id, value: sz, displayValue: sz, sortOrder: i + 1 },
    });
    sizeMap.set(sz, rec.id);
  }

  const colorMap = new Map<string, string>();
  for (const [i, c] of FASHION_COLORS.entries()) {
    const rec = await prisma.attributeValue.upsert({
      where: { attributeId_value: { attributeId: colorAttr.id, value: c.value } },
      update: { colorHex: c.hex },
      create: { attributeId: colorAttr.id, value: c.value, displayValue: c.value, colorHex: c.hex, sortOrder: i },
    });
    colorMap.set(c.value, rec.id);
  }

  // 2. Populate every category to at least 5 active products
  const categories = await prisma.category.findMany({
    include: { products: { where: { status: ProductStatus.ACTIVE, deletedAt: null } } },
  });

  for (const cat of categories) {
    const pool = selectPool(cat.slug, cat.name);
    const existingCount = cat.products.length;
    const needed = Math.max(0, 5 - existingCount);

    for (let i = 0; i < pool.length && i < needed; i++) {
      const bp = pool[(existingCount + i) % pool.length]!;
      const prodSlug = `avb-${cat.slug}-${existingCount + i + 1}`;
      const existing = await prisma.product.findUnique({ where: { slug: prodSlug } });
      if (existing) continue;

      const created = await prisma.product.create({
        data: {
          categoryId: cat.id,
          title: `AV Brothers ${bp.titleSuffix}`,
          slug: prodSlug,
          shortDescription: `${bp.titleSuffix} in ${bp.colors.join(', ')} — crafted by AV Brothers.`,
          description: `<p>Tailored ${bp.titleSuffix.toLowerCase()} by AV Brothers. Available in ${bp.colors.join(', ')} with precision-stitched seams and breathable fabric.</p>`,
          coverImageUrl: bp.imgs[0],
          status: ProductStatus.ACTIVE,
          isFeatured: i < 2,
          isNewArrival: i % 2 === 0,
          isBestSeller: i === 0,
          tags: ['av-brothers', cat.slug],
          images: {
            create: bp.imgs.map((url, idx) => ({
              url,
              altText: `${bp.titleSuffix} view ${idx + 1}`,
              sortOrder: idx,
            })),
          },
        },
      });

      // Create multi-color × multi-size variants (2-3 colors × 3 sizes)
      let firstVariant = true;
      for (const colorName of bp.colors) {
        const colorValId = colorMap.get(colorName);
        for (const sz of ['XS', 'S', 'M', 'L', 'XL', 'XXL']) {
          const sizeValId = sizeMap.get(sz);
          const sku = `AVB-${cat.slug.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)}-${colorName.slice(0, 3).toUpperCase()}-${sz}-${created.id.slice(0, 4).toUpperCase()}`;
          await prisma.productVariant.create({
            data: {
              productId: created.id,
              sku,
              title: `${colorName} / ${sz}`,
              mrpPaise: bp.mrp,
              sellingPricePaise: bp.price,
              isDefault: firstVariant,
              ...(colorValId && sizeValId
                ? {
                    attributes: {
                      create: [
                        { attributeId: colorAttr.id, attributeValueId: colorValId },
                        { attributeId: sizeAttr.id, attributeValueId: sizeValId },
                      ],
                    },
                  }
                : {}),
              inventory: {
                create: {
                  quantityOnHand: 30,
                  quantityReserved: 0,
                  quantityAvailable: 30,
                  lowStockThreshold: 5,
                },
              },
            },
          });
          firstVariant = false;
        }
      }
      console.log(`✅ [${cat.name}] Created "${created.title}" (${bp.colors.length} colors × 3 sizes, ${bp.imgs.length} images)`);
    }
  }

  // 3. Ensure existing products also have XS, S, XXL sizes so NO size filter returns empty
  const existingProducts = await prisma.product.findMany({
    where: { status: ProductStatus.ACTIVE, deletedAt: null },
    include: { variants: { take: 1, include: { attributes: true } } },
  });
  for (const p of existingProducts) {
    const baseVar = p.variants[0];
    if (!baseVar) continue;
    const baseColorAttr = baseVar.attributes.find((a) => a.attributeId === colorAttr.id);
    const colorValId = baseColorAttr?.attributeValueId ?? colorMap.get('Espresso Black');
    for (const sz of ['XS', 'S', 'M', 'L', 'XL', 'XXL']) {
      const szId = sizeMap.get(sz);
      if (!szId || !colorValId) continue;
      const hasSz = await prisma.productVariant.findFirst({
        where: {
          productId: p.id,
          attributes: { some: { attributeId: sizeAttr.id, attributeValueId: szId } },
        },
      });
      if (!hasSz) {
        const sku = `AVB-SZ-${sz}-${p.id.slice(0, 6).toUpperCase()}`;
        const existingSku = await prisma.productVariant.findUnique({ where: { sku } });
        if (!existingSku) {
          await prisma.productVariant.create({
            data: {
              productId: p.id,
              sku,
              title: `${sz}`,
              mrpPaise: baseVar.mrpPaise,
              sellingPricePaise: baseVar.sellingPricePaise,
              attributes: {
                create: [
                  { attributeId: colorAttr.id, attributeValueId: colorValId },
                  { attributeId: sizeAttr.id, attributeValueId: szId },
                ],
              },
              inventory: {
                create: {
                  quantityOnHand: 20,
                  quantityReserved: 0,
                  quantityAvailable: 20,
                  lowStockThreshold: 5,
                },
              },
            },
          });
        }
      }
    }
  }

  console.log('🎉 Every category, color, and size (XS–XXL) is populated!');
}

main()
  .catch((e) => {
    console.error('❌ Failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
