import type { NextConfig } from "next";

// Static export: the app is client-only (token auth in JSON, no cookies),
// so it builds to plain files in `out/` for Cloudflare Pages.
// cacheComponents is intentionally off: it needs a Node runtime.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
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
