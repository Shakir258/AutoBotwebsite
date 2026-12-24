import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { JOB_SELECT_FIELDS, mapJobRow } from '@/lib/mappers';
import { MarkAppliedSchema } from '@/lib/validations';
import { requireAuth, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(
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

    let notes: string | null = null;
    let resumeVersion: string = 'v1_fullstack_resume.pdf';
    try {
      const body = await request.json();
      const parsed = MarkAppliedSchema.safeParse(body);
      if (parsed.success) {
        if (parsed.data.notes) notes = parsed.data.notes;
        if (parsed.data.resumeVersion) resumeVersion = parsed.data.resumeVersion;
      }
    } catch {
      // Body may be empty on direct button click
    }

    // 1. Update jobs table status
    await query(
      `UPDATE jobs SET status = 'APPLIED', updated_at = NOW() WHERE id = $1`,
      [jobId]
    );

    // 2. Insert or update job_applications
    let applicationId: number;
    const existingApp = await query<{ id: string }>(
      'SELECT id FROM job_applications WHERE job_id = $1 LIMIT 1',
      [jobId]
    );

    if (existingApp.length > 0) {
      applicationId = Number(existingApp[0].id);
      await query(
        `UPDATE job_applications SET
          status = 'APPLIED',
          applied_at = NOW(),
          resume_version = COALESCE($1, resume_version),
          error_message = $2,
          updated_at = NOW()
         WHERE id = $3`,
        [resumeVersion, notes, applicationId]
      );
    } else {
      const inserted = await query<{ id: string }>(
        `INSERT INTO job_applications (
          job_id, status, applied_at, resume_version, error_message, created_at, updated_at
        ) VALUES (
          $1, 'APPLIED', NOW(), $2, $3, NOW(), NOW()
        ) RETURNING id`,
        [jobId, resumeVersion, notes]
      );
      applicationId = Number(inserted[0].id);
    }

    // 3. Fetch full job details
    const jobRows = await query<any>(
      `SELECT ${JOB_SELECT_FIELDS}
       FROM jobs
       LEFT JOIN companies ON jobs.company_id = companies.id
       WHERE jobs.id = $1 LIMIT 1`,
      [jobId]
    );

    if (jobRows.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const job = mapJobRow(jobRows[0]);

    return NextResponse.json({
      id: applicationId,
      job,
      status: 'APPLIED',
      appliedAt: new Date().toISOString(),
      resumeVersion,
      applicationUrl: job.jobUrl,
      errorMessage: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('Error applying to job:', error);
    return NextResponse.json(
      { error: 'Failed to record application in PostgreSQL', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
