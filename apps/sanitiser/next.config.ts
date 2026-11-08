import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  basePath: '/portfolio/sanitiser',
  trailingSlash: true,
  transpilePackages: ['@portfolio/ui'],
  serverExternalPackages: ['@napi-rs/canvas'],
};

export default nextConfig;
