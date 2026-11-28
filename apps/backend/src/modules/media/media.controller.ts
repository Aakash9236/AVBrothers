import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { MediaService } from './media.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';

@ApiTags('Admin - Media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'PRODUCT_MANAGER', 'MARKETING_MANAGER')
@Controller('admin/media')
export class AdminMediaController {
  constructor(private media: MediaService) {}

  @Post('presign')
  presign(@Body() body: { filename: string; mimeType: string }) {
    return this.media.getUploadTarget(body.filename, body.mimeType);
  }
}
