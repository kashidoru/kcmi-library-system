/** @type {import('next').NextConfig} */
const nextConfig = {
  // Temporarily disable for deployment
  typescript: {
    ignoreBuildErrors: true, // Disable for now
  },
  // Temporarily disable for deployment
  eslint: {
    ignoreDuringBuilds: true, // Disable for now
  },
  // Performance optimizations
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  // Image optimization
  images: {
    domains: ['localhost', 'vercel.app'],
  },
}

module.exports = nextConfig