import type { NextConfig } from "next";

// The browser only ever talks to this app: /api/v1/* is forwarded to the Mynautra API, so no CORS
// setup is needed and the API address stays out of the client bundle.
const API_URL = process.env.API_URL ?? "http://localhost:4101";

const config: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${API_URL}/api/v1/:path*` }];
  },
  async headers() {
    return [
      {
        // Pages carry link tokens in the fragment; keep them out of any Referer and out of caches.
        source: "/dpvm/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
};

export default config;
