import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow LAN access from local network in development
  allowedDevOrigins: [
    'localhost:3000',
    'localhost',
    '192.168.1.12:3000',
    '192.168.1.12',
    '192.168.1.7:3000',
    '192.168.1.7',
    '127.0.0.1:3000',
    '127.0.0.1',
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PATCH,PUT,DELETE,OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization, x-api-key, X-Requested-With' },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/proxy/api/:path*',
        destination: '/api/:path*',
      },
      {
        source: '/api/proxy/:path*',
        destination: '/api/:path*',
      },
    ];
  },
};

export default nextConfig;
