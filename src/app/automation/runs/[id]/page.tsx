'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { ArrowLeft, Activity, ListChecks, CheckCircle2, Clock } from 'lucide-react';

export default function AutomationRunDetailPage() {
  const params = useParams<{ id: string }>();
  const runId = Number(params?.id);

  const [run, setRun] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    if (!Number.isFinite(runId) || runId <= 0) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.getAutomationRunById(runId);
      setRun(data.run);
      setLogs(data.logs);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load run details');
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const statusBadge = (status: string) => {
    if (status === 'COMPLETED') return 'badge badge-green';
    if (status === 'FAILED') return 'badge badge-red';
    return 'badge badge-blue';
  };

  const levelBadge = (level: string) => {
    if (level === 'ERROR') return 'badge badge-red';
    if (level === 'WARN') return 'badge badge-yellow';
    return 'badge badge-blue';
  };

  return (
    <AppLayout
      title={`Automation Run #${run?.id ?? runId}`}
      subtitle={run ? `${run.type} | Platform: ${run.platform || 'N/A'}` : 'Execution log details'}
      onRefresh={fetchDetail}
      isRefreshing={isLoading}
    >
      <div className="space-y-6">
        <Link href="/automation">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Runs</span>
          </Button>
        </Link>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <span className={statusBadge(run?.status || 'RUNNING')}>{run?.status || '-'}</span>
              <div className="text-[11px] text-[#94a3b8] uppercase mt-1">Status</div>
            </div>
          </Card>

          <Card className="p-4 border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <ListChecks className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-bold text-[#f8fafc]">{run?.itemsProcessed ?? 0}</div>
              <div className="text-[11px] text-[#94a3b8] uppercase">Processed</div>
            </div>
          </Card>

          <Card className="p-4 border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-bold text-[#f8fafc]">{run?.itemsCreated ?? 0}</div>
              <div className="text-[11px] text-[#94a3b8] uppercase">Created</div>
            </div>
          </Card>

          <Card className="p-4 border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#f8fafc]">
                {run?.startedAt ? formatDate(run.startedAt) : '-'}
              </div>
              <div className="text-[11px] text-[#94a3b8] uppercase">Started At</div>
            </div>
          </Card>
        </div>

        <Card className="p-5 border-white/10 space-y-4">
          <h3 className="text-sm font-semibold text-[#f8fafc]">Execution Logs ({logs.length})</h3>
          <div className="table-responsive">
            <table className="w-full text-sm border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-[#0f172a]/70 text-[#94a3b8] text-left border-b border-white/10">
                  <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                  <th className="px-4 py-2.5 font-semibold">Level</th>
                  <th className="px-4 py-2.5 font-semibold">Message</th>
                  <th className="px-4 py-2.5 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5 text-xs text-[#94a3b8] whitespace-nowrap">
                      {entry.timestamp ? formatDate(entry.timestamp) : '-'}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={levelBadge(entry.logLevel)}>{entry.logLevel}</span>
                    </td>
                    <td className="px-4 py-2.5 text-[#f8fafc]">{entry.message}</td>
                    <td className="px-4 py-2.5 text-xs text-[#94a3b8]">{entry.details || '-'}</td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-xs text-[#94a3b8]">
                      No execution logs recorded for this run.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
