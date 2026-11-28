import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CouponsService } from './coupons.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';

@ApiTags('Admin - Coupons')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'MARKETING_MANAGER')
@Controller('admin/coupons')
export class AdminCouponsController {
  constructor(private coupons: CouponsService) {}

  @Get() list() { return this.coupons.listAdmin(); }
  @Post() create(@Body() body: Parameters<CouponsService['create']>[0]) {
    return this.coupons.create(body);
  }
}
