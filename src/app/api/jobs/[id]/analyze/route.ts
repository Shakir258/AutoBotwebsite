import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { JOB_SELECT_FIELDS, mapJobRow } from '@/lib/mappers';

export const dynamic = 'force-dynamic';

export async function POST(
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

    const job = mapJobRow(rows[0]);

    // Intelligent keyword & match evaluation
    const targetKeywords = [
      'react', 'next.js', 'typescript', 'javascript', 'node.js', 'postgres',
      'postgresql', 'sql', 'fullstack', 'frontend', 'backend', 'api', 'rest',
      'java', 'spring', 'developer', 'software engineer'
    ];

    const jobText = `${job.title} ${job.description || ''} ${job.skills || ''}`.toLowerCase();
    const matched = targetKeywords.filter((k) => jobText.includes(k));
    const matchCount = matched.length;

    const baseScore = Math.min(95, Math.max(55, Math.round((matchCount / 6) * 75) + 20));
    const isRelevant = baseScore >= 60;
    const aiAnalysis = `### Standalone Relevance Analysis
- **Overall Match**: ${baseScore}% (${isRelevant ? 'High Compatibility' : 'Moderate Compatibility'})
- **Key Matched Skills**: ${matched.slice(0, 8).join(', ') || 'General Software Engineering'}
- **Target Role Fit**: "${job.title}" aligns with configured software developer profile.
- **Recommendations**: Highlight relevant full-stack TypeScript, React, and backend API engineering experience in your initial cover message.`;

    await query(
      `UPDATE jobs SET
        match_score = $1,
        is_relevant = $2,
        ai_analysis = $3,
        updated_at = NOW()
       WHERE id = $4`,
      [baseScore, isRelevant, aiAnalysis, jobId]
    );

    const updatedRows = await query<any>(
      `SELECT ${JOB_SELECT_FIELDS}
       FROM jobs
       LEFT JOIN companies ON jobs.company_id = companies.id
       WHERE jobs.id = $1 LIMIT 1`,
      [jobId]
    );

    return NextResponse.json(mapJobRow(updatedRows[0]));
  } catch (error: unknown) {
    console.error('Error analyzing job:', error);
    return NextResponse.json(
      { error: 'Failed to analyze job', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
