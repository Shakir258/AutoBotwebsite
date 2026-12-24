import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { mapTemplateRow } from '@/lib/mappers';
import { requireAuth, getOwnerScope } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;

  try {
    const { searchParams } = new URL(request.url);
    const channel = searchParams.get('channel') || '';

    const conditions: string[] = [];
    const params: any[] = [];
    let idx = 1;

    const owner = getOwnerScope(session, 'user_id', idx);
    if (owner.clause) {
      conditions.push(owner.clause);
      params.push(...owner.params);
      idx = owner.nextIndex;
    }

    if (channel && channel !== 'ALL') {
      conditions.push(`channel = $${idx}`);
      params.push(channel.toUpperCase());
      idx++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await query<any>(
      `SELECT id, name, channel, subject, body, is_default, created_at, updated_at
       FROM message_templates
       ${whereClause}
       ORDER BY is_default DESC, id ASC`,
      params
    );

    return NextResponse.json(rows.map(mapTemplateRow));
  } catch (error: unknown) {
    console.error('Error fetching message templates:', error);
    return NextResponse.json({ error: 'Failed to fetch message templates from PostgreSQL' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;

  try {
    const body = await request.json();
    const { name, channel, subject, body: templateBody, isDefault = false } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Template name is required' }, { status: 400 });
    }
    const cleanChannel = (channel || 'EMAIL').toUpperCase();
    if (cleanChannel !== 'EMAIL' && cleanChannel !== 'WHATSAPP') {
      return NextResponse.json({ error: 'Channel must be either EMAIL or WHATSAPP' }, { status: 400 });
    }
    if (!templateBody || !templateBody.trim()) {
      return NextResponse.json({ error: 'Message body is required' }, { status: 400 });
    }

    if (isDefault) {
      await query(
        'UPDATE message_templates SET is_default = false WHERE channel = $1 AND user_id = $2',
        [cleanChannel, session.userId]
      );
    }

    const rows = await query<any>(
      `INSERT INTO message_templates (user_id, name, channel, subject, body, is_default, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
       RETURNING id, name, channel, subject, body, is_default, created_at, updated_at`,
      [
        session.userId,
        name.trim(),
        cleanChannel,
        subject ? subject.trim() : null,
        templateBody.trim(),
        Boolean(isDefault),
      ]
    );

    return NextResponse.json(mapTemplateRow(rows[0]), { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating message template:', error);
    return NextResponse.json({ error: 'Failed to create message template in PostgreSQL' }, { status: 500 });
  }
}
