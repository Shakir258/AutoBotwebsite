import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { JOB_SELECT_FIELDS, mapJobRow } from '@/lib/mappers';
import { JobUpdateStatusSchema } from '@/lib/validations';
import { requireAuth, isAdmin } from '@/lib/auth';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;

  try {
    const { id } = await params;
    const jobId = parseInt(id, 10);
    if (isNaN(jobId)) {
      return NextResponse.json({ error: 'Invalid job ID' }, { status: 400 });
    }

    const checkParams: any[] = [jobId];
    const ownerCheck = isAdmin(session) ? '' : 'AND user_id = $2';
    if (!isAdmin(session)) checkParams.push(session.userId);
    const owned = await query<{ id: string }>(`SELECT id FROM jobs WHERE id = $1 ${ownerCheck} LIMIT 1`, checkParams);
    if (owned.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const body = await request.json();
    const validated = JobUpdateStatusSchema.parse(body);

    await query(
      `UPDATE jobs SET status = $1, updated_at = NOW() WHERE id = $2`,
      [validated.status, jobId]
    );

    // If marked as APPLIED, ensure an entry exists in job_applications
    if (validated.status === 'APPLIED') {
      const existingApp = await query('SELECT id FROM job_applications WHERE job_id = $1 LIMIT 1', [jobId]);
      if (existingApp.length === 0) {
        await query(
          `INSERT INTO job_applications (job_id, status, applied_at, created_at, updated_at)
           VALUES ($1, 'APPLIED', NOW(), NOW(), NOW())`,
          [jobId]
        );
      } else {
        await query(
          `UPDATE job_applications SET status = 'APPLIED', applied_at = NOW(), updated_at = NOW() WHERE job_id = $1`,
          [jobId]
        );
      }
    }

    const rows = await query<any>(
      `SELECT ${JOB_SELECT_FIELDS}
       FROM jobs
       LEFT JOIN companies ON jobs.company_id = companies.id
       WHERE jobs.id = $1 LIMIT 1`,
      [jobId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    return NextResponse.json(mapJobRow(rows[0]));
  } catch (error: unknown) {
    console.error('Error updating job status:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid status', details: error.flatten() }, { status: 400 });
    }
    return NextResponse.json(
      { error: 'Failed to update job status', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
