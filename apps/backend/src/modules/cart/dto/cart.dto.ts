import { IsInt, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddToCartDto {
  @ApiProperty() @IsUUID() variantId!: string;
  @ApiProperty() @IsInt() @Min(1) @Max(10) quantity!: number;
}

export class UpdateCartItemDto {
  @ApiProperty() @IsInt() @Min(1) @Max(10) quantity!: number;
}

export class ApplyCouponDto {
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(50) couponCode!: string;
}

export class MergeCartDto {
  @ApiProperty() @IsString() @MinLength(1) guestSessionId!: string;
}

