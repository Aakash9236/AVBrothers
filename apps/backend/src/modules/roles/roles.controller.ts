import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RolesService } from './roles.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';

@ApiTags('Admin - Roles & Permissions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
@Controller('admin/roles')
export class RolesController {
  constructor(private roles: RolesService) {}

  @Get()
  listRoles() {
    return this.roles.findAllRoles();
  }

  @Get('permissions')
  listPermissions() {
    return this.roles.findAllPermissions();
  }

  @Post()
  createRole(@Body() body: { name: string; description?: string; permissionIds?: string[] }) {
    return this.roles.createRole(body.name, body.description, body.permissionIds);
  }

  @Patch(':id/permissions')
  updatePermissions(@Param('id') id: string, @Body('permissionIds') permissionIds: string[]) {
    return this.roles.updateRolePermissions(id, permissionIds);
  }
}
