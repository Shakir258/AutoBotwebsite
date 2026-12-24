import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await query<any>(
      `SELECT id, title, file_path, file_type, is_default, content_summary, created_at, updated_at
       FROM resumes
       ORDER BY is_default DESC, id DESC`
    );

    const resumes = rows.map((r) => ({
      id: Number(r.id),
      title: r.title || 'Untitled Resume',
      filePath: r.file_path || null,
      fileType: r.file_type || 'PDF',
      isDefault: Boolean(r.is_default),
      contentSummary: r.content_summary || null,
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
      updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null,
    }));

    return NextResponse.json(resumes);
  } catch (error: unknown) {
    console.error('Error fetching resumes:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve resumes' },
      { status: 500 }
    );
  }
}
