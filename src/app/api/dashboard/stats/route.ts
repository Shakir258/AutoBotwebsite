import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const statsSql = `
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
    `;

    const rows = await query<any>(statsSql);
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
      // Aggregated dashboard format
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

      // Also provide camelCase direct names for convenience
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
      { error: 'Failed to retrieve dashboard stats from PostgreSQL', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
