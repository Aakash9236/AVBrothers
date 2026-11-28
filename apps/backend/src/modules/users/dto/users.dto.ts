import { IsBoolean, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() avatarUrl?: string;
}

export class CreateAddressDto {
  @ApiProperty() @IsString() @MinLength(2) fullName!: string;
  @ApiProperty() @IsString() @Matches(/^[6-9]\d{9}$/) phone!: string;
  @ApiProperty() @IsString() @MinLength(5) addressLine1!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() addressLine2?: string;
  @ApiProperty() @IsString() @MinLength(2) city!: string;
  @ApiProperty() @IsString() @MinLength(2) state!: string;
  @ApiProperty() @IsString() @Matches(/^[1-9][0-9]{5}$/) pincode!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() country?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isDefault?: boolean;
}

export class UpdateAddressDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) fullName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Matches(/^[6-9]\d{9}$/) phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(5) addressLine1?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() addressLine2?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) city?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) state?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Matches(/^[1-9][0-9]{5}$/) pincode?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isDefault?: boolean;
}
