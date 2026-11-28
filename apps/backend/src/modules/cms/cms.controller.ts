import { Body, Controller, Delete, Get, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CmsService } from './cms.service';
import { Public } from '../../core/decorators/public.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';

@ApiTags('CMS')
@Controller('cms')
export class CmsController {
  constructor(private cms: CmsService) {}

  @Get('homepage')
  @Public()
  homepage() {
    return this.cms.getHomepage();
  }
}

@ApiTags('Admin - CMS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'MARKETING_MANAGER')
@Controller('admin/cms/sections')
export class AdminCmsController {
  constructor(private cms: CmsService) {}

  @Get() list() { return this.cms.listAdmin(); }
  @Post() create(@Body() body: Parameters<CmsService['createSection']>[0]) { return this.cms.createSection(body); }
  @Put(':id') update(@Param('id') id: string, @Body() body: Parameters<CmsService['updateSection']>[1]) {
    return this.cms.updateSection(id, body);
  }
  @Patch('reorder') reorder(@Body('orderedIds') orderedIds: string[]) { return this.cms.reorder(orderedIds); }
  @Delete(':id') remove(@Param('id') id: string) { return this.cms.remove(id); }
}
