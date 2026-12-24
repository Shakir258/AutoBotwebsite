import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { JOB_SELECT_FIELDS, mapJobApplicationRow } from '@/lib/mappers';
import { requireAuth, getOwnerScope } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || '';
    const page = Math.max(0, parseInt(searchParams.get('page') || '0', 10) || 0);
    const pageSize = Math.min(200, Math.max(1, parseInt(searchParams.get('pageSize') || searchParams.get('size') || '50', 10) || 50));
    const offset = page * pageSize;

    const conditions: string[] = [];
    const params: any[] = [];
    let idx = 1;

    const owner = getOwnerScope(session, 'jobs.user_id', idx);
    if (owner.clause) {
      conditions.push(owner.clause);
      params.push(...owner.params);
      idx = owner.nextIndex;
    }

    if (status && status !== 'ALL' && status !== 'ALL_APPS') {
      conditions.push(`(job_applications.status = $${idx} OR jobs.status = $${idx})`);
      params.push(status);
      idx++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT
        job_applications.id as app_id,
        job_applications.status as app_status,
        job_applications.applied_at,
        job_applications.resume_version,
        job_applications.application_url as app_application_url,
        job_applications.error_message,
        job_applications.automation_run_id,
        job_applications.created_at as app_created_at,
        job_applications.updated_at as app_updated_at,
        ${JOB_SELECT_FIELDS}
      FROM job_applications
      JOIN jobs ON job_applications.job_id = jobs.id
      LEFT JOIN companies ON jobs.company_id = companies.id
      ${whereClause}
      ORDER BY COALESCE(job_applications.applied_at, job_applications.created_at) DESC NULLS LAST, job_applications.id DESC
      LIMIT $${idx} OFFSET $${idx + 1}
    `;
    params.push(pageSize, offset);

    const rows = await query<any>(sql, params);
    const applications = rows.map(mapJobApplicationRow);

    return NextResponse.json(applications);
  } catch (error: unknown) {
    console.error('Error fetching applications:', error);
    return NextResponse.json(
      { error: 'Failed to fetch applications from PostgreSQL', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
