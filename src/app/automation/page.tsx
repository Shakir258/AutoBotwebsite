'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import {
  FileText,
  Info,
  Key,
  Copy,
  Check,
  Send,
  Code2,
  Cpu,
} from 'lucide-react';

export default function AutomationPage() {
  const { success, error } = useToast();
  const [section, setSection] = useState<'runs' | 'sync'>('runs');
  const [runs, setRuns] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [runsPage, setRunsPage] = useState(0);
  const [runsSize, setRunsSize] = useState(10);
  const [auditPage, setAuditPage] = useState(0);
  const [auditSize, setAuditSize] = useState(10);
  const [isLoading, setIsLoading] = useState(true);

  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [isTestingSync, setIsTestingSync] = useState(false);
  const [syncResult, setSyncResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'curl' | 'python' | 'node'>('curl');
  const [origin, setOrigin] = useState('http://localhost:3000');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const fetchRuns = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.getAutomationRuns(100);
      setRuns(data.runs || []);
      setAuditLogs(data.auditLogs || []);
    } catch (err: unknown) {
      error('Load Failed', err instanceof Error ? err.message : 'Failed to load automation runs');
    } finally {
      setIsLoading(false);
    }
  }, [error]);

  useEffect(() => {
    fetchRuns();
  }, [fetchRuns]);

  const statusBadge = (status: string) => {
    if (status === 'COMPLETED' || status === 'SUCCESS') return 'badge badge-green';
    if (status === 'FAILED' || status === 'FAILURE') return 'badge badge-red';
    return 'badge badge-blue';
  };

  const apiKey = 'autobot_secret_sync_key_123';
  const syncEndpoint = `${origin}/api/sync/jobs`;

  const curlSnippet = `curl -X POST ${syncEndpoint} \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${apiKey}" \\
  -d '{
    "jobs": [
      {
        "platform": "LINKEDIN",
        "platformJobId": "li_job_test_01",
        "jobUrl": "https://www.linkedin.com/jobs/view/999999",
        "title": "Senior Full Stack Engineer",
        "companyName": "Acme Innovations",
        "location": "Bengaluru (Hybrid)",
        "isEasyApply": true,
        "isRelevant": true,
        "matchScore": 92
      }
    ]
  }'`;

  const pythonSnippet = `import requests

API_URL = "${syncEndpoint}"
API_KEY = "${apiKey}"

res = requests.post(API_URL, json={"jobs": []}, headers={
    "Content-Type": "application/json",
    "x-api-key": API_KEY
})
print(res.json())`;

  const nodeSnippet = `const res = await fetch('${syncEndpoint}', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': '${apiKey}'
  },
  body: JSON.stringify({ jobs: [] })
});
console.log(await res.json());`;

  const handleTestSync = async () => {
    setIsTestingSync(true);
    setSyncResult(null);
    try {
      const res = await fetch('/api/sync/jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({
          jobs: [
            {
              platform: 'LINKEDIN',
              platformJobId: `test_sync_${Date.now()}`,
              jobUrl: 'https://www.linkedin.com/jobs/view/999999',
              title: 'Full Stack Engineer (Sync Test)',
              companyName: 'AutoBot Sync Verification',
              location: 'Remote',
              isEasyApply: true,
              isRelevant: true,
              matchScore: 90,
            },
          ],
        }),
      });
      const data = await res.json();
      setSyncResult(data);
      if (res.ok) success('Sync Verified', 'Test job synced to PostgreSQL.');
      else error('Sync Failed', data.error || 'Sync request failed');
    } catch (err: unknown) {
      error('Sync Error', err instanceof Error ? err.message : 'Request failed');
    } finally {
      setIsTestingSync(false);
    }
  };

  return (
    <AppLayout
      title="Automation Runs & Audit Trails"
      subtitle="Live execution history & audit logs from the shared PostgreSQL database (Playwright runs in Spring Boot)"
      onRefresh={fetchRuns}
      isRefreshing={isLoading}
    >
      <div className="space-y-6">
        {/* Note about Spring Boot ownership */}
        <div className="p-4 rounded-xl bg-[#1e293b]/70 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-[#94a3b8]">
            <Info className="w-4 h-4 text-[#3b82f6] shrink-0 mt-0.5" />
            <span>
              Playwright scraping &amp; scheduler controls run exclusively in the <strong className="text-[#f8fafc]">Spring Boot AutoBot</strong> app. This page displays the live runs and audit trails from your shared PostgreSQL database.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              onClick={() => setSection('runs')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                section === 'runs'
                  ? 'bg-[#3b82f6] text-white'
                  : 'bg-white/5 text-[#94a3b8] hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 inline mr-1.5" />
              Runs &amp; Audit Logs
            </button>
            <button
              onClick={() => setSection('sync')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                section === 'sync'
                  ? 'bg-[#3b82f6] text-white'
                  : 'bg-white/5 text-[#94a3b8] hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 inline mr-1.5" />
              Sync API
            </button>
          </div>
        </div>

        {section === 'runs' ? (
          <>
            {/* Execution History */}
            <Card className="p-5 border-white/10 space-y-4">
              <h3 className="text-sm font-semibold text-[#f8fafc]">
                Execution History ({runs.length})
              </h3>
              <div className="table-responsive">
                <table className="w-full text-sm border-collapse min-w-[780px]">
                  <thead>
                    <tr className="bg-[#0f172a]/70 text-[#94a3b8] text-left border-b border-white/10">
                      <th className="px-4 py-2.5 font-semibold">Run ID</th>
                      <th className="px-4 py-2.5 font-semibold">Type</th>
                      <th className="px-4 py-2.5 font-semibold">Platform</th>
                      <th className="px-4 py-2.5 font-semibold">Started At</th>
                      <th className="px-4 py-2.5 font-semibold">Processed</th>
                      <th className="px-4 py-2.5 font-semibold">Created</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                      <th className="px-4 py-2.5 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {runs.slice(runsPage * runsSize, (runsPage + 1) * runsSize).map((r) => (
                      <tr key={r.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5 font-semibold text-[#f8fafc]">#{r.id}</td>
                        <td className="px-4 py-2.5 text-xs text-[#cbd5e1]">{r.type}</td>
                        <td className="px-4 py-2.5 text-xs text-[#94a3b8]">{r.platform || '-'}</td>
                        <td className="px-4 py-2.5 text-xs text-[#94a3b8] whitespace-nowrap">
                          {r.startedAt ? formatDate(r.startedAt) : '-'}
                        </td>
                        <td className="px-4 py-2.5 text-[#f8fafc]">{r.itemsProcessed}</td>
                        <td className="px-4 py-2.5 text-emerald-400 font-semibold">{r.itemsCreated}</td>
                        <td className="px-4 py-2.5">
                          <span className={statusBadge(r.status)}>{r.status}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <Link href={`/automation/runs/${r.id}`} prefetch={false}>
                            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                              <FileText className="w-3.5 h-3.5" />
                              <span>View Logs</span>
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {!isLoading && runs.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-xs text-[#94a3b8]">
                          No automation runs executed yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={runsPage}
                size={runsSize}
                totalElements={runs.length}
                totalPages={Math.max(1, Math.ceil(runs.length / runsSize))}
                onPageChange={(next) => setRunsPage(next)}
                onSizeChange={(nextSize) => {
                  setRunsSize(nextSize);
                  setRunsPage(0);
                }}
                sizeOptions={[10, 20, 50]}
                itemLabel="runs"
                isLoading={isLoading}
                scrollToTop={false}
              />
            </Card>

            {/* System Audit Log */}
            <Card className="p-5 border-white/10 space-y-4">
              <h3 className="text-sm font-semibold text-[#f8fafc]">
                System Audit Log ({auditLogs.length})
              </h3>
              <div className="table-responsive">
                <table className="w-full text-sm border-collapse min-w-[680px]">
                  <thead>
                    <tr className="bg-[#0f172a]/70 text-[#94a3b8] text-left border-b border-white/10">
                      <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                      <th className="px-4 py-2.5 font-semibold">Entity</th>
                      <th className="px-4 py-2.5 font-semibold">Action</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                      <th className="px-4 py-2.5 font-semibold">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {auditLogs.slice(auditPage * auditSize, (auditPage + 1) * auditSize).map((al) => (
                      <tr key={al.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5 text-xs text-[#94a3b8] whitespace-nowrap">
                          {al.timestamp ? formatDate(al.timestamp) : '-'}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-[#cbd5e1]">{al.entityType}</td>
                        <td className="px-4 py-2.5 text-xs text-[#f8fafc] font-mono">{al.action}</td>
                        <td className="px-4 py-2.5">
                          <span className={statusBadge(al.status)}>{al.status}</span>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-[#94a3b8] max-w-md truncate">
                          {al.details || '-'}
                        </td>
                      </tr>
                    ))}
                    {!isLoading && auditLogs.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-xs text-[#94a3b8]">
                          No audit log records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={auditPage}
                size={auditSize}
                totalElements={auditLogs.length}
                totalPages={Math.max(1, Math.ceil(auditLogs.length / auditSize))}
                onPageChange={(next) => setAuditPage(next)}
                onSizeChange={(nextSize) => {
                  setAuditSize(nextSize);
                  setAuditPage(0);
                }}
                sizeOptions={[10, 20, 50]}
                itemLabel="audit logs"
                isLoading={isLoading}
                scrollToTop={false}
              />
            </Card>
          </>
        ) : (
          <Card className="p-6 border-white/10 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#f8fafc] flex items-center gap-2">
                  <Key className="w-4 h-4 text-[#3b82f6]" />
                  <span>External Sync API Endpoint</span>
                </h3>
                <p className="text-xs text-[#94a3b8] mt-1">
                  Optional REST endpoint to ingest jobs into the shared PostgreSQL database.
                </p>
              </div>
              <Button variant="primary" size="sm" onClick={handleTestSync} isLoading={isTestingSync} className="gap-1.5">
                <Send className="w-3.5 h-3.5" />
                <span>Send Test Sync</span>
              </Button>
            </div>

            <div className="flex items-center gap-2 p-3 rounded-lg bg-[#0f172a] border border-white/10 text-xs font-mono text-[#cbd5e1]">
              <span className="text-[#94a3b8]">x-api-key:</span>
              <span className="flex-1 truncate">{apiKey}</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(apiKey);
                  setCopiedKey(true);
                  setTimeout(() => setCopiedKey(false), 2000);
                  success('API Key Copied');
                }}
                className="text-[#94a3b8] hover:text-white cursor-pointer"
              >
                {copiedKey ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {(['curl', 'python', 'node'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setActiveTab(t)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold uppercase cursor-pointer ${
                    activeTab === t ? 'bg-white/15 text-white' : 'text-[#94a3b8] hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
              <button
                onClick={() => {
                  const text = activeTab === 'curl' ? curlSnippet : activeTab === 'python' ? pythonSnippet : nodeSnippet;
                  navigator.clipboard.writeText(text);
                  setCopiedCurl(true);
                  setTimeout(() => setCopiedCurl(false), 2000);
                  success('Snippet Copied');
                }}
                className="ml-auto text-xs text-[#60a5fa] hover:underline flex items-center gap-1 cursor-pointer"
              >
                {copiedCurl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy</span>
              </button>
            </div>

            <pre className="p-3 sm:p-4 rounded-xl bg-[#0b1120] border border-white/10 text-[11px] sm:text-xs text-[#cbd5e1] overflow-x-auto max-w-full">
              {activeTab === 'curl' ? curlSnippet : activeTab === 'python' ? pythonSnippet : nodeSnippet}
            </pre>

            {syncResult && (
              <pre className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 overflow-x-auto">
                {JSON.stringify(syncResult, null, 2)}
              </pre>
            )}
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
