import type { NextConfig } from 'next';

const defaultBackend = process.env.VERCEL
  ? 'https://av-brothers-backend.onrender.com'
  : 'http://localhost:4000';

const backendOrigin = (process.env.BACKEND_ORIGIN || defaultBackend).replace(/\/$/, '');

const nextConfig: NextConfig = {
  transpilePackages: ['@av/ui', '@av/config'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: 'localhost' },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/v1/:path*',
        destination: `${backendOrigin}/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
