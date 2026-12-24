import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { CONTACT_SELECT_FIELDS, mapContactRow } from '@/lib/mappers';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const contactId = parseInt(id, 10);
    if (isNaN(contactId)) {
      return NextResponse.json({ error: 'Invalid contact ID' }, { status: 400 });
    }

    const [contactRows, msgRows] = await Promise.all([
      query<any>(
        `SELECT ${CONTACT_SELECT_FIELDS}, coalesce(contacts.ignored, false) as ignored
         FROM contacts
         LEFT JOIN companies ON contacts.company_id = companies.id
         WHERE contacts.id = $1 LIMIT 1`,
        [contactId]
      ),
      query<any>(
        `SELECT id, channel, status, subject, error_message, message_body, sent_at, created_at
         FROM messages
         WHERE contact_id = $1
         ORDER BY created_at DESC NULLS LAST, id DESC`,
        [contactId]
      ),
    ]);

    if (contactRows.length === 0) {
      return NextResponse.json({ error: 'Contact not found' }, { status: 404 });
    }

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
