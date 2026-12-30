import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const PICTURES = "/:file(.*\\.(?:webp|svg|png|mp4))";
const A_WEEK_THEN_REFRESH = "public, max-age=604800, stale-while-revalidate=2592000";

const movedToDevnet = ["/launch", "/profile", "/raiders", "/raiders/:address", "/raids/:pool"];

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  headers: async () => [
    { source: "/:path*", headers: securityHeaders },
    { source: PICTURES, headers: [{ key: "Cache-Control", value: A_WEEK_THEN_REFRESH }] },
  ],
  redirects: async () =>
    movedToDevnet.map((source) => ({
      source,
      destination: `/devnet${source}`,
      permanent: false,
    })),
  cacheComponents: true,
  partialPrefetching: true,
  experimental: { inlineCss: true },
  reactCompiler: true,
  serverExternalPackages: [
    "@meteora-ag/cp-amm-sdk",
    "@meteora-ag/dynamic-bonding-curve-sdk",
    "@solana/web3.js",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
