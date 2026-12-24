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
    const rows = await query<any>(
      admin
        ? `SELECT id, title, file_path, file_type, is_default, content_summary, created_at, updated_at
           FROM resumes ORDER BY is_default DESC, id DESC`
        : `SELECT r.id, r.title, r.file_path, r.file_type, r.is_default, r.content_summary, r.created_at, r.updated_at
           FROM resumes r
           JOIN candidate_profiles cp ON r.candidate_profile_id = cp.id
           WHERE cp.user_id = $1
           ORDER BY r.is_default DESC, r.id DESC`,
      admin ? [] : [session.userId]
    );

    return NextResponse.json(
      rows.map((r) => ({
        id: Number(r.id),
        title: r.title || 'Untitled Resume',
        filePath: r.file_path || null,
        fileType: r.file_type || 'PDF',
        isDefault: Boolean(r.is_default),
        contentSummary: r.content_summary || null,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null,
      }))
    );
  } catch (error: unknown) {
    console.error('Error fetching resumes:', error);
    return NextResponse.json({ error: 'Failed to retrieve resumes' }, { status: 500 });
  }
}
