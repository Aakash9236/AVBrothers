import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../core/decorators/current-user.decorator';
import { CreateAddressDto, UpdateAddressDto, UpdateProfileDto } from './dto/users.dto';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private users: UsersService) {}

  @Get('me')
  getMe(@CurrentUser() user: JwtPayload) {
    return this.users.findById(user.id);
  }

  @Patch('me')
  updateMe(@CurrentUser() user: JwtPayload, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(user.id, dto);
  }

  @Get('me/addresses')
  getAddresses(@CurrentUser() user: JwtPayload) {
    return this.users.getAddresses(user.id);
  }

  @Post('me/addresses')
  addAddress(@CurrentUser() user: JwtPayload, @Body() dto: CreateAddressDto) {
    return this.users.addAddress(user.id, dto);
  }

  @Put('me/addresses/:id')
  updateAddress(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.users.updateAddress(user.id, id, dto);
  }

  @Delete('me/addresses/:id')
  deleteAddress(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.users.deleteAddress(user.id, id);
  }

  @Patch('me/addresses/:id/default')
  setDefaultAddress(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.users.setDefaultAddress(user.id, id);
  }
}

@ApiTags('Admin - Customers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'CUSTOMER_SUPPORT', 'ORDER_MANAGER')
@Controller('admin/customers')
export class AdminCustomersController {
  constructor(private users: UsersService) {}

  @Get()
  list(@Query('page') page = '1', @Query('limit') limit = '20', @Query('q') q?: string) {
    return this.users.listCustomersAdmin(Number(page) || 1, Number(limit) || 20, q);
  }

  @Patch(':id/status')
  toggleActive(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.users.toggleCustomerActive(id, isActive);
  }
}
