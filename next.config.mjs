/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== "production";

// Inline scripts are needed by Next.js hydration and next-themes (no-flash theme script);
// everything else — scripts, data, frames — is locked to this origin.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // dish photo uploads go through a server action (3 MB max file)
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
    // keep visited pages in the browser's router cache so going back and forth is instant;
    // any server action that changes data calls revalidatePath, which clears it
    staleTimes: { dynamic: 30, static: 300 },
    optimizePackageImports: ["lucide-react", "recharts"],
  },
  // 4K dish photos from Unsplash are resized per device and served as AVIF/WebP, cached for 30 days
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-*" }],
    formats: ["image/avif", "image/webp"],
    qualities: [40, 75, 85],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2560, 3840],
    imageSizes: [32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};
export default nextConfig;
