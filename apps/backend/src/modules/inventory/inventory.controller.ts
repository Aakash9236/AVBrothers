import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../core/decorators/current-user.decorator';

@ApiTags('Admin - Inventory')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'INVENTORY_MANAGER', 'PRODUCT_MANAGER')
@Controller('admin/inventory')
export class AdminInventoryController {
  constructor(private inventory: InventoryService) {}

  @Get()
  list(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('lowStock') lowStock?: string,
  ) {
    return this.inventory.listAdmin(Number(page) || 1, Number(limit) || 20, lowStock === 'true');
  }

  @Patch(':variantId')
  adjust(
    @CurrentUser() user: JwtPayload,
    @Param('variantId') variantId: string,
    @Body() body: { quantity: number; type: 'IN' | 'ADJUSTMENT' | 'DAMAGED'; reason: string },
  ) {
    return this.inventory.adjustStock(variantId, body, user.id);
  }

  @Get(':variantId/movements')
  movements(@Param('variantId') variantId: string) {
    return this.inventory.getMovements(variantId);
  }
}
