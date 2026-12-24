import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { JOB_SELECT_FIELDS, mapJobRow } from '@/lib/mappers';
import { JobCreateSchema, BulkJobSyncSchema } from '@/lib/validations';
import { syncJobs, upsertJob } from '@/lib/job-sync';
import { requireAuth, getOwnerScope } from '@/lib/auth';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;

  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(0, parseInt(searchParams.get('page') || '0', 10) || 0);
    const pageSize = Math.min(200, Math.max(1, parseInt(searchParams.get('pageSize') || searchParams.get('size') || '30', 10) || 30));
    const offset = page * pageSize;

    const search = searchParams.get('search') || searchParams.get('q') || '';
    const platform = searchParams.get('platform') || '';
    const status = searchParams.get('status') || '';
    const relevance = searchParams.get('relevance') || '';
    const minScore = searchParams.get('minScore') ? parseInt(searchParams.get('minScore')!, 10) : null;
    const sortBy = searchParams.get('sortBy') || 'newest';

    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    const owner = getOwnerScope(session, 'jobs.user_id', paramIndex);
    if (owner.clause) {
      conditions.push(owner.clause);
      params.push(...owner.params);
      paramIndex = owner.nextIndex;
    }

    // Search query
    if (search.trim()) {
      const q = `%${search.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(jobs.title) LIKE $${paramIndex} OR
        LOWER(companies.name) LIKE $${paramIndex} OR
        LOWER(jobs.location) LIKE $${paramIndex} OR
        LOWER(jobs.skills) LIKE $${paramIndex}
      )`);
      params.push(q);
      paramIndex++;
    }

    // Platform filter
    if (platform && platform !== 'ALL') {
      conditions.push(`UPPER(jobs.platform) = $${paramIndex}`);
      params.push(platform.toUpperCase());
      paramIndex++;
    }

    // Status filter
    if (status && status !== 'ALL') {
      conditions.push(`jobs.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    // Relevance filter
    if (relevance === 'RELEVANT_ONLY') {
      conditions.push(`(jobs.is_relevant = true OR (jobs.match_score IS NOT NULL AND jobs.match_score >= 50))`);
    } else if (relevance === 'SCORE_70') {
      conditions.push(`(jobs.match_score IS NOT NULL AND jobs.match_score >= 70)`);
    } else if (relevance === 'SCORE_50') {
      conditions.push(`(jobs.match_score IS NOT NULL AND jobs.match_score >= 50)`);
    }

    if (minScore != null && !isNaN(minScore)) {
      conditions.push(`(jobs.match_score IS NOT NULL AND jobs.match_score >= $${paramIndex})`);
      params.push(minScore);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Sorting
    let orderClause = 'ORDER BY jobs.discovered_at DESC NULLS LAST, jobs.id DESC';
    if (sortBy === 'score') {
      orderClause = 'ORDER BY jobs.match_score DESC NULLS LAST, jobs.discovered_at DESC';
    } else if (sortBy === 'title') {
      orderClause = 'ORDER BY jobs.title ASC';
    }

    // Total count query
    const countSql = `
      SELECT count(*) as count
      FROM jobs
      LEFT JOIN companies ON jobs.company_id = companies.id
      ${whereClause}
    `;
    const countResult = await query<{ count: string }>(countSql, params);
    const totalCount = Number(countResult[0]?.count || 0);

    // Jobs query
    const selectSql = `
      SELECT ${JOB_SELECT_FIELDS}
      FROM jobs
      LEFT JOIN companies ON jobs.company_id = companies.id
      ${whereClause}
      ${orderClause}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    params.push(pageSize, offset);

    const rows = await query<any>(selectSql, params);
    const jobs = rows.map(mapJobRow);

    return NextResponse.json(jobs, {
      headers: {
        'X-Total-Count': String(totalCount),
        'X-Page': String(page),
        'X-Page-Size': String(pageSize),
      },
    });
  } catch (error: unknown) {
    console.error('Error fetching jobs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch jobs from PostgreSQL', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();

    // Check if it's bulk or single
    if (Array.isArray(body)) {
      const validated = z.array(JobCreateSchema).parse(body);
      const res = await syncJobs(validated);
      return NextResponse.json({ success: true, ...res }, { status: 201 });
    } else if (body && Array.isArray(body.jobs)) {
      const validated = BulkJobSyncSchema.parse(body);
      const res = await syncJobs(validated.jobs);
      return NextResponse.json({ success: true, ...res }, { status: 201 });
    } else {
      const validated = JobCreateSchema.parse(body);
      const res = await upsertJob(validated);
      return NextResponse.json({ success: true, ...res }, { status: 201 });
    }
  } catch (error: unknown) {
    console.error('Error saving jobs:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.flatten() }, { status: 400 });
    }
    return NextResponse.json(
      { error: 'Failed to save job in PostgreSQL', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
