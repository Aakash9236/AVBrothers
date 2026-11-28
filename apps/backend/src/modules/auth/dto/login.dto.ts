import { IsEmail, IsOptional, IsString, MinLength, Matches } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class LoginDto {
  @ApiPropertyOptional() @IsOptional() @IsEmail() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Matches(/^[6-9]\d{9}$/) phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) password: string = '';
}
