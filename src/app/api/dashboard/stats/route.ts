import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireAuth, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  try {
    const uid = session.userId;
    const statsSql = admin
      ? `
        SELECT
          (SELECT count(*) FROM jobs) as total_jobs,
          (SELECT count(*) FROM jobs WHERE is_relevant = true OR (match_score IS NOT NULL AND match_score >= 50)) as relevant_jobs,
          (SELECT count(*) FROM jobs WHERE status = 'READY_TO_APPLY') as ready_to_apply,
          (SELECT count(*) FROM jobs WHERE status = 'APPLIED') as applied_jobs,
          (SELECT count(*) FROM jobs WHERE status = 'REVIEW_REQUIRED') as review_required,
          (SELECT count(*) FROM jobs WHERE status IN ('APPLICATION_FAILED', 'APPLICATION_BLOCKED')) as failed_jobs,
          (SELECT count(*) FROM contacts) as total_contacts,
          (SELECT count(*) FROM contacts WHERE email_sent = true) as emails_sent,
          (SELECT count(*) FROM contacts WHERE whatsapp_sent = true) as whatsapp_sent,
          (SELECT count(*) FROM messages WHERE channel = 'EMAIL' AND status = 'SCHEDULED') as emails_scheduled,
          (SELECT count(*) FROM messages WHERE channel = 'WHATSAPP' AND status = 'SCHEDULED') as whatsapp_scheduled,
          (SELECT count(*) FROM companies) as total_companies
      `
      : `
        SELECT
          (SELECT count(*) FROM jobs WHERE user_id = $1) as total_jobs,
          (SELECT count(*) FROM jobs WHERE user_id = $1 AND (is_relevant = true OR (match_score IS NOT NULL AND match_score >= 50))) as relevant_jobs,
          (SELECT count(*) FROM jobs WHERE user_id = $1 AND status = 'READY_TO_APPLY') as ready_to_apply,
          (SELECT count(*) FROM jobs WHERE user_id = $1 AND status = 'APPLIED') as applied_jobs,
          (SELECT count(*) FROM jobs WHERE user_id = $1 AND status = 'REVIEW_REQUIRED') as review_required,
          (SELECT count(*) FROM jobs WHERE user_id = $1 AND status IN ('APPLICATION_FAILED', 'APPLICATION_BLOCKED')) as failed_jobs,
          (SELECT count(*) FROM contacts WHERE company_id IN (SELECT company_id FROM jobs WHERE user_id = $1 AND company_id IS NOT NULL)) as total_contacts,
          (SELECT count(*) FROM contacts WHERE email_sent = true AND company_id IN (SELECT company_id FROM jobs WHERE user_id = $1 AND company_id IS NOT NULL)) as emails_sent,
          (SELECT count(*) FROM contacts WHERE whatsapp_sent = true AND company_id IN (SELECT company_id FROM jobs WHERE user_id = $1 AND company_id IS NOT NULL)) as whatsapp_sent,
          (SELECT count(*) FROM messages m LEFT JOIN jobs j ON m.job_id = j.id WHERE m.channel = 'EMAIL' AND m.status = 'SCHEDULED' AND j.user_id = $1) as emails_scheduled,
          (SELECT count(*) FROM messages m LEFT JOIN jobs j ON m.job_id = j.id WHERE m.channel = 'WHATSAPP' AND m.status = 'SCHEDULED' AND j.user_id = $1) as whatsapp_scheduled,
          (SELECT count(*) FROM companies c WHERE EXISTS (SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.user_id = $1)) as total_companies
      `;

    const rows = await query<any>(statsSql, admin ? [] : [uid]);
    const r = rows[0] || {};

    const totalJobs = Number(r.total_jobs || 0);
    const relevantJobs = Number(r.relevant_jobs || 0);
    const readyToApply = Number(r.ready_to_apply || 0);
    const appliedJobs = Number(r.applied_jobs || 0);
    const reviewRequired = Number(r.review_required || 0);
    const failedJobs = Number(r.failed_jobs || 0);
    const totalContacts = Number(r.total_contacts || 0);
    const emailsSent = Number(r.emails_sent || 0);
    const whatsappSent = Number(r.whatsapp_sent || 0);
    const emailsScheduled = Number(r.emails_scheduled || 0);
    const whatsAppScheduled = Number(r.whatsapp_scheduled || 0);
    const totalCompanies = Number(r.total_companies || 0);

    return NextResponse.json({
      totalJobsDiscovered: totalJobs,
      totalRelevantJobs: relevantJobs,
      totalApplicationsSubmitted: appliedJobs,
      totalApplicationsPending: readyToApply,
      totalApplicationsFailed: failedJobs,
      totalCompanies,
      totalContacts,
      emailsScheduled,
      emailsSent,
      whatsAppScheduled,
      whatsAppSent: whatsappSent,
      duplicatesPrevented: 0,
      failedMessages: 0,
      totalJobs,
      relevant: relevantJobs,
      readyToApply,
      applied: appliedJobs,
      reviewRequired,
      failed: failedJobs,
      contactsCount: totalContacts,
    });
  } catch (error: unknown) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve dashboard stats from PostgreSQL' },
      { status: 500 }
    );
  }
}
