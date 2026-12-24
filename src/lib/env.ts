export type AppProfile = 'dev' | 'prod';

function resolveProfile(): AppProfile {
  const raw = (
    process.env.APP_PROFILE ||
    process.env.NEXT_PUBLIC_APP_ENV ||
    (process.env.NODE_ENV === 'production' ? 'prod' : 'dev')
  )
    .trim()
    .toLowerCase();

  if (raw === 'prod' || raw === 'production') return 'prod';
  return 'dev';
}

const profile = resolveProfile();
const isProd = profile === 'prod';
const isDev = profile === 'dev';

export const env = {
  /** Active environment profile ('dev' | 'prod'), mirroring Spring Boot's spring.profiles.active */
  profile,
  isDev,
  isProd,

  /** Public app identity */
  appName:
    process.env.NEXT_PUBLIC_APP_NAME || (isDev ? 'AutoBot (Dev)' : 'AutoBot'),
  appUrl:
    process.env.NEXT_PUBLIC_APP_URL ||
    (isProd ? 'https://your-production-domain.com' : 'http://localhost:3000'),
  logLevel: process.env.LOG_LEVEL || (isDev ? 'debug' : 'info'),

  /** PostgreSQL authoritative database connection */
  databaseUrl:
    (isProd ? process.env.PROD_DATABASE_URL : process.env.DEV_DATABASE_URL) ||
    process.env.DATABASE_URL ||
    'postgresql://postgres:12345678@localhost:5432/autobot',

  /** Secret API key for external scraper sync endpoint (/api/sync/jobs) */
  apiKey:
    (isProd ? process.env.PROD_API_KEY : process.env.DEV_API_KEY) ||
    process.env.API_KEY ||
    'autobot_secret_sync_key_123',

  /** Cookie security flag (defaults true in prod unless COOKIE_SECURE=false for local HTTP prod testing) */
  cookieSecure:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE.toLowerCase() === 'true'
      : isProd && !String(process.env.NEXT_PUBLIC_APP_URL || '').startsWith('http://localhost'),
} as const;
