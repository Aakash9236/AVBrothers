import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OffersService } from './offers.service';
import { Public } from '../../core/decorators/public.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';

@ApiTags('Offers')
@Controller('offers')
export class OffersController {
  constructor(private offers: OffersService) {}

  @Get('active') @Public() active() { return this.offers.getActiveOffers(); }
}

@ApiTags('Admin - Offers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'MARKETING_MANAGER')
@Controller('admin/offers')
export class AdminOffersController {
  constructor(private offers: OffersService) {}

  @Get() list() { return this.offers.listAdmin(); }
  @Post() create(@Body() body: Parameters<OffersService['createOffer']>[0]) {
    return this.offers.createOffer(body);
  }
}
