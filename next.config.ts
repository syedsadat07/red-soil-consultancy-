import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
    // Hostinger's build server blocks the local connections PostCSS child processes need.
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  poweredByHeader: false,
  // Hides the round "N" badge in development, which covered the bar on phones. Errors still show.
  devIndicators: false,
  // One address per page: www goes to the main domain, so search engines don't see two copies of the site.
  async redirects() {
    return [{ source: "/:path*", has: [{ type: "host", value: "www.redsoilconsultancy.in" }], destination: "https://redsoilconsultancy.in/:path*", permanent: true }];
  },
  async headers() {
    return [
      // The Vercel copy still works, but stays out of search results for the same reason.
      { source: "/:path*", has: [{ type: "host", value: ".*\\.vercel\\.app" }], headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default config;
