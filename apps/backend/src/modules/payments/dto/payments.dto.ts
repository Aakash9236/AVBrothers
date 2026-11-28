import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyPaymentDto {
  @ApiProperty() @IsString() @MinLength(1) razorpayOrderId!: string;
  @ApiProperty() @IsString() @MinLength(1) razorpayPaymentId!: string;
  @ApiProperty() @IsString() @MinLength(1) razorpaySignature!: string;
}

