import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { mapSearchProfileRow } from '@/lib/mappers';
import { requireAuth, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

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

    const updated = await query<{ id: string }>(
      `UPDATE search_profiles SET active = NOT COALESCE(active, true), updated_at = NOW()
       WHERE id = $1 ${admin ? '' : 'AND user_id = $2'} RETURNING id`,
      admin ? [profileId] : [profileId, session.userId]
    );
    if (updated.length === 0) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    const rows = await query<any>('SELECT * FROM search_profiles WHERE id = $1 LIMIT 1', [profileId]);
    return NextResponse.json(mapSearchProfileRow(rows[0]));
  } catch (error: unknown) {
    console.error('Error toggling profile:', error);
    return NextResponse.json({ error: 'Failed to toggle profile' }, { status: 500 });
  }
}
