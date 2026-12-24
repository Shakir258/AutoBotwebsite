import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const contactId = parseInt(id, 10);
    if (isNaN(contactId)) {
      return NextResponse.json({ error: 'Invalid contact ID' }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const ignored = Boolean(body.ignored ?? true);

    const rows = await query<any>(
      `UPDATE contacts
       SET ignored = $1,
           ignored_at = CASE WHEN $1 THEN NOW() ELSE NULL END,
           updated_at = NOW()
       WHERE id = $2
       RETURNING id, ignored, ignored_at`,
      [ignored, contactId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Contact not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      contactId,
      ignored: Boolean(rows[0].ignored),
      ignoredAt: rows[0].ignored_at ? new Date(rows[0].ignored_at).toISOString() : null,
    });
  } catch (error: unknown) {
    console.error('Error toggling contact ignored status:', error);
    return NextResponse.json({ error: 'Failed to update ignored status' }, { status: 500 });
  }
}
