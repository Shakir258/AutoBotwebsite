import { query } from '@/lib/db';
import { z } from 'zod';
import { JobCreateSchema } from '@/lib/validations';

type JobInput = z.infer<typeof JobCreateSchema>;

/**
 * Find or create a company by name and return its company ID
 */
export async function findOrCreateCompany(companyName?: string | null): Promise<number | null> {
  if (!companyName || !companyName.trim()) return null;
  const trimmed = companyName.trim();
  const normalized = trimmed.toLowerCase();

  const existing = await query<{ id: string }>(
    'SELECT id FROM companies WHERE LOWER(name) = $1 OR normalized_name = $1 LIMIT 1',
    [normalized]
  );

  if (existing.length > 0) {
    return Number(existing[0].id);
  }

  const inserted = await query<{ id: string }>(
    `INSERT INTO companies (name, normalized_name, created_at, updated_at)
     VALUES ($1, $2, NOW(), NOW())
     RETURNING id`,
    [trimmed, normalized]
  );

  return inserted.length > 0 ? Number(inserted[0].id) : null;
}

/**
 * Upsert a single job into PostgreSQL
 */
export async function upsertJob(jobData: JobInput): Promise<{ id: number; action: 'inserted' | 'updated' }> {
  const companyId = await findOrCreateCompany(jobData.companyName);

  // Check if job already exists by platform and platform_job_id
  const existing = await query<{ id: string; status: string }>(
    'SELECT id, status FROM jobs WHERE platform = $1 AND platform_job_id = $2 LIMIT 1',
    [jobData.platform, jobData.platformJobId]
  );

  if (existing.length > 0) {
    const existingId = Number(existing[0].id);
    await query(
      `UPDATE jobs SET
        job_url = COALESCE($1, job_url),
        title = COALESCE($2, title),
        company_id = COALESCE($3, company_id),
        location = COALESCE($4, location),
        salary = COALESCE($5, salary),
        employment_type = COALESCE($6, employment_type),
        experience_min = COALESCE($7, experience_min),
        experience_max = COALESCE($8, experience_max),
        description = COALESCE($9, description),
        skills = COALESCE($10, skills),
        is_easy_apply = COALESCE($11, is_easy_apply),
        is_relevant = COALESCE($12, is_relevant),
        match_score = COALESCE($13, match_score),
        ai_analysis = COALESCE($14, ai_analysis),
        posted_at = COALESCE($15, posted_at),
        updated_at = NOW()
       WHERE id = $16`,
      [
        jobData.jobUrl,
        jobData.title,
        companyId,
        jobData.location || null,
        jobData.salary || null,
        jobData.employmentType || null,
        jobData.experienceMin ?? null,
        jobData.experienceMax ?? null,
        jobData.description || null,
        jobData.skills || null,
        jobData.isEasyApply ?? false,
        jobData.isRelevant ?? false,
        jobData.matchScore ?? 0,
        jobData.aiAnalysis || null,
        jobData.postedAt ? new Date(jobData.postedAt) : null,
        existingId,
      ]
    );
    return { id: existingId, action: 'updated' };
  } else {
    const inserted = await query<{ id: string }>(
      `INSERT INTO jobs (
        platform, platform_job_id, job_url, title, company_id, location, salary,
        employment_type, experience_min, experience_max, description, skills,
        is_easy_apply, is_relevant, match_score, ai_analysis, status,
        posted_at, discovered_at, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12,
        $13, $14, $15, $16, $17,
        $18, NOW(), NOW(), NOW()
      ) RETURNING id`,
      [
        jobData.platform,
        jobData.platformJobId,
        jobData.jobUrl,
        jobData.title,
        companyId,
        jobData.location || null,
        jobData.salary || null,
        jobData.employmentType || null,
        jobData.experienceMin ?? null,
        jobData.experienceMax ?? null,
        jobData.description || null,
        jobData.skills || null,
        jobData.isEasyApply ?? false,
        jobData.isRelevant ?? false,
        jobData.matchScore ?? 0,
        jobData.aiAnalysis || null,
        jobData.status || 'DISCOVERED',
        jobData.postedAt ? new Date(jobData.postedAt) : null,
      ]
    );

    return { id: Number(inserted[0].id), action: 'inserted' };
  }
}

/**
 * Bulk upsert an array of jobs
 */
export async function syncJobs(jobsList: JobInput[]): Promise<{ inserted: number; updated: number; total: number; ids: number[] }> {
  let inserted = 0;
  let updated = 0;
  const ids: number[] = [];

  for (const job of jobsList) {
    const res = await upsertJob(job);
    ids.push(res.id);
    if (res.action === 'inserted') inserted++;
    else updated++;
  }

  return { inserted, updated, total: jobsList.length, ids };
}
