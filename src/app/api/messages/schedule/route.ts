import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { CONTACT_SELECT_FIELDS, JOB_SELECT_FIELDS, mapMessageRow } from '@/lib/mappers';
import { requireAuth, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  try {
    const body = await request.json();
    const contactId = Number(body.contactId);
    const jobId = body.jobId ? Number(body.jobId) : null;
    const channel = (body.channel || 'EMAIL').toUpperCase();
    const subject = body.subject || `${channel} Outreach to Recruiter`;
    const messageBody =
      body.messageBody ||
      body.message ||
      `Hello! I noticed your open role and would love to connect regarding my application.`;
    const scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : new Date(Date.now() + 15 * 60 * 1000);

    if (!contactId || isNaN(contactId)) {
      return NextResponse.json({ error: 'Valid contact ID is required' }, { status: 400 });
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
      if (jobId) {
        const ownedJob = await query<{ id: string }>(
          `SELECT id FROM jobs WHERE id = $1 AND user_id = $2 LIMIT 1`,
          [jobId, session.userId]
        );
        if (ownedJob.length === 0) {
          return NextResponse.json({ error: 'Job not found' }, { status: 404 });
        }
      }
    }

    const inserted = await query<{ id: string }>(
      `INSERT INTO messages (
        contact_id, job_id, channel, subject, message_body, status, scheduled_at, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, 'SCHEDULED', $6, NOW(), NOW()
      ) RETURNING id`,
      [contactId, jobId, channel, subject, messageBody, scheduledAt]
    );

    const messageId = Number(inserted[0].id);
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

    return NextResponse.json(mapMessageRow(rows[0]), { status: 201 });
  } catch (error: unknown) {
    console.error('Error scheduling message:', error);
    return NextResponse.json({ error: 'Failed to schedule message' }, { status: 500 });
  }
}
