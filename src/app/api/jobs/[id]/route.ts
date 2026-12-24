import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { JOB_SELECT_FIELDS, mapJobRow } from '@/lib/mappers';
import { JobUpdateStatusSchema } from '@/lib/validations';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const jobId = parseInt(id, 10);
    if (isNaN(jobId)) {
      return NextResponse.json({ error: 'Invalid job ID' }, { status: 400 });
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
    console.error('Error fetching job details:', error);
    return NextResponse.json(
      { error: 'Failed to fetch job', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const jobId = parseInt(id, 10);
    if (isNaN(jobId)) {
      return NextResponse.json({ error: 'Invalid job ID' }, { status: 400 });
    }

    const body = await request.json();
    const validated = JobUpdateStatusSchema.safeParse(body);

    if (validated.success) {
      await query(
        `UPDATE jobs SET status = $1, updated_at = NOW() WHERE id = $2`,
        [validated.data.status, jobId]
      );
    } else {
      // General field update
      const allowedFields = ['status', 'is_relevant', 'match_score', 'ai_analysis', 'title', 'location', 'salary'];
      const updates: string[] = [];
      const values: any[] = [];
      let idx = 1;

      for (const [key, val] of Object.entries(body)) {
        const snakeKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
        if (allowedFields.includes(snakeKey)) {
          updates.push(`${snakeKey} = $${idx}`);
          values.push(val);
          idx++;
        }
      }

      if (updates.length > 0) {
        updates.push(`updated_at = NOW()`);
        values.push(jobId);
        await query(
          `UPDATE jobs SET ${updates.join(', ')} WHERE id = $${idx}`,
          values
        );
      }
    }

    // Fetch and return updated job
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
    console.error('Error updating job:', error);
    return NextResponse.json(
      { error: 'Failed to update job', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const jobId = parseInt(id, 10);
    if (isNaN(jobId)) {
      return NextResponse.json({ error: 'Invalid job ID' }, { status: 400 });
    }

    // Delete application records first if any
    await query('DELETE FROM job_applications WHERE job_id = $1', [jobId]);
    await query('DELETE FROM messages WHERE job_id = $1', [jobId]);
    const res = await query('DELETE FROM jobs WHERE id = $1 RETURNING id', [jobId]);

    if (res.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: `Job ${jobId} deleted` });
  } catch (error: unknown) {
    console.error('Error deleting job:', error);
    return NextResponse.json(
      { error: 'Failed to delete job', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
