import { NextRequest, NextResponse } from 'next/server';
import { BulkJobSyncSchema, JobCreateSchema } from '@/lib/validations';
import { syncJobs, upsertJob } from '@/lib/job-sync';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const VALID_API_KEY = process.env.API_KEY || 'autobot_secret_sync_key_123';

export async function POST(request: NextRequest) {
  try {
    // Check API Key
    const apiKey =
      request.headers.get('x-api-key') ||
      request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');

    if (!apiKey || apiKey !== VALID_API_KEY) {
      return NextResponse.json(
        {
          error: 'Unauthorized: Invalid or missing x-api-key header.',
          hint: 'Provide header x-api-key: <your_secret_api_key>',
        },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Check if it's bulk or single
    if (Array.isArray(body)) {
      const validated = z.array(JobCreateSchema).parse(body);
      const res = await syncJobs(validated);
      return NextResponse.json({
        success: true,
        message: `Successfully synchronized ${res.total} jobs (${res.inserted} newly inserted, ${res.updated} updated).`,
        ...res,
      });
    } else if (body && Array.isArray(body.jobs)) {
      const validated = BulkJobSyncSchema.parse(body);
      const res = await syncJobs(validated.jobs);
      return NextResponse.json({
        success: true,
        message: `Successfully synchronized ${res.total} jobs (${res.inserted} newly inserted, ${res.updated} updated).`,
        ...res,
      });
    } else {
      const validated = JobCreateSchema.parse(body);
      const res = await upsertJob(validated);
      return NextResponse.json({
        success: true,
        message: `Successfully ${res.action} job ID ${res.id}`,
        ...res,
      });
    }
  } catch (error: unknown) {
    console.error('Error syncing scraper jobs:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.flatten() }, { status: 400 });
    }
    return NextResponse.json(
      { error: 'Failed to process sync payload in PostgreSQL', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
