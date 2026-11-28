import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { AttributeType } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';
import { generateSlug } from '../../shared/utils/slug.util';

@Injectable()
export class AttributesService {
  constructor(private prisma: PrismaService) {}

  findAll(filterableOnly = false) {
    return this.prisma.attribute.findMany({
      where: filterableOnly ? { isFilterable: true } : undefined,
      include: { values: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async create(dto: {
    name: string;
    slug?: string;
    type: AttributeType;
    unit?: string;
    isVariantAttribute?: boolean;
    isFilterable?: boolean;
    sortOrder?: number;
  }) {
    const slug = dto.slug ? generateSlug(dto.slug) : generateSlug(dto.name);
    const existing = await this.prisma.attribute.findFirst({ where: { OR: [{ slug }, { name: dto.name }] } });
    if (existing) throw new ConflictException('Attribute already exists');

    return this.prisma.attribute.create({
      data: {
        name: dto.name,
        slug,
        type: dto.type,
        unit: dto.unit,
        isVariantAttribute: dto.isVariantAttribute ?? false,
        isFilterable: dto.isFilterable ?? false,
        sortOrder: dto.sortOrder ?? 0,
      },
      include: { values: true },
    });
  }

  async addValue(attributeId: string, dto: { value: string; displayValue?: string; colorHex?: string; sortOrder?: number }) {
    const attr = await this.prisma.attribute.findUnique({ where: { id: attributeId } });
    if (!attr) throw new NotFoundException('Attribute not found');

    return this.prisma.attributeValue.create({
      data: {
        attributeId,
        value: dto.value,
        displayValue: dto.displayValue ?? dto.value,
        colorHex: dto.colorHex,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
  }

  async deleteValue(valueId: string) {
    await this.prisma.attributeValue.delete({ where: { id: valueId } });
    return { deleted: true };
  }
}
