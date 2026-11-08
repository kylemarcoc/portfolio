import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  basePath: '/portfolio/sanitiser',
  trailingSlash: true,
  transpilePackages: ['@portfolio/ui'],
  serverExternalPackages: ['@napi-rs/canvas', 'pdfjs-dist'],
  outputFileTracingIncludes: {
    '/api/inngest': [
      '../../node_modules/pdfjs-dist/package.json',
      '../../node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs',
      '../../node_modules/pdfjs-dist/standard_fonts/**/*',
    ],
  },
};

export default nextConfig;
