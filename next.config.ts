import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

function loadProfileEnv() {
  const cwd = process.cwd();

  const readEnv = (fileName: string): Record<string, string> => {
    const fullPath = path.join(cwd, fileName);
    if (!fs.existsSync(fullPath)) return {};
    const out: Record<string, string> = {};
    for (const rawLine of fs.readFileSync(fullPath, "utf8").split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      out[key] = val;
    }
    return out;
  };

  // Resolve active profile: explicit env -> .env APP_PROFILE -> fallback from NODE_ENV
  const baseEnv = readEnv(".env");
  const rawProfile = (
    process.env.APP_PROFILE ||
    baseEnv.APP_PROFILE ||
    (process.env.NODE_ENV === "production" ? "prod" : "dev")
  )
    .trim()
    .toLowerCase();
  const profile = rawProfile === "prod" || rawProfile === "production" ? "prod" : "dev";

  const profileVars = readEnv(`.env.${profile}`);
  for (const [key, val] of Object.entries(profileVars)) {
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
  process.env.APP_PROFILE = profile;
  process.env.NEXT_PUBLIC_APP_ENV = process.env.NEXT_PUBLIC_APP_ENV || profile;
}

loadProfileEnv();

const nextConfig: NextConfig = {
  // Allow LAN access from local network (IP: 192.168.1.7) in development
  allowedDevOrigins: [
    'localhost:3000',
    'localhost',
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
