/** @type {import('next').NextConfig} */
const nextConfig = {
  // Production-ready TypeScript support
  typescript: {
    ignoreBuildErrors: false, // Enable for production
  },
  // Production-ready ESLint support
  eslint: {
    ignoreDuringBuilds: false, // Enable for production
  },
  // Performance optimizations
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  // Production optimizations
  swcMinify: true,
  // Image optimization
  images: {
    domains: ['localhost', 'vercel.app'],
  },
}

module.exports = nextConfig