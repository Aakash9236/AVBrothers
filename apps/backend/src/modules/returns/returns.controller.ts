import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ReturnStatus, ReturnType } from '@prisma/client';
import { ReturnsService } from './returns.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../core/decorators/current-user.decorator';

@ApiTags('Returns')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('returns')
export class ReturnsController {
  constructor(private returns: ReturnsService) {}

  @Post()
  create(
    @CurrentUser() user: JwtPayload,
    @Body()
    body: {
      orderId: string;
      type?: ReturnType;
      reason: string;
      reasonDetail?: string;
      items: { orderItemId: string; quantity: number; reason?: string }[];
    },
  ) {
    return this.returns.createReturnRequest(user.id, body);
  }

  @Get()
  list(@CurrentUser() user: JwtPayload) {
    return this.returns.getUserReturns(user.id);
  }
}

@ApiTags('Admin - Returns')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'ORDER_MANAGER', 'CUSTOMER_SUPPORT')
@Controller('admin/returns')
export class AdminReturnsController {
  constructor(private returns: ReturnsService) {}

  @Get()
  list(@Query('status') status?: ReturnStatus) {
    return this.returns.listAdmin(status);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() body: { status: ReturnStatus; adminNotes?: string; restoreInventory?: boolean },
  ) {
    return this.returns.updateReturnStatus(id, body.status, body.adminNotes, body.restoreInventory);
  }
}
