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

    if (!admin) {
      const owned = await query<{ id: string }>(
        `SELECT id FROM contacts
         WHERE id = $1
           AND company_id IN (SELECT company_id FROM jobs WHERE user_id = $2 AND company_id IS NOT NULL)
         LIMIT 1`,
        [contactId, session.userId]
      );
      if (owned.length === 0) {
        return NextResponse.json({ error: 'Contact not found' }, { status: 404 });
      }
    }

    const { searchParams } = new URL(request.url);
    let channel: string | null = searchParams.get('channel');
    let sent: boolean = searchParams.get('sent') === 'true' || searchParams.get('sent') === '1';

    // Also check JSON body if provided
    try {
      const body = await request.json();
      if (body.channel) channel = body.channel;
      if (body.sent !== undefined) sent = Boolean(body.sent);
    } catch {
      // Body empty, fallback to searchParams
    }

    if (!channel || !['EMAIL', 'WHATSAPP'].includes(channel.toUpperCase())) {
      channel = 'EMAIL';
    }
    const cleanChannel = channel.toUpperCase();

    // 1. Update contact outreach status
    if (cleanChannel === 'EMAIL') {
      await query(
        `UPDATE contacts SET
          email_sent = $1,
          email_sent_at = CASE WHEN $1 = true THEN NOW() ELSE email_sent_at END,
          last_contacted_at = CASE WHEN $1 = true THEN NOW() ELSE last_contacted_at END,
          contact_count = CASE WHEN $1 = true THEN COALESCE(contact_count, 0) + 1 ELSE contact_count END,
          updated_at = NOW()
         WHERE id = $2`,
        [sent, contactId]
      );
    } else {
      await query(
        `UPDATE contacts SET
          whatsapp_sent = $1,
          whatsapp_sent_at = CASE WHEN $1 = true THEN NOW() ELSE whatsapp_sent_at END,
          last_contacted_at = CASE WHEN $1 = true THEN NOW() ELSE last_contacted_at END,
          contact_count = CASE WHEN $1 = true THEN COALESCE(contact_count, 0) + 1 ELSE contact_count END,
          updated_at = NOW()
         WHERE id = $2`,
        [sent, contactId]
      );
    }

    // 2. Audit log entry into messages table
    if (sent) {
      await query(
        `INSERT INTO messages (
          contact_id, channel, subject, message_body, status, sent_at, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, 'SENT', NOW(), NOW(), NOW()
        )`,
        [
          contactId,
          cleanChannel,
          `${cleanChannel} outreach to recruiter`,
          `Outreach dispatched via official ${cleanChannel} click-to-chat/mailto flow.`,
        ]
      );
    }

    // 3. Retrieve updated contact status
    const rows = await query<{ email_sent: boolean; whatsapp_sent: boolean }>(
      'SELECT email_sent, whatsapp_sent FROM contacts WHERE id = $1 LIMIT 1',
      [contactId]
    );

    const emailSent = Boolean(rows[0]?.email_sent);
    const whatsappSent = Boolean(rows[0]?.whatsapp_sent);

    return NextResponse.json({
      success: true,
      contactId,
      channel: cleanChannel,
      sent,
      emailSent,
      whatsappSent,
    });
  } catch (error: unknown) {
    console.error('Error updating contact status:', error);
    return NextResponse.json(
      { error: 'Failed to update contact status', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
