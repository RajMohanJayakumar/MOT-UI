import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@mot/ui', '@mot/types', '@mot/utils'],
  
  experimental: {
    optimizePackageImports: ['@mot/ui'],
  },
};

export default nextConfig;

