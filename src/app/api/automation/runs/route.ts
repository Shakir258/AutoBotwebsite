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
    const limit = Math.min(Number(req.nextUrl.searchParams.get('limit') || 30), 100);

    const [runRows, auditRows] = await Promise.all([
      query<any>(
        admin
          ? `SELECT id, type, platform, started_at, finished_at, created_at, updated_at,
                    items_processed, items_created, items_skipped, items_failed, status, error_message
             FROM automation_runs
             ORDER BY started_at DESC NULLS LAST, id DESC
             LIMIT $1`
          : `SELECT id, type, platform, started_at, finished_at, created_at, updated_at,
                    items_processed, items_created, items_skipped, items_failed, status, error_message
             FROM automation_runs
             WHERE user_id = $2
             ORDER BY started_at DESC NULLS LAST, id DESC
             LIMIT $1`,
        admin ? [limit] : [limit, session.userId]
      ),
      query<any>(
        admin
          ? `SELECT id, entity_type, entity_id, action, status, details, automation_run_id, timestamp
             FROM audit_logs
             ORDER BY timestamp DESC NULLS LAST, id DESC
             LIMIT 30`
          : `SELECT al.id, al.entity_type, al.entity_id, al.action, al.status, al.details, al.automation_run_id, al.timestamp
             FROM audit_logs al
             JOIN automation_runs ar ON al.automation_run_id = ar.id
             WHERE ar.user_id = $1
             ORDER BY al.timestamp DESC NULLS LAST, al.id DESC
             LIMIT 30`,
        admin ? [] : [session.userId]
      ),
    ]);

    return NextResponse.json({
      runs: runRows.map((r) => ({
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
      })),
      auditLogs: auditRows.map((a) => ({
        id: Number(a.id),
        entityType: a.entity_type || '-',
        entityId: a.entity_id != null ? Number(a.entity_id) : null,
        action: a.action || '-',
        status: a.status || 'INFO',
        details: a.details || null,
        automationRunId: a.automation_run_id != null ? Number(a.automation_run_id) : null,
        timestamp: a.timestamp ? new Date(a.timestamp).toISOString() : null,
      })),
    });
  } catch (error: unknown) {
    console.error('Error fetching automation runs:', error);
    return NextResponse.json({ error: 'Failed to retrieve automation runs from PostgreSQL' }, { status: 500 });
  }
}
