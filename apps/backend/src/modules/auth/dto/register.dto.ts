import {
  IsEmail,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string = '';

  @ApiProperty()
  @IsEmail({}, { message: 'Please enter a valid email address' })
  email: string = '';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^[6-9]\d{9}$/, { message: 'Enter a valid 10-digit Indian mobile number' })
  phone?: string;

  @ApiProperty()
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(72)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/, {
    message: 'Password must contain uppercase, lowercase, and at least one number',
  })
  password: string = '';

  /** Anti-bot honeypot field — must remain empty */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  website?: string;

  /** Anti-bot form render timestamp (ms) */
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  formStartedAt?: number;
}
