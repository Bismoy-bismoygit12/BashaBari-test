import type { NextConfig } from 'next';

const apiBaseUrl = (process.env.API_BASE_URL || 'http://127.0.0.1:4000').replace(/\/$/, '');

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  transpilePackages: ['@bashabari/shared'],
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiBaseUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
