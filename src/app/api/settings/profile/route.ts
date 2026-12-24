import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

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

export async function GET() {
  try {
    const rows = await query<any>(
      `SELECT * FROM candidate_profiles ORDER BY id ASC LIMIT 1`
    );
    if (rows.length === 0) {
      return NextResponse.json({
        id: null,
        fullName: '',
        email: '',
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
    return NextResponse.json(
      { error: 'Failed to retrieve candidate profile' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim();

    if (!fullName || !email) {
      return NextResponse.json(
        { error: 'Full Name and Email are required' },
        { status: 400 }
      );
    }

    const existing = await query<any>(
      `SELECT id FROM candidate_profiles ORDER BY id ASC LIMIT 1`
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
      const id = existing[0].id;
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
         WHERE id = $13
         RETURNING *`,
        [...values, id]
      );
    } else {
      rows = await query<any>(
        `INSERT INTO candidate_profiles (
           full_name, email, phone, total_experience_years, location,
           current_job_role, skills, education, summary,
           linkedin_profile, github_url, portfolio_url,
           created_at, updated_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW(),NOW())
         RETURNING *`,
        values
      );
    }

    return NextResponse.json(mapProfile(rows[0]));
  } catch (error: unknown) {
    console.error('Error saving candidate profile:', error);
    return NextResponse.json(
      { error: 'Failed to save candidate profile' },
      { status: 500 }
    );
  }
}
