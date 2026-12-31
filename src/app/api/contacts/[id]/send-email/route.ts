import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireAuth, isAdmin } from '@/lib/auth';
import { formatSmtpError, getPublicUserSmtpConfig, sendUserEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  let contactId = 0;
  let subject = '';
  let bodyText = '';
  let jobId: number | null = null;
  let templateId: number | null = null;

  try {
    const { id } = await params;
    contactId = parseInt(id, 10);
    if (isNaN(contactId)) {
      return NextResponse.json({ error: 'Invalid contact ID' }, { status: 400 });
    }

    const body = await request.json();
    const to = String(body.to || '').trim();
    subject = String(body.subject || '').trim();
    bodyText = String(body.body || '').trim();
    jobId = body.jobId != null ? Number(body.jobId) : null;
    templateId = body.templateId != null ? Number(body.templateId) : null;

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return NextResponse.json({ error: 'Valid recipient email address is required.' }, { status: 400 });
    }
    if (!subject) {
      return NextResponse.json({ error: 'Email subject is required.' }, { status: 400 });
    }
    if (!bodyText) {
      return NextResponse.json({ error: 'Email body is required.' }, { status: 400 });
    }

    // Ownership verification
    const contactRows = await query<{ id: string; do_not_contact: boolean }>(
      admin
        ? `SELECT id, coalesce(do_not_contact, false) as do_not_contact FROM contacts WHERE id = $1 LIMIT 1`
        : `SELECT id, coalesce(do_not_contact, false) as do_not_contact
           FROM contacts
           WHERE id = $1
             AND company_id IN (SELECT company_id FROM jobs WHERE user_id = $2 AND company_id IS NOT NULL)
           LIMIT 1`,
      admin ? [contactId] : [contactId, session.userId]
    );

    if (contactRows.length === 0) {
      return NextResponse.json({ error: 'Contact not found' }, { status: 404 });
    }
    if (contactRows[0].do_not_contact) {
      return NextResponse.json({ error: 'This contact is marked Do Not Contact.' }, { status: 400 });
    }

    // Ensure user SMTP is configured
    const publicConfig = await getPublicUserSmtpConfig(session.userId);
    if (!publicConfig.configured) {
      return NextResponse.json(
        {
          error: 'Email SMTP settings are not configured yet. Please add your Gmail App Password in Settings.',
          code: 'SMTP_NOT_CONFIGURED',
        },
        { status: 400 }
      );
    }

    const shouldAttach =
      typeof body.attachResume === 'boolean' ? body.attachResume : publicConfig.attachResume;

    let attachmentPath: string | null = null;
    let attachmentName: string | null = null;

    if (shouldAttach) {
      const resumeRows = await query<{ title: string; file_path: string; file_type: string }>(
        `SELECT r.title, r.file_path, r.file_type
         FROM resumes r
         JOIN candidate_profiles cp ON r.candidate_profile_id = cp.id
         WHERE cp.user_id = $1 AND r.file_path IS NOT NULL
         ORDER BY r.is_default DESC, r.id ASC
         LIMIT 1`,
        [session.userId]
      );
      if (resumeRows.length > 0 && resumeRows[0].file_path) {
        attachmentPath = resumeRows[0].file_path;
        const baseTitle = (resumeRows[0].title || 'Resume').replace(/[^a-zA-Z0-9._ -]/g, '').trim() || 'Resume';
        attachmentName = baseTitle.toLowerCase().endsWith('.pdf') ? baseTitle : `${baseTitle}.pdf`;
      }
    }

    const result = await sendUserEmail({
      userId: session.userId,
      to,
      subject,
      body: bodyText,
      attachmentPath,
      attachmentName,
    });

    await query(
      `UPDATE contacts
       SET email_sent = true,
           last_contacted_at = NOW(),
           updated_at = NOW()
       WHERE id = $1`,
      [contactId]
    );

    await query(
      `INSERT INTO messages (
         channel, status, subject, message_body, provider_message_id,
         sent_at, contact_id, job_id, template_id, created_at, updated_at
       ) VALUES (
         'EMAIL', 'SENT', $1, $2, $3,
         NOW(), $4, $5, $6, NOW(), NOW()
       )`,
      [
        subject,
        bodyText,
        result.messageId || null,
        contactId,
        jobId && Number.isFinite(jobId) ? jobId : null,
        templateId && Number.isFinite(templateId) ? templateId : null,
      ]
    );

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
      from: result.from,
      to,
      attachedResume: result.usedAttachment,
    });
  } catch (error: unknown) {
    const errorMsg = formatSmtpError(error);
    console.error('Error sending direct email:', error);

    if (contactId > 0) {
      await query(
        `INSERT INTO messages (
           channel, status, subject, message_body, error_message,
           contact_id, job_id, template_id, created_at, updated_at
         ) VALUES (
           'EMAIL', 'FAILED', $1, $2, $3,
           $4, $5, $6, NOW(), NOW()
         )`,
        [
          subject || '(No Subject)',
          bodyText || '',
          errorMsg,
          contactId,
          jobId && Number.isFinite(jobId) ? jobId : null,
          templateId && Number.isFinite(templateId) ? templateId : null,
        ]
      ).catch(() => {});
    }

    return NextResponse.json({ success: false, error: errorMsg }, { status: 400 });
  }
}
