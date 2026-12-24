import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { CONTACT_SELECT_FIELDS, mapContactRow } from '@/lib/mappers';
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
    const contactId = parseInt(id, 10);
    if (isNaN(contactId)) {
      return NextResponse.json({ error: 'Invalid contact ID' }, { status: 400 });
    }

    const contactRows = await query<any>(
      admin
        ? `SELECT ${CONTACT_SELECT_FIELDS}, coalesce(contacts.ignored, false) as ignored
           FROM contacts LEFT JOIN companies ON contacts.company_id = companies.id
           WHERE contacts.id = $1 LIMIT 1`
        : `SELECT ${CONTACT_SELECT_FIELDS}, coalesce(contacts.ignored, false) as ignored
           FROM contacts LEFT JOIN companies ON contacts.company_id = companies.id
           WHERE contacts.id = $1
             AND contacts.company_id IN (SELECT company_id FROM jobs WHERE user_id = $2 AND company_id IS NOT NULL)
           LIMIT 1`,
      admin ? [contactId] : [contactId, session.userId]
    );

    if (contactRows.length === 0) {
      return NextResponse.json({ error: 'Contact not found' }, { status: 404 });
    }

    const msgRows = await query<any>(
      `SELECT id, channel, status, subject, error_message, message_body, sent_at, created_at
       FROM messages
       WHERE contact_id = $1
       ORDER BY created_at DESC NULLS LAST, id DESC`,
      [contactId]
    );

    return NextResponse.json({
      contact: mapContactRow(contactRows[0]),
      history: msgRows.map((m) => ({
        id: Number(m.id),
        channel: m.channel || 'EMAIL',
        status: m.status || 'DRAFT',
        subject: m.subject || null,
        errorMessage: m.error_message || null,
        messageBody: m.message_body || null,
        sentAt: m.sent_at ? new Date(m.sent_at).toISOString() : null,
        createdAt: m.created_at ? new Date(m.created_at).toISOString() : null,
      })),
    });
  } catch (error: unknown) {
    console.error('Error fetching contact history:', error);
    return NextResponse.json({ error: 'Failed to load contact timeline' }, { status: 500 });
  }
}
