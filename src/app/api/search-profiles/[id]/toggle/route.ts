import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { mapSearchProfileRow } from '@/lib/mappers';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const profileId = parseInt(id, 10);
    if (isNaN(profileId)) {
      return NextResponse.json({ error: 'Invalid profile ID' }, { status: 400 });
    }

    await query(
      `UPDATE search_profiles SET
        active = NOT COALESCE(active, true),
        updated_at = NOW()
       WHERE id = $1`,
      [profileId]
    );

    const rows = await query<any>('SELECT * FROM search_profiles WHERE id = $1 LIMIT 1', [profileId]);
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    return NextResponse.json(mapSearchProfileRow(rows[0]));
  } catch (error: unknown) {
    console.error('Error toggling profile:', error);
    return NextResponse.json(
      { error: 'Failed to toggle profile', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
