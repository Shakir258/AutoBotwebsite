import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { mapTemplateRow } from '@/lib/mappers';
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
    const templateId = parseInt(id, 10);
    if (isNaN(templateId)) {
      return NextResponse.json({ error: 'Invalid template ID' }, { status: 400 });
    }

    const rows = await query<any>(
      `SELECT id, name, channel, subject, body, is_default, created_at, updated_at
       FROM message_templates
       WHERE id = $1 ${admin ? '' : 'AND user_id = $2'}`,
      admin ? [templateId] : [templateId, session.userId]
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Message template not found' }, { status: 404 });
    }

    return NextResponse.json(mapTemplateRow(rows[0]));
  } catch (error: unknown) {
    console.error('Error fetching template by ID:', error);
    return NextResponse.json({ error: 'Failed to retrieve message template' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  try {
    const { id } = await params;
    const templateId = parseInt(id, 10);
    if (isNaN(templateId)) {
      return NextResponse.json({ error: 'Invalid template ID' }, { status: 400 });
    }

    const body = await request.json();
    const { name, channel, subject, body: templateBody, isDefault } = body;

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

    const existing = await query<{ user_id: string | null }>(
      `SELECT user_id FROM message_templates WHERE id = $1 ${admin ? '' : 'AND user_id = $2'} LIMIT 1`,
      admin ? [templateId] : [templateId, session.userId]
    );
    if (existing.length === 0) {
      return NextResponse.json({ error: 'Message template not found' }, { status: 404 });
    }

    if (isDefault) {
      const targetUserId = existing[0].user_id ?? session.userId;
      await query(
        'UPDATE message_templates SET is_default = false WHERE channel = $1 AND id != $2 AND user_id = $3',
        [cleanChannel, templateId, targetUserId]
      );
    }

    const rows = await query<any>(
      `UPDATE message_templates
       SET name = $1, channel = $2, subject = $3, body = $4, is_default = $5, updated_at = NOW()
       WHERE id = $6 ${admin ? '' : 'AND user_id = $7'}
       RETURNING id, name, channel, subject, body, is_default, created_at, updated_at`,
      admin
        ? [name.trim(), cleanChannel, subject ? subject.trim() : null, templateBody.trim(), Boolean(isDefault), templateId]
        : [name.trim(), cleanChannel, subject ? subject.trim() : null, templateBody.trim(), Boolean(isDefault), templateId, session.userId]
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Message template not found' }, { status: 404 });
    }

    return NextResponse.json(mapTemplateRow(rows[0]));
  } catch (error: unknown) {
    console.error('Error updating template:', error);
    return NextResponse.json({ error: 'Failed to update message template' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  try {
    const { id } = await params;
    const templateId = parseInt(id, 10);
    if (isNaN(templateId)) {
      return NextResponse.json({ error: 'Invalid template ID' }, { status: 400 });
    }

    const rows = await query<any>(
      `DELETE FROM message_templates WHERE id = $1 ${admin ? '' : 'AND user_id = $2'} RETURNING id`,
      admin ? [templateId] : [templateId, session.userId]
    );
    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Message template not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: `Template ${templateId} deleted successfully` });
  } catch (error: unknown) {
    console.error('Error deleting template:', error);
    return NextResponse.json({ error: 'Failed to delete message template' }, { status: 500 });
  }
}
