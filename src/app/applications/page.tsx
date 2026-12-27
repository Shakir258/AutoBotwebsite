'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { JobCardSkeleton } from '@/components/ui/Skeleton';
import { ApplyModal } from '@/components/jobs/ApplyModal';
import { api, ApiError } from '@/lib/api';
import { Job, JobStatus } from '@/types/job';
import {
  formatDate,
  formatRelativeTime,
  getJobStatusBadge,
} from '@/lib/utils';
import {
  FileCheck2,
  ExternalLink,
  Bot,
  AlertTriangle,
  RotateCw,
  Clock,
  CheckCircle,
  Filter,
} from 'lucide-react';

export default function ApplicationsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL_APPS');
  const [selectedJobForApply, setSelectedJobForApply] = useState<Job | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  const fetchApplications = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.getJobs(0, 100);
      setJobs(data);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isBackendOffline) {
        setErrorMsg('The PostgreSQL database is offline. Start PostgreSQL on port 5432.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to retrieve applications');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Status categories
  const applicationJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (selectedStatus === 'ALL_APPS') {
        // Show all jobs that have progressed beyond just raw discovery
        return [
          'READY_TO_APPLY',
          'APPLYING',
          'APPLIED',
          'REVIEW_REQUIRED',
          'APPLICATION_FAILED',
          'APPLICATION_BLOCKED',
          'SKIPPED',
        ].includes(job.status);
      }
      if (selectedStatus === 'ALL_DATABASE') {
        return true;
      }
      return job.status === selectedStatus;
    });
  }, [jobs, selectedStatus]);

  const totalPages = Math.max(1, Math.ceil(applicationJobs.length / pageSize));
  const paginatedApps = useMemo(
    () => applicationJobs.slice(page * pageSize, (page + 1) * pageSize),
    [applicationJobs, page, pageSize]
  );

  // Status counts
  const counts = useMemo(() => {
    return {
      all: jobs.length,
      applied: jobs.filter((j) => j.status === 'APPLIED').length,
      ready: jobs.filter((j) => j.status === 'READY_TO_APPLY').length,
      review: jobs.filter((j) => j.status === 'REVIEW_REQUIRED').length,
      failed: jobs.filter((j) => j.status === 'APPLICATION_FAILED' || j.status === 'APPLICATION_BLOCKED').length,
      skipped: jobs.filter((j) => j.status === 'SKIPPED').length,
    };
  }, [jobs]);

  return (
    <AppLayout
      title="Application Tracker"
      subtitle="Track your submission pipeline across all connected platforms"
      onRefresh={fetchApplications}
      isRefreshing={isLoading}
    >
      <div className="space-y-6">
        {/* Error message */}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100 flex items-center justify-between">
            <p className="text-xs">{errorMsg}</p>
            <Button variant="outline" size="sm" onClick={fetchApplications}>
              Retry
            </Button>
          </div>
        )}

        {/* Status Tab Navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 max-w-full">
          <button
            onClick={() => setSelectedStatus('ALL_APPS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedStatus === 'ALL_APPS'
                ? 'bg-[#3b82f6] text-white shadow-xs'
                : 'bg-white/5 border border-white/10 text-[#94a3b8] hover:text-white'
            }`}
          >
            Pipeline Active ({counts.applied + counts.ready + counts.review + counts.failed})
          </button>

          <button
            onClick={() => setSelectedStatus('APPLIED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedStatus === 'APPLIED'
                ? 'bg-[#10b981] text-white shadow-xs'
                : 'bg-white/5 border border-white/10 text-[#94a3b8] hover:text-white'
            }`}
          >
            Applied ({counts.applied})
          </button>

          <button
            onClick={() => setSelectedStatus('READY_TO_APPLY')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedStatus === 'READY_TO_APPLY'
                ? 'bg-[#3b82f6] text-white shadow-xs'
                : 'bg-white/5 border border-white/10 text-[#94a3b8] hover:text-white'
            }`}
          >
            Ready to Apply ({counts.ready})
          </button>

          <button
            onClick={() => setSelectedStatus('REVIEW_REQUIRED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedStatus === 'REVIEW_REQUIRED'
                ? 'bg-[#f59e0b] text-white shadow-xs'
                : 'bg-white/5 border border-white/10 text-[#94a3b8] hover:text-white'
            }`}
          >
            Review Required ({counts.review})
          </button>

          <button
            onClick={() => setSelectedStatus('APPLICATION_FAILED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedStatus === 'APPLICATION_FAILED'
                ? 'bg-[#ef4444] text-white shadow-xs'
                : 'bg-white/5 border border-white/10 text-[#94a3b8] hover:text-white'
            }`}
          >
            Failed ({counts.failed})
          </button>

          <button
            onClick={() => setSelectedStatus('SKIPPED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedStatus === 'SKIPPED'
                ? 'bg-[#64748b] text-white shadow-xs'
                : 'bg-white/5 border border-white/10 text-[#94a3b8] hover:text-white'
            }`}
          >
            Skipped ({counts.skipped})
          </button>

          <button
            onClick={() => setSelectedStatus('ALL_DATABASE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedStatus === 'ALL_DATABASE'
                ? 'bg-[#3b82f6] text-white shadow-xs'
                : 'bg-white/5 border border-white/10 text-[#94a3b8] hover:text-white'
            }`}
          >
            All Database Jobs ({counts.all})
          </button>
        </div>

        {/* Applications List */}
        {isLoading ? (
          <div className="space-y-3">
            <JobCardSkeleton />
            <JobCardSkeleton />
            <JobCardSkeleton />
          </div>
        ) : applicationJobs.length > 0 ? (
          <div className="space-y-3">
            {paginatedApps.map((job) => {
              const statusBadge = getJobStatusBadge(job.status);
              return (
                <Card
                  key={job.id}
                  className="p-5 hover:border-white/20 transition-all border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-white/10 text-[#cbd5e1]">
                        {job.platform}
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
                      >
                        {statusBadge.label}
                      </span>
                      {job.matchScore != null && job.matchScore > 0 && (
                        <span className="text-xs text-[#94a3b8]">
                          • {job.matchScore}% Match
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/jobs/${job.id}`}
                      prefetch={false}
                      className="text-base font-semibold text-[#f8fafc] hover:text-[#60a5fa] transition-colors block"
                    >
                      {job.title}
                    </Link>

                    <p className="text-xs text-[#94a3b8]">
                      {job.company?.name || 'Company'} • {job.location || 'Location not specified'} • Updated {formatRelativeTime(job.updatedAt || job.discoveredAt)}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto sm:self-center shrink-0">
                    {job.jobUrl && (
                      <a
                        href={job.jobUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex"
                      >
                        <Button variant="ghost" size="sm" className="text-xs gap-1">
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span className="hidden md:inline">Open Posting</span>
                        </Button>
                      </a>
                    )}

                    <Link href={`/jobs/${job.id}`} prefetch={false}>
                      <Button variant="outline" size="sm" className="text-xs">
                        Details
                      </Button>
                    </Link>

                    {job.status !== 'APPLIED' && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setSelectedJobForApply(job)}
                        className="text-xs gap-1"
                      >
                        <Bot className="w-3.5 h-3.5" />
                        <span>{job.status === 'APPLICATION_FAILED' ? 'Retry Apply' : 'Apply'}</span>
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
            <Pagination
              page={page}
              size={pageSize}
              totalElements={applicationJobs.length}
              totalPages={totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
              onSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(0);
              }}
              sizeOptions={[10, 20, 50, 100]}
              itemLabel="applications"
              isLoading={isLoading}
            />
          </div>
        ) : (
          <EmptyState
            icon={FileCheck2}
            title="No Applications Found"
            description="No applications found matching the selected status tab. Select another status or browse discovered jobs to apply."
            actionLabel="Browse Discovered Jobs"
            onAction={() => router.push('/jobs')}
          />
        )}
      </div>

      {/* Apply Modal */}
      <ApplyModal
        job={selectedJobForApply}
        isOpen={Boolean(selectedJobForApply)}
        onClose={() => setSelectedJobForApply(null)}
        onSuccess={(updated) => {
          setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
        }}
      />
    </AppLayout>
  );
}
