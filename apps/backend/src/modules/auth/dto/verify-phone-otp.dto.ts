import { IsString, Length, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class VerifyPhoneOtpDto {
  @ApiProperty() @IsString() @Matches(/^[6-9]\d{9}$/) phone: string = '';
  @ApiProperty() @IsString() @Length(6, 6) otp: string = '';
}
