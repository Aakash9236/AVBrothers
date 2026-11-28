import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CollectionsService } from './collections.service';
import { Public } from '../../core/decorators/public.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';

@ApiTags('Collections')
@Controller('collections')
export class CollectionsController {
  constructor(private collections: CollectionsService) {}

  @Get() @Public() list() { return this.collections.findAllPublic(); }
  @Get(':slug') @Public() detail(@Param('slug') slug: string) { return this.collections.findBySlug(slug); }
}

@ApiTags('Admin - Collections')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'PRODUCT_MANAGER', 'MARKETING_MANAGER')
@Controller('admin/collections')
export class AdminCollectionsController {
  constructor(private collections: CollectionsService) {}

  @Get() list() { return this.collections.listAdmin(); }
  @Post() create(@Body() body: { name: string; slug?: string; description?: string; imageUrl?: string; productIds?: string[] }) {
    return this.collections.create(body);
  }
}
