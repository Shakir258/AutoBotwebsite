import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireAuth, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  try {
    const { id } = await params;
    const contactId = parseInt(id, 10);
    if (isNaN(contactId)) {
      return NextResponse.json({ error: 'Invalid contact ID' }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const optOut = Boolean(body.optOut ?? true);
    const reason = body.reason ? String(body.reason) : 'User requested opt-out';

    const rows = await query<any>(
      admin
        ? `UPDATE contacts SET do_not_contact = $1, opt_out_reason = CASE WHEN $1 THEN $2 ELSE NULL END, updated_at = NOW()
           WHERE id = $3 RETURNING id, do_not_contact, opt_out_reason`
        : `UPDATE contacts SET do_not_contact = $1, opt_out_reason = CASE WHEN $1 THEN $2 ELSE NULL END, updated_at = NOW()
           WHERE id = $3
             AND company_id IN (SELECT company_id FROM jobs WHERE user_id = $4 AND company_id IS NOT NULL)
           RETURNING id, do_not_contact, opt_out_reason`,
      admin ? [optOut, reason, contactId] : [optOut, reason, contactId, session.userId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Contact not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      contactId,
      doNotContact: Boolean(rows[0].do_not_contact),
      optOutReason: rows[0].opt_out_reason || null,
    });
  } catch (error: unknown) {
    console.error('Error toggling contact opt-out status:', error);
    return NextResponse.json({ error: 'Failed to update Do Not Contact status' }, { status: 500 });
  }
}
