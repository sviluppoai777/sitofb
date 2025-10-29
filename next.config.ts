
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typescript: {
    // ⚠️ Temporarily ignore TypeScript errors for deployment
    ignoreBuildErrors: true,
  },
  eslint: {
    // ⚠️ Temporarily ignore ESLint errors for deployment
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
  },
  /* config options here */
};

export default nextConfig;
