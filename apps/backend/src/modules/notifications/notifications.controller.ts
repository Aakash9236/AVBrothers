import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { CurrentUser, JwtPayload } from '../../core/decorators/current-user.decorator';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private notifications: NotificationsService) {}

  @Post('back-in-stock')
  subscribeBackInStock(
    @CurrentUser() user: JwtPayload,
    @Body() body: { productId: string; email: string; variantId?: string },
  ) {
    return this.notifications.subscribeBackInStock(user.id, body.productId, body.email, body.variantId);
  }
}
