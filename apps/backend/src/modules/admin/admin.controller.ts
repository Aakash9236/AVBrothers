import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../core/decorators/current-user.decorator';

@ApiTags('Admin - Staff & 2FA')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin/staff')
export class AdminController {
  constructor(private admin: AdminService) {}

  @Get()
  @Roles('SUPER_ADMIN')
  listStaff() {
    return this.admin.listStaff();
  }

  @Post()
  @Roles('SUPER_ADMIN')
  createStaff(
    @CurrentUser() user: JwtPayload,
    @Body() body: { email: string; name: string; password: string; roleIds: string[] },
  ) {
    return this.admin.createStaff(user.id, body);
  }

  @Patch(':id/status')
  @Roles('SUPER_ADMIN')
  toggleActive(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body('isActive') isActive: boolean,
  ) {
    return this.admin.toggleStaffActive(user.id, id, isActive);
  }

  @Post('2fa/setup')
  setupTotp(@CurrentUser() user: JwtPayload) {
    return this.admin.setupTotp(user.id);
  }

  @Post('2fa/enable')
  enableTotp(@CurrentUser() user: JwtPayload, @Body('totpCode') totpCode: string) {
    return this.admin.enableTotp(user.id, totpCode);
  }
}
