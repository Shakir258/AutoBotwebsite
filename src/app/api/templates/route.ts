import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { mapTemplateRow } from '@/lib/mappers';
import { MessageTemplate } from '@/types/message';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const channel = searchParams.get('channel') || '';

    const conditions: string[] = [];
    const params: any[] = [];
    let idx = 1;

    if (channel && channel !== 'ALL') {
      conditions.push(`channel = $${idx}`);
      params.push(channel.toUpperCase());
      idx++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT id, name, channel, subject, body, is_default, created_at, updated_at
      FROM message_templates
      ${whereClause}
      ORDER BY is_default DESC, id ASC
    `;

    const rows = await query<any>(sql, params);
    const templates = rows.map(mapTemplateRow);

    return NextResponse.json(templates);
  } catch (error: unknown) {
    console.error('Error fetching message templates:', error);
    return NextResponse.json(
      { error: 'Failed to fetch message templates from PostgreSQL', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

    // If marked as default, unset other defaults for this channel
    if (isDefault) {
      await query('UPDATE message_templates SET is_default = false WHERE channel = $1', [cleanChannel]);
    }

    const insertSql = `
      INSERT INTO message_templates (name, channel, subject, body, is_default, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
      RETURNING id, name, channel, subject, body, is_default, created_at, updated_at
    `;

    const rows = await query<any>(insertSql, [
      name.trim(),
      cleanChannel,
      subject ? subject.trim() : null,
      templateBody.trim(),
      Boolean(isDefault),
    ]);

    const created = mapTemplateRow(rows[0]);
    return NextResponse.json(created, { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating message template:', error);
    return NextResponse.json(
      { error: 'Failed to create message template in PostgreSQL', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
