import { IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class VerifyTotpDto {
  @ApiProperty() @IsString() partialToken: string = '';
  @ApiProperty() @IsString() @Length(6, 6) totpCode: string = '';
}
