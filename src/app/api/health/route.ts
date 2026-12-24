import { NextResponse } from 'next/server';
import { testConnection } from '@/lib/db';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

export async function GET() {
  const dbStatus = await testConnection();

  if (!dbStatus.ok) {
    return NextResponse.json(
      {
        status: 'error',
        profile: env.profile,
        database: 'disconnected',
        error: dbStatus.error,
        message: 'PostgreSQL database unreachable. Ensure PostgreSQL is active on port 5432.',
      },
      { status: 503 }
    );
  }

  return NextResponse.json({
    status: 'ok',
    profile: env.profile,
    appName: env.appName,
    database: 'connected',
    backend: 'Next.js Native Independent Backend',
    timestamp: new Date().toISOString(),
  });
}
