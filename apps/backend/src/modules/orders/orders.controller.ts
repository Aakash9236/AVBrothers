import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';
import { OrdersService } from './orders.service';
import { PaymentsService } from '../payments/payments.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { RequirePermission } from '../../core/decorators/permissions.decorator';
import { CurrentUser, JwtPayload } from '../../core/decorators/current-user.decorator';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private orders: OrdersService) {}

  @Get()
  list(@CurrentUser() user: JwtPayload, @Query('page') page = '1', @Query('limit') limit = '10') {
    return this.orders.listUserOrders(user.id, Number(page) || 1, Number(limit) || 10);
  }

  @Get(':orderNumber')
  detail(@CurrentUser() user: JwtPayload, @Param('orderNumber') orderNumber: string) {
    return this.orders.getUserOrder(user.id, orderNumber);
  }

  @Get(':orderNumber/invoice')
  invoice(@CurrentUser() user: JwtPayload, @Param('orderNumber') orderNumber: string) {
    return this.orders.getUserOrder(user.id, orderNumber);
  }

  @Post(':id/cancel')
  cancel(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body('reason') reason: string,
  ) {
    return this.orders.cancelUserOrder(user.id, id, reason || 'Cancelled by customer');
  }
}

@ApiTags('Admin - Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles('SUPER_ADMIN', 'ORDER_MANAGER', 'CUSTOMER_SUPPORT')
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(
    private orders: OrdersService,
    private payments: PaymentsService,
  ) {}

  @Get()
  list(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('status') status?: OrderStatus,
    @Query('q') q?: string,
  ) {
    return this.orders.listAdmin(Number(page) || 1, Number(limit) || 20, status, q);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.orders.getAdminOrder(id);
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() body: { status: OrderStatus; note?: string },
  ) {
    return this.orders.updateStatus(id, body.status, body.note, user.id);
  }

  @Post(':id/refund')
  @RequirePermission('payments', 'update')
  refund(
    @Param('id') id: string,
    @Body() body: { amountPaise?: number; reason?: string },
  ) {
    return this.payments.processRefund(id, body.amountPaise, body.reason);
  }
}
