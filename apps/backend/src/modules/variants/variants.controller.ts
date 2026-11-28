import { Body, Controller, Delete, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { VariantsService, CreateVariantInput } from './variants.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';

@ApiTags('Admin - Variants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'PRODUCT_MANAGER')
@Controller('admin/products/:productId/variants')
export class AdminVariantsController {
  constructor(private variants: VariantsService) {}

  @Post()
  create(@Param('productId') productId: string, @Body() body: CreateVariantInput) {
    return this.variants.create(productId, body);
  }

  @Put(':variantId')
  update(
    @Param('productId') productId: string,
    @Param('variantId') variantId: string,
    @Body() body: Partial<CreateVariantInput> & { isActive?: boolean },
  ) {
    return this.variants.update(productId, variantId, body);
  }

  @Delete(':variantId')
  remove(@Param('productId') productId: string, @Param('variantId') variantId: string) {
    return this.variants.remove(productId, variantId);
  }
}
