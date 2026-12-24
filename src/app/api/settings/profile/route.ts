import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function mapProfile(row: any) {
  return {
    id: Number(row.id),
    fullName: row.full_name || '',
    email: row.email || '',
    phone: row.phone || '',
    totalExperienceYears: row.total_experience_years != null ? Number(row.total_experience_years) : 0,
    location: row.location || '',
    currentRole: row.current_job_role || '',
    skills: row.skills || '',
    education: row.education || '',
    summary: row.summary || '',
    linkedinProfile: row.linkedin_profile || '',
    githubUrl: row.github_url || '',
    portfolioUrl: row.portfolio_url || '',
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;

  try {
    const rows = await query<any>(
      `SELECT * FROM candidate_profiles WHERE user_id = $1 ORDER BY id ASC LIMIT 1`,
      [session.userId]
    );
    if (rows.length === 0) {
      return NextResponse.json({
        id: null,
        fullName: session.fullName || '',
        email: session.email || '',
        phone: '',
        totalExperienceYears: 0,
        location: '',
        currentRole: '',
        skills: '',
        education: '',
        summary: '',
        linkedinProfile: '',
        githubUrl: '',
        portfolioUrl: '',
      });
    }
    return NextResponse.json(mapProfile(rows[0]));
  } catch (error: unknown) {
    console.error('Error fetching candidate profile:', error);
    return NextResponse.json({ error: 'Failed to retrieve candidate profile' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return auth.error;
  const { session } = auth;

  try {
    const body = await req.json();
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim();

    if (!fullName || !email) {
      return NextResponse.json({ error: 'Full Name and Email are required' }, { status: 400 });
    }

    const existing = await query<any>(
      `SELECT id FROM candidate_profiles WHERE user_id = $1 ORDER BY id ASC LIMIT 1`,
      [session.userId]
    );

    const values = [
      fullName,
      email,
      body.phone || null,
      body.totalExperienceYears != null && body.totalExperienceYears !== ''
        ? Number(body.totalExperienceYears)
        : null,
      body.location || null,
      body.currentRole || null,
      body.skills || null,
      body.education || null,
      body.summary || null,
      body.linkedinProfile || null,
      body.githubUrl || null,
      body.portfolioUrl || null,
    ];

    let rows: any[];
    if (existing.length > 0) {
      rows = await query<any>(
        `UPDATE candidate_profiles
         SET full_name = $1,
             email = $2,
             phone = $3,
             total_experience_years = $4,
             location = $5,
             current_job_role = $6,
             skills = $7,
             education = $8,
             summary = $9,
             linkedin_profile = $10,
             github_url = $11,
             portfolio_url = $12,
             updated_at = NOW()
         WHERE id = $13 AND user_id = $14
         RETURNING *`,
        [...values, existing[0].id, session.userId]
      );
    } else {
      rows = await query<any>(
        `INSERT INTO candidate_profiles (
           user_id, full_name, email, phone, total_experience_years, location,
           current_job_role, skills, education, summary,
           linkedin_profile, github_url, portfolio_url,
           created_at, updated_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW(),NOW())
         RETURNING *`,
        [session.userId, ...values]
      );
    }

    return NextResponse.json(mapProfile(rows[0]));
  } catch (error: unknown) {
    console.error('Error saving candidate profile:', error);
    return NextResponse.json({ error: 'Failed to save candidate profile' }, { status: 500 });
  }
}
