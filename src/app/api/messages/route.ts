import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { CONTACT_SELECT_FIELDS, JOB_SELECT_FIELDS, mapMessageRow } from '@/lib/mappers';
import { requireAuth, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  try {
    const { searchParams } = new URL(request.url);
    const channel = searchParams.get('channel') || '';
    const status = searchParams.get('status') || '';
    const page = Math.max(0, parseInt(searchParams.get('page') || '0', 10) || 0);
    const pageSize = Math.min(200, Math.max(1, parseInt(searchParams.get('pageSize') || searchParams.get('size') || '50', 10) || 50));
    const offset = page * pageSize;

    const conditions: string[] = [];
    const params: any[] = [];
    let idx = 1;

    if (!admin) {
      conditions.push(`(jobs.user_id = $${idx} OR contacts.company_id IN (SELECT company_id FROM jobs WHERE user_id = $${idx} AND company_id IS NOT NULL))`);
      params.push(session.userId);
      idx++;
    }

    if (channel && channel !== 'ALL') {
      conditions.push(`messages.channel = $${idx}`);
      params.push(channel.toUpperCase());
      idx++;
    }

    if (status && status !== 'ALL') {
      conditions.push(`messages.status = $${idx}`);
      params.push(status.toUpperCase());
      idx++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT
        messages.id as message_id,
        messages.channel,
        messages.subject,
        messages.message_body,
        messages.status as message_status,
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
      ${whereClause}
      ORDER BY COALESCE(messages.sent_at, messages.scheduled_at, messages.created_at) DESC NULLS LAST, messages.id DESC
      LIMIT $${idx} OFFSET $${idx + 1}
    `;
    params.push(pageSize, offset);

    const rows = await query<any>(sql, params);
    return NextResponse.json(rows.map(mapMessageRow));
  } catch (error: unknown) {
    console.error('Error fetching messages:', error);
    return NextResponse.json({ error: 'Failed to fetch messages from PostgreSQL' }, { status: 500 });
  }
}
