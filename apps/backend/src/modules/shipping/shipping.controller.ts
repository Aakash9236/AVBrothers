import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ShippingService } from './shipping.service';
import { Public } from '../../core/decorators/public.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';

@ApiTags('Shipping')
@Controller('shipping')
export class ShippingController {
  constructor(private shipping: ShippingService) {}

  @Get('serviceability')
  @Public()
  checkPincode(@Query('pincode') pincode: string) {
    return this.shipping.checkPincodeServiceability(pincode || '');
  }

  @Post('webhooks/shiprocket')
  @Public()
  @HttpCode(HttpStatus.OK)
  shiprocketWebhook(@Body() body: { awb?: string; current_status?: string }) {
    return this.shipping.handleTrackingWebhook(body);
  }
}

@ApiTags('Admin - Shipping')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'ORDER_MANAGER')
@Controller('admin/shipping')
export class AdminShippingController {
  constructor(private shipping: ShippingService) {}

  @Get('configs')
  configs() { return this.shipping.getConfigs(); }

  @Patch('configs/:id')
  updateConfig(
    @Param('id') id: string,
    @Body() body: { flatRatePaise?: number; freeShippingThreshold?: number; codExtraChargePaise?: number },
  ) {
    return this.shipping.updateConfig(id, body);
  }

  @Post('orders/:orderId/shipment')
  createShipment(
    @Param('orderId') orderId: string,
    @Body() body: { courierName?: string; awbCode?: string; trackingUrl?: string; estimatedDelivery?: string },
  ) {
    return this.shipping.createShipment(orderId, body);
  }
}
