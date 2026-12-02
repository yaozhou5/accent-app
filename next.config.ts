import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      // The homepage is the static landing page (public/home2/index.html).
      // The previous homepage, the newsletter concept page, is still at public/newsletter/index.html.
      beforeFiles: [{ source: "/", destination: "/home2/index.html" }],
      afterFiles: [
        // The stage: standalone live-writing pages (public/stage), no analytics.
        // New landing page draft (public/home2), not linked from anywhere yet.
        { source: "/new", destination: "/home2/index.html" },
        { source: "/voice-test", destination: "/voicetest/index.html" },
        { source: "/stage", destination: "/stage/index.html" },
        { source: "/stage/piece", destination: "/stage/piece.html" },
        { source: "/stage/write/:secret", destination: "/stage/write.html" },
        { source: "/stage/watch/:room", destination: "/stage/watch.html" },
        {
          source: "/ingest/static/:path*",
          destination: "https://eu-assets.i.posthog.com/static/:path*",
        },
        {
          source: "/ingest/:path*",
          destination: "https://eu.i.posthog.com/:path*",
        },
      ],
    };
  },
  async redirects() {
    return [
      {
        source: "/play",
        destination: "/",
        permanent: true,
      },
      {
        source: "/game",
        destination: "/",
        permanent: true,
      },
      {
        source: "/clock",
        destination: "/practice",
        permanent: true,
      },
      {
        source: "/onboard/:path*",
        destination: "/voice",
        permanent: false,
      },
      {
        source: "/privacy-contact",
        destination: "/privacy",
        permanent: true,
      },
    ];
  },
  // Required to support PostHog trailing slash API requests
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
