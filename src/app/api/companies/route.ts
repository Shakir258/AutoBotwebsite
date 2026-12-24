import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireAuth, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  try {
    const search = req.nextUrl.searchParams.get('search')?.trim().toLowerCase() || '';
    const conditions: string[] = [];
    const params: any[] = [];
    let idx = 1;

    if (!admin) {
      conditions.push(`EXISTS (SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.user_id = $${idx})`);
      params.push(session.userId);
      idx++;
    }

    if (search) {
      conditions.push(`(lower(c.name) LIKE $${idx} OR lower(coalesce(c.normalized_name, '')) LIKE $${idx} OR lower(coalesce(c.location, '')) LIKE $${idx})`);
      params.push(`%${search}%`);
      idx++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const jobsCountSub = admin
      ? `(SELECT count(*) FROM jobs j WHERE j.company_id = c.id)`
      : `(SELECT count(*) FROM jobs j WHERE j.company_id = c.id AND j.user_id = $1)`;

    const sql = `
      SELECT
        c.id,
        c.name,
        c.normalized_name,
        c.website,
        c.linkedin_url,
        c.location,
        c.created_at,
        c.updated_at,
        ${jobsCountSub} as jobs_count,
        (SELECT count(*) FROM contacts ct WHERE ct.company_id = c.id) as contacts_count
      FROM companies c
      ${whereClause}
      ORDER BY c.updated_at DESC NULLS LAST, c.id DESC
    `;

    const rows = await query<any>(sql, params);
    const companies = rows.map((r) => ({
      id: Number(r.id),
      name: r.name || 'Unknown',
      normalizedName: r.normalized_name || '',
      website: r.website || null,
      linkedinUrl: r.linkedin_url || null,
      location: r.location || null,
      jobsCount: Number(r.jobs_count || 0),
      contactsCount: Number(r.contacts_count || 0),
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
      updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null,
    }));

    return NextResponse.json(companies);
  } catch (error: unknown) {
    console.error('Error fetching companies:', error);
    return NextResponse.json({ error: 'Failed to retrieve companies from PostgreSQL' }, { status: 500 });
  }
}
