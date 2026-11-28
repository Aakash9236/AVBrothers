import { Module } from '@nestjs/common';
import { UsersController, AdminCustomersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController, AdminCustomersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
