import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { mapSearchProfileRow } from '@/lib/mappers';
import { SearchProfileSchema } from '@/lib/validations';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await query<any>(
      `SELECT * FROM search_profiles ORDER BY id ASC`
    );
    const profiles = rows.map(mapSearchProfileRow);
    return NextResponse.json(profiles);
  } catch (error: unknown) {
    console.error('Error fetching search profiles:', error);
    return NextResponse.json(
      { error: 'Failed to fetch search profiles', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = SearchProfileSchema.parse(body);

    const inserted = await query<{ id: string }>(
      `INSERT INTO search_profiles (
        name, job_titles, required_skills, optional_skills, locations,
        min_experience_years, max_experience_years, platforms,
        search_interval_minutes, max_jobs_per_execution, active, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8,
        $9, $10, $11, NOW(), NOW()
      ) RETURNING id`,
      [
        validated.name,
        validated.jobTitles || null,
        validated.requiredSkills || null,
        validated.optionalSkills || null,
        validated.locations || null,
        validated.minExperienceYears ?? null,
        validated.maxExperienceYears ?? null,
        validated.platforms || 'LINKEDIN, NAUKRI',
        validated.searchIntervalMinutes ?? 30,
        validated.maxJobsPerExecution ?? 30,
        validated.active ?? true,
      ]
    );

    const newId = Number(inserted[0].id);
    const rows = await query<any>('SELECT * FROM search_profiles WHERE id = $1', [newId]);
    return NextResponse.json(mapSearchProfileRow(rows[0]), { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating search profile:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.flatten() }, { status: 400 });
    }
    return NextResponse.json(
      { error: 'Failed to create search profile', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
