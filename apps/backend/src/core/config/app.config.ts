import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  apiUrl: process.env.API_URL || 'http://localhost:4000',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:3001').split(','),

  database: {
    url: process.env.DATABASE_URL || '',
  },

  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    ttl: parseInt(process.env.REDIS_TTL_SECONDS || '300', 10),
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-in-prod',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-in-prod',
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  },

  aws: {
    region: process.env.AWS_REGION || 'ap-south-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    s3Bucket: process.env.AWS_S3_BUCKET || 'avbrand-media-dev',
    cloudfrontDomain: process.env.AWS_CLOUDFRONT_DOMAIN || '',
  },

  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },

  shiprocket: {
    email: process.env.SHIPROCKET_EMAIL || '',
    password: process.env.SHIPROCKET_PASSWORD || '',
  },

  email: {
    host: process.env.SMTP_HOST || 'localhost',
    port: parseInt(process.env.SMTP_PORT || '1025', 10),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    fromName: process.env.EMAIL_FROM_NAME || 'AV Brothers',
    fromAddress: process.env.EMAIL_FROM_ADDRESS || 'noreply@avbrand.com',
  },

  sms: {
    msg91AuthKey: process.env.MSG91_AUTH_KEY || '',
    msg91SenderId: process.env.MSG91_SENDER_ID || 'AVBRAND',
    msg91OtpTemplateId: process.env.MSG91_OTP_TEMPLATE_ID || '',
  },

  sentry: {
    dsn: process.env.SENTRY_DSN || '',
  },

  totp: {
    issuer: process.env.TOTP_ISSUER || 'AV Brothers Admin',
  },

  inventory: {
    reservationMinutes: parseInt(process.env.INVENTORY_RESERVATION_MINUTES || '15', 10),
    lowStockThreshold: parseInt(process.env.LOW_STOCK_THRESHOLD || '5', 10),
  },

  cod: {
    maxOrderValuePaise: parseInt(process.env.COD_MAX_ORDER_VALUE_PAISE || '500000', 10),
    enabled: process.env.COD_ENABLED !== 'false',
  },

  returns: {
    windowDays: parseInt(process.env.RETURN_WINDOW_DAYS || '7', 10),
  },
}));
