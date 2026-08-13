import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: [
    '@quant/shared',
    '@quant/license',
    '@quant/database',
    '@quant/auth',
    '@quant/storage',
    '@quant/trading',
  ],
  serverExternalPackages: ['@node-rs/argon2', '@prisma/client', 'prisma'],
};

export default nextConfig;
