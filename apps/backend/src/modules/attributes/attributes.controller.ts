import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AttributeType } from '@prisma/client';
import { AttributesService } from './attributes.service';
import { Public } from '../../core/decorators/public.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';

@ApiTags('Attributes')
@Controller('attributes')
export class AttributesController {
  constructor(private attributes: AttributesService) {}

  @Get()
  @Public()
  list(@Query('filterable') filterable?: string) {
    return this.attributes.findAll(filterable === 'true');
  }
}

@ApiTags('Admin - Attributes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'PRODUCT_MANAGER')
@Controller('admin/attributes')
export class AdminAttributesController {
  constructor(private attributes: AttributesService) {}

  @Get()
  listAll() {
    return this.attributes.findAll(false);
  }

  @Post()
  create(
    @Body()
    body: {
      name: string;
      slug?: string;
      type: AttributeType;
      unit?: string;
      isVariantAttribute?: boolean;
      isFilterable?: boolean;
      sortOrder?: number;
    },
  ) {
    return this.attributes.create(body);
  }

  @Post(':id/values')
  addValue(
    @Param('id') id: string,
    @Body() body: { value: string; displayValue?: string; colorHex?: string; sortOrder?: number },
  ) {
    return this.attributes.addValue(id, body);
  }

  @Delete('values/:valueId')
  deleteValue(@Param('valueId') valueId: string) {
    return this.attributes.deleteValue(valueId);
  }
}
