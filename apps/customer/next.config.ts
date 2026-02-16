import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@mot/ui', '@mot/api-client', '@mot/auth', '@mot/types', '@mot/utils'],

  env: {
    // Use proxy for API requests in development to avoid cross-origin cookie issues
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || '/api/proxy',
    NEXT_PUBLIC_WS_URL: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080/motapp/v1/ws',
    NEXT_PUBLIC_DEV_MODE: process.env.NEXT_PUBLIC_DEV_MODE || 'true', // Allow weak passwords in dev
  },

  // Enable experimental features
  experimental: {
    optimizePackageImports: ['@mot/ui'],
  },
};

export default nextConfig;

