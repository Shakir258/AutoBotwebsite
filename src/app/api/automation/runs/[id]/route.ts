import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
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
    const runId = Number(id);
    if (!Number.isFinite(runId) || runId <= 0) {
      return NextResponse.json({ error: 'Invalid run ID' }, { status: 400 });
    }

    const runRows = await query<any>(
      `SELECT id, type, platform, started_at, finished_at, created_at, updated_at,
              items_processed, items_created, items_skipped, items_failed, status, error_message
       FROM automation_runs
       WHERE id = $1 ${admin ? '' : 'AND user_id = $2'}`,
      admin ? [runId] : [runId, session.userId]
    );

    if (runRows.length === 0) {
      return NextResponse.json({ error: 'Automation run not found' }, { status: 404 });
    }

    const logRows = await query<any>(
      `SELECT id, log_level, message, details, timestamp
       FROM automation_logs
       WHERE automation_run_id = $1
       ORDER BY timestamp DESC NULLS LAST, id DESC`,
      [runId]
    );

    const r = runRows[0];
    return NextResponse.json({
      run: {
        id: Number(r.id),
        type: r.type || 'UNKNOWN',
        platform: r.platform || null,
        startedAt: r.started_at ? new Date(r.started_at).toISOString() : null,
        finishedAt: r.finished_at ? new Date(r.finished_at).toISOString() : null,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null,
        itemsProcessed: Number(r.items_processed || 0),
        itemsCreated: Number(r.items_created || 0),
        itemsSkipped: Number(r.items_skipped || 0),
        itemsFailed: Number(r.items_failed || 0),
        status: r.status || 'RUNNING',
        errorMessage: r.error_message || null,
      },
      logs: logRows.map((l) => ({
        id: Number(l.id),
        logLevel: l.log_level || 'INFO',
        message: l.message || '-',
        details: l.details || null,
        timestamp: l.timestamp ? new Date(l.timestamp).toISOString() : null,
      })),
    });
  } catch (error: unknown) {
    console.error('Error fetching automation run detail:', error);
    return NextResponse.json({ error: 'Failed to retrieve automation run details' }, { status: 500 });
  }
}
