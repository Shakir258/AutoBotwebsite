import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { CONTACT_SELECT_FIELDS, JOB_SELECT_FIELDS, mapMessageRow } from '@/lib/mappers';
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
    const messageId = parseInt(id, 10);
    if (isNaN(messageId)) {
      return NextResponse.json({ error: 'Invalid message ID' }, { status: 400 });
    }

    if (!admin) {
      const owned = await query<{ id: string }>(
        `SELECT m.id FROM messages m
         LEFT JOIN jobs j ON m.job_id = j.id
         LEFT JOIN contacts c ON m.contact_id = c.id
         WHERE m.id = $1
           AND (j.user_id = $2 OR c.company_id IN (SELECT company_id FROM jobs WHERE user_id = $2 AND company_id IS NOT NULL))
         LIMIT 1`,
        [messageId, session.userId]
      );
      if (owned.length === 0) {
        return NextResponse.json({ error: 'Message not found' }, { status: 404 });
      }
    }

    await query(
      `UPDATE messages SET status = 'SCHEDULED', scheduled_at = NOW(), error_message = null, updated_at = NOW() WHERE id = $1`,
      [messageId]
    );

    const rows = await query<any>(
      `SELECT
        messages.id as message_id,
        messages.channel,
        messages.subject,
        messages.message_body,
        messages.status,
        messages.scheduled_at,
        messages.sent_at,
        messages.provider_message_id,
        messages.error_message,
        messages.created_at,
        messages.updated_at,
        messages.contact_id,
        messages.job_id,
        ${CONTACT_SELECT_FIELDS},
        ${JOB_SELECT_FIELDS}
      FROM messages
      LEFT JOIN contacts ON messages.contact_id = contacts.id
      LEFT JOIN companies ON contacts.company_id = companies.id
      LEFT JOIN jobs ON messages.job_id = jobs.id
      WHERE messages.id = $1 LIMIT 1`,
      [messageId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 });
    }

    return NextResponse.json(mapMessageRow(rows[0]));
  } catch (error: unknown) {
    console.error('Error retrying message:', error);
    return NextResponse.json({ error: 'Failed to retry message' }, { status: 500 });
  }
}
