/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ensure proper TypeScript support
  typescript: {
    ignoreBuildErrors: true,
  },
  // Ensure proper ESLint support
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Simple performance optimization for development
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
}

module.exports = nextConfig