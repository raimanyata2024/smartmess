/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // dish photo uploads go through a server action (3 MB max file)
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};
export default nextConfig;
