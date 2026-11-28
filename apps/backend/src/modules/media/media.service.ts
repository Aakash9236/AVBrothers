import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuid } from 'uuid';

@Injectable()
export class MediaService {
  constructor(private config: ConfigService) {}

  getUploadTarget(filename: string, mimeType: string) {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(mimeType)) {
      throw new BadRequestException('Only JPEG, PNG, and WebP images are allowed');
    }

    const ext = filename.split('.').pop() || 'webp';
    const key = `products/${new Date().getFullYear()}/${uuid()}.${ext}`;
    const bucket = this.config.get<string>('app.aws.s3Bucket', 'avbrand-media-dev');
    const cdn = this.config.get<string>('app.aws.cloudfrontDomain');

    return {
      key,
      bucket,
      publicUrl: cdn ? `https://${cdn}/${key}` : `https://${bucket}.s3.amazonaws.com/${key}`,
      note: 'Configure AWS_ACCESS_KEY_ID & AWS_SECRET_ACCESS_KEY for S3 presigned PUT URLs.',
    };
  }
}
