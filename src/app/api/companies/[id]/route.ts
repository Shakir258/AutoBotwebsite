import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { JOB_SELECT_FIELDS, CONTACT_SELECT_FIELDS, mapJobRow, mapContactRow } from '@/lib/mappers';
import { requireAuth, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  try {
    const { id } = await context.params;
    const companyId = Number(id);
    if (!Number.isFinite(companyId) || companyId <= 0) {
      return NextResponse.json({ error: 'Invalid company ID' }, { status: 400 });
    }

    const companyRows = await query<any>(
      admin
        ? `SELECT id, name, normalized_name, website, linkedin_url, location, created_at, updated_at FROM companies WHERE id = $1`
        : `SELECT c.id, c.name, c.normalized_name, c.website, c.linkedin_url, c.location, c.created_at, c.updated_at
           FROM companies c
           WHERE c.id = $1 AND EXISTS (SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.user_id = $2)`,
      admin ? [companyId] : [companyId, session.userId]
    );

    if (companyRows.length === 0) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 });
    }

    const c = companyRows[0];
    const [jobRows, contactRows] = await Promise.all([
      query<any>(
        `SELECT ${JOB_SELECT_FIELDS}
         FROM jobs
         LEFT JOIN companies ON jobs.company_id = companies.id
         WHERE jobs.company_id = $1 ${admin ? '' : 'AND jobs.user_id = $2'}
         ORDER BY jobs.discovered_at DESC NULLS LAST, jobs.id DESC`,
        admin ? [companyId] : [companyId, session.userId]
      ),
      query<any>(
        `SELECT ${CONTACT_SELECT_FIELDS}
         FROM contacts
         LEFT JOIN companies ON contacts.company_id = companies.id
         WHERE contacts.company_id = $1
         ORDER BY contacts.created_at DESC NULLS LAST, contacts.id DESC`,
        [companyId]
      ),
    ]);

    return NextResponse.json({
      company: {
        id: Number(c.id),
        name: c.name || 'Unknown',
        normalizedName: c.normalized_name || '',
        website: c.website || null,
        linkedinUrl: c.linkedin_url || null,
        location: c.location || null,
        createdAt: c.created_at ? new Date(c.created_at).toISOString() : null,
        updatedAt: c.updated_at ? new Date(c.updated_at).toISOString() : null,
      },
      jobs: jobRows.map(mapJobRow),
      contacts: contactRows.map(mapContactRow),
    });
  } catch (error: unknown) {
    console.error('Error fetching company details:', error);
    return NextResponse.json({ error: 'Failed to retrieve company details from PostgreSQL' }, { status: 500 });
  }
}
