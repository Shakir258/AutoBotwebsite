import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { mapSearchProfileRow } from '@/lib/mappers';
import { requireAuth, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  try {
    const { id } = await params;
    const profileId = parseInt(id, 10);
    if (isNaN(profileId)) {
      return NextResponse.json({ error: 'Invalid profile ID' }, { status: 400 });
    }

    const rows = await query<any>(
      `SELECT * FROM search_profiles WHERE id = $1 ${admin ? '' : 'AND user_id = $2'} LIMIT 1`,
      admin ? [profileId] : [profileId, session.userId]
    );
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    return NextResponse.json(mapSearchProfileRow(rows[0]));
  } catch (error: unknown) {
    console.error('Error fetching profile:', error);
    return NextResponse.json({ error: 'Failed to fetch search profile' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  try {
    const { id } = await params;
    const profileId = parseInt(id, 10);
    if (isNaN(profileId)) {
      return NextResponse.json({ error: 'Invalid profile ID' }, { status: 400 });
    }

    const existing = await query<{ id: string }>(
      `SELECT id FROM search_profiles WHERE id = $1 ${admin ? '' : 'AND user_id = $2'} LIMIT 1`,
      admin ? [profileId] : [profileId, session.userId]
    );
    if (existing.length === 0) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    const body = await request.json();
    const allowed = [
      'name', 'job_titles', 'required_skills', 'optional_skills',
      'locations', 'min_experience_years', 'max_experience_years',
      'platforms', 'search_interval_minutes', 'max_jobs_per_execution', 'active'
    ];

    const updates: string[] = [];
    const values: any[] = [];
    let idx = 1;

    for (const [key, val] of Object.entries(body)) {
      const snakeKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
      if (allowed.includes(snakeKey)) {
        updates.push(`${snakeKey} = $${idx}`);
        values.push(val);
        idx++;
      }
    }

    if (updates.length > 0) {
      updates.push(`updated_at = NOW()`);
      values.push(profileId);
      await query(`UPDATE search_profiles SET ${updates.join(', ')} WHERE id = $${idx}`, values);
    }

    const rows = await query<any>('SELECT * FROM search_profiles WHERE id = $1 LIMIT 1', [profileId]);
    return NextResponse.json(mapSearchProfileRow(rows[0]));
  } catch (error: unknown) {
    console.error('Error updating profile:', error);
    return NextResponse.json({ error: 'Failed to update search profile' }, { status: 500 });
  }
}
