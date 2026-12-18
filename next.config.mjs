/** @type {import('next').NextConfig} */
const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }]

const nextConfig = {
  images: { unoptimized: true },
  poweredByHeader: false,
  compress: true,
  experimental: { optimizePackageImports: ["lucide-react"] },
  async headers() {
    return [
      { source: "/images/:path*", headers: immutable },
      { source: "/tech/:path*", headers: immutable },
    ]
  },
}

export default nextConfig
