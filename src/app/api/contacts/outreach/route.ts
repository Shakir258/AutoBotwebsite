import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { CONTACT_SELECT_FIELDS, mapContactRow, mapTemplateRow } from '@/lib/mappers';
import { requireAuth, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);
  const uid = session.userId;

  try {
    const { searchParams } = new URL(request.url);
    const filter = (searchParams.get('filter') || 'all').toLowerCase();
    const search = (searchParams.get('search') || '').trim();
    const page = Math.max(0, parseInt(searchParams.get('page') || '0', 10) || 0);
    const size = Math.min(100, Math.max(1, parseInt(searchParams.get('size') || '20', 10) || 20));
    const offset = page * size;

    const hasEmail = `(contacts.email IS NOT NULL AND trim(contacts.email) <> '' AND trim(contacts.email) <> '-')`;
    const hasPhone = `(contacts.phone IS NOT NULL AND trim(contacts.phone) <> '' AND trim(contacts.phone) <> '-')`;
    const hasContact = `(${hasEmail} OR ${hasPhone})`;
    const isPending = `((${hasEmail} AND coalesce(contacts.email_sent, false) = false) OR (${hasPhone} AND coalesce(contacts.whatsapp_sent, false) = false))`;

    const conditions: string[] = [hasContact];
    const params: any[] = [];
    let idx = 1;

    if (!admin) {
      conditions.push(`contacts.company_id IN (SELECT company_id FROM jobs WHERE user_id = $${idx} AND company_id IS NOT NULL)`);
      params.push(uid);
      idx++;
    }

    if (filter === 'ignored') {
      conditions.push(`coalesce(contacts.ignored, false) = true`);
    } else {
      conditions.push(`coalesce(contacts.ignored, false) = false`);
      if (filter === 'pending') {
        conditions.push(isPending);
      } else if (filter === 'email_sent') {
        conditions.push(`coalesce(contacts.email_sent, false) = true`);
      } else if (filter === 'whatsapp_sent') {
        conditions.push(`coalesce(contacts.whatsapp_sent, false) = true`);
      }
    }

    if (search) {
      const q = `%${search.toLowerCase()}%`;
      conditions.push(`(
        lower(coalesce(contacts.name, '')) LIKE $${idx} OR
        lower(coalesce(companies.name, '')) LIKE $${idx} OR
        lower(coalesce(contacts.email, '')) LIKE $${idx} OR
        lower(coalesce(contacts.phone, '')) LIKE $${idx}
      )`);
      params.push(q);
      idx++;
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;
    const scopeJoin = admin ? '' : `WHERE jobs.company_id = contacts.company_id AND jobs.user_id = $${1}`;
    const countsWhere = admin
      ? ''
      : `WHERE contacts.company_id IN (SELECT company_id FROM jobs WHERE user_id = $1 AND company_id IS NOT NULL)`;

    const [
      rows,
      totalFilteredRows,
      countsRows,
      emailTplRows,
      waTplRows,
      resumeRows,
      candidateRows,
    ] = await Promise.all([
      query<any>(
        `SELECT ${CONTACT_SELECT_FIELDS},
                coalesce(contacts.ignored, false) as ignored,
                contacts.ignored_at as ignored_at,
                lj.id as job_id,
                lj.title as post_title,
                lj.description as post_content,
                lj.job_url as post_url,
                lj.posted_at as post_date
         FROM contacts
         LEFT JOIN companies ON contacts.company_id = companies.id
         LEFT JOIN LATERAL (
           SELECT id, title, description, job_url, posted_at
           FROM jobs
           ${admin ? 'WHERE jobs.company_id = contacts.company_id' : scopeJoin}
           ORDER BY discovered_at DESC NULLS LAST, id DESC
           LIMIT 1
         ) lj ON contacts.company_id IS NOT NULL
         ${whereClause}
         ORDER BY contacts.created_at DESC NULLS LAST, contacts.id DESC
         LIMIT $${idx} OFFSET $${idx + 1}`,
        [...params, size, offset]
      ),
      query<any>(
        `SELECT count(*) as cnt
         FROM contacts
         LEFT JOIN companies ON contacts.company_id = companies.id
         ${whereClause}`,
        params
      ),
      query<any>(
        `SELECT
           count(*) FILTER (WHERE coalesce(contacts.ignored, false) = false AND ${hasContact}) as total_count,
           count(*) FILTER (WHERE coalesce(contacts.ignored, false) = false AND ${hasContact} AND ${isPending}) as pending_count,
           count(*) FILTER (WHERE coalesce(contacts.ignored, false) = false AND ${hasContact} AND coalesce(contacts.email_sent, false) = true) as email_sent_count,
           count(*) FILTER (WHERE coalesce(contacts.ignored, false) = false AND ${hasContact} AND coalesce(contacts.whatsapp_sent, false) = true) as whatsapp_sent_count,
           count(*) FILTER (WHERE coalesce(contacts.ignored, false) = true AND ${hasContact}) as ignored_count
         FROM contacts
         ${countsWhere}`,
        admin ? [] : [uid]
      ),
      query<any>(
        admin
          ? `SELECT * FROM message_templates WHERE channel = 'EMAIL' ORDER BY is_default DESC, id ASC LIMIT 1`
          : `SELECT * FROM message_templates WHERE channel = 'EMAIL' AND user_id = $1 ORDER BY is_default DESC, id ASC LIMIT 1`,
        admin ? [] : [uid]
      ),
      query<any>(
        admin
          ? `SELECT * FROM message_templates WHERE channel = 'WHATSAPP' ORDER BY is_default DESC, id ASC LIMIT 1`
          : `SELECT * FROM message_templates WHERE channel = 'WHATSAPP' AND user_id = $1 ORDER BY is_default DESC, id ASC LIMIT 1`,
        admin ? [] : [uid]
      ),
      query<any>(
        admin
          ? `SELECT id, title, file_type, is_default FROM resumes ORDER BY is_default DESC, id ASC LIMIT 1`
          : `SELECT r.id, r.title, r.file_type, r.is_default
             FROM resumes r
             JOIN candidate_profiles cp ON r.candidate_profile_id = cp.id
             WHERE cp.user_id = $1
             ORDER BY r.is_default DESC, r.id ASC LIMIT 1`,
        admin ? [] : [uid]
      ),
      query<any>(
        admin
          ? `SELECT full_name, email, phone, total_experience_years, skills, linkedin_profile, github_url, portfolio_url, current_job_role, location
             FROM candidate_profiles ORDER BY id ASC LIMIT 1`
          : `SELECT full_name, email, phone, total_experience_years, skills, linkedin_profile, github_url, portfolio_url, current_job_role, location
             FROM candidate_profiles WHERE user_id = $1 ORDER BY id ASC LIMIT 1`,
        admin ? [] : [uid]
      ),
    ]);

    const totalElements = Number(totalFilteredRows[0]?.cnt || 0);
    const totalPages = Math.max(1, Math.ceil(totalElements / size));
    const c = countsRows[0] || {};

    return NextResponse.json({
      items: rows.map((r) => ({
        contact: mapContactRow(r),
        ignored: Boolean(r.ignored),
        ignoredAt: r.ignored_at ? new Date(r.ignored_at).toISOString() : null,
        jobId: r.job_id != null ? Number(r.job_id) : null,
        postTitle: r.post_title || null,
        postContent: r.post_content || null,
        postUrl: r.post_url || null,
        postDate: r.post_date ? new Date(r.post_date).toISOString() : null,
      })),
      pagination: { page, size, totalElements, totalPages, numberOfElements: rows.length },
      counts: {
        total: Number(c.total_count || 0),
        pending: Number(c.pending_count || 0),
        emailSent: Number(c.email_sent_count || 0),
        whatsappSent: Number(c.whatsapp_sent_count || 0),
        ignored: Number(c.ignored_count || 0),
      },
      activeEmailTemplate: emailTplRows[0] ? mapTemplateRow(emailTplRows[0]) : null,
      activeWhatsappTemplate: waTplRows[0] ? mapTemplateRow(waTplRows[0]) : null,
      activeResume: resumeRows[0]
        ? {
            id: Number(resumeRows[0].id),
            title: resumeRows[0].title || 'Default Resume',
            fileType: resumeRows[0].file_type || 'PDF',
            isDefault: Boolean(resumeRows[0].is_default),
          }
        : null,
      candidateProfile: candidateRows[0]
        ? {
            fullName: candidateRows[0].full_name || '',
            email: candidateRows[0].email || '',
            phone: candidateRows[0].phone || '',
            totalExperienceYears: candidateRows[0].total_experience_years ?? '',
            skills: candidateRows[0].skills || '',
            linkedinProfile: candidateRows[0].linkedin_profile || '',
            githubUrl: candidateRows[0].github_url || '',
            portfolioUrl: candidateRows[0].portfolio_url || '',
            currentRole: candidateRows[0].current_job_role || '',
            location: candidateRows[0].location || '',
          }
        : null,
    });
  } catch (error: unknown) {
    console.error('Error fetching contacts outreach list:', error);
    return NextResponse.json({ error: 'Failed to load recruiter outreach directory' }, { status: 500 });
  }
}
