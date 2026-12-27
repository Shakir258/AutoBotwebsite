'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { JobCard } from '@/components/jobs/JobCard';
import { JobFilters, FilterState } from '@/components/jobs/JobFilters';
import { JobCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';
import { api, ApiError } from '@/lib/api';
import { Job } from '@/types/job';
import {
  formatDate,
  formatExperience,
  getJobStatusBadge,
  getScoreColor,
} from '@/lib/utils';
import {
  Briefcase,
  LayoutGrid,
  List as ListIcon,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(24);
  const [totalJobs, setTotalJobs] = useState(0);

  const [filters, setFilters] = useState<FilterState>({
    search: '',
    platform: 'ALL',
    status: 'ALL',
    relevance: 'ALL',
    sortBy: 'newest',
  });

  const fetchJobs = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        sortBy: filters.sortBy,
      });
      if (filters.search.trim()) params.append('search', filters.search.trim());
      if (filters.platform !== 'ALL') params.append('platform', filters.platform);
      if (filters.status !== 'ALL') params.append('status', filters.status);
      if (filters.relevance !== 'ALL') params.append('relevance', filters.relevance);

      const res = await fetch(`/api/jobs?${params.toString()}`, { credentials: 'include' });
      if (res.status === 401) {
        window.location.href = '/login?next=/jobs';
        return;
      }
      if (!res.ok) throw new Error('Failed to load jobs');
      const totalHeader = Number(res.headers.get('X-Total-Count') || 0);
      const data = await res.json();
      setJobs(Array.isArray(data) ? data : []);
      setTotalJobs(totalHeader || (Array.isArray(data) ? data.length : 0));
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isBackendOffline) {
        setErrorMsg('The PostgreSQL database is offline. Verify PostgreSQL is running on port 5432.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load jobs');
      }
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, filters]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  // Client-side filtering & sorting on the retrieved batch
  const filteredJobs = useMemo(() => {
    return jobs
      .filter((job) => {
        // Search filter
        if (filters.search) {
          const q = filters.search.toLowerCase().trim();
          const matchTitle = job.title?.toLowerCase().includes(q);
          const matchCompany = job.company?.name?.toLowerCase().includes(q);
          const matchLocation = job.location?.toLowerCase().includes(q);
          const matchSkills = job.skills?.toLowerCase().includes(q);
          if (!matchTitle && !matchCompany && !matchLocation && !matchSkills) {
            return false;
          }
        }

        // Platform filter
        if (filters.platform !== 'ALL' && job.platform?.toUpperCase() !== filters.platform) {
          return false;
        }

        // Status filter
        if (filters.status !== 'ALL' && job.status !== filters.status) {
          return false;
        }

        // Relevance filter
        if (filters.relevance === 'RELEVANT_ONLY' && !job.isRelevant && (job.matchScore || 0) < 50) {
          return false;
        }
        if (filters.relevance === 'SCORE_70' && (job.matchScore || 0) < 70) {
          return false;
        }
        if (filters.relevance === 'SCORE_50' && (job.matchScore || 0) < 50) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === 'score') {
          return (b.matchScore || 0) - (a.matchScore || 0);
        }
        if (filters.sortBy === 'title') {
          return (a.title || '').localeCompare(b.title || '');
        }
        // Newest first by discoveredAt
        const dateA = a.discoveredAt ? new Date(a.discoveredAt).getTime() : 0;
        const dateB = b.discoveredAt ? new Date(b.discoveredAt).getTime() : 0;
        return dateB - dateA;
      });
  }, [jobs, filters]);

  const handleResetFilters = () => {
    setFilters({
      search: '',
      platform: 'ALL',
      status: 'ALL',
      relevance: 'ALL',
      sortBy: 'newest',
    });
  };

  return (
    <AppLayout
      title="Discovered Jobs"
      subtitle={`Collected listings across LinkedIn and Naukri • Page ${page + 1}`}
      onRefresh={fetchJobs}
      isRefreshing={isLoading}
    >
      <div className="space-y-6">
        {/* Error message */}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100 flex items-center justify-between">
            <p className="text-xs">{errorMsg}</p>
            <Button variant="outline" size="sm" onClick={fetchJobs}>
              Retry
            </Button>
          </div>
        )}

        {/* Filter controls */}
        <JobFilters
          filters={filters}
          onChange={setFilters}
          onReset={handleResetFilters}
        />

        {/* View Mode & Results Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[#94a3b8]">
            Showing <strong className="text-[#f8fafc]">{filteredJobs.length}</strong> matching jobs
            {jobs.length !== filteredJobs.length && ` (of ${jobs.length} in current page)`}
          </p>

          <div className="flex items-center gap-1 bg-white/5 border border-white/10 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#3b82f6] text-white shadow-xs'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#3b82f6] text-white shadow-xs'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
              title="Table View"
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Jobs List Content */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <JobCardSkeleton />
            <JobCardSkeleton />
            <JobCardSkeleton />
            <JobCardSkeleton />
            <JobCardSkeleton />
            <JobCardSkeleton />
          </div>
        ) : filteredJobs.length > 0 ? (
          viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  onJobUpdated={(updated) => {
                    setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
                  }}
                />
              ))}
            </div>
          ) : (
            /* Table View */
            <div className="bg-[#1e293b]/70 backdrop-blur-md rounded-xl border border-white/10 overflow-hidden shadow-md">
              <div className="table-responsive overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead className="bg-[#0f172a]/60 border-b border-white/10 text-[#94a3b8] font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="p-4">Job Title & Company</th>
                      <th className="p-4">Platform</th>
                      <th className="p-4">Location</th>
                      <th className="p-4">Experience</th>
                      <th className="p-4">Score</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Discovered</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-[#f8fafc]">
                    {filteredJobs.map((job) => {
                      const statusBadge = getJobStatusBadge(job.status);
                      const scoreColors = getScoreColor(job.matchScore);
                      return (
                        <tr key={job.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="p-4">
                            <Link
                              href={`/jobs/${job.id}`}
                              prefetch={false}
                              className="font-semibold text-[#f8fafc] hover:text-[#3b82f6] line-clamp-1"
                            >
                              {job.title}
                            </Link>
                            <span className="text-[#94a3b8] text-[11px] block">
                              {job.company?.name || 'Company'}
                            </span>
                          </td>
                          <td className="p-4 font-medium text-zinc-600 dark:text-zinc-400">
                            {job.platform}
                          </td>
                          <td className="p-4 text-zinc-500">{job.location || '—'}</td>
                          <td className="p-4 text-zinc-500">
                            {formatExperience(job.experienceMin, job.experienceMax)}
                          </td>
                          <td className="p-4">
                            {job.matchScore != null && job.matchScore > 0 ? (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full font-semibold border ${scoreColors.bg} ${scoreColors.text} ${scoreColors.border}`}
                              >
                                {job.matchScore}%
                              </span>
                            ) : (
                              <span className="text-zinc-400">—</span>
                            )}
                          </td>
                          <td className="p-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-medium border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
                            >
                              {statusBadge.label}
                            </span>
                          </td>
                          <td className="p-4 text-zinc-400">{formatDate(job.discoveredAt)}</td>
                          <td className="p-4 text-right space-x-2">
                            <Link href={`/jobs/${job.id}`} prefetch={false}>
                              <Button variant="outline" size="sm" className="text-xs px-2.5 py-1">
                                Details
                              </Button>
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : (
          <EmptyState
            title="No Matching Jobs Found"
            description="Try adjusting your filter keywords or trigger a new discovery run from the automation page."
            actionLabel="Reset Filters"
            onAction={handleResetFilters}
          />
        )}

        {/* Reusable Mobile-Responsive Pagination */}
        <Pagination
          page={page}
          size={pageSize}
          totalElements={totalJobs}
          totalPages={Math.max(1, Math.ceil(totalJobs / pageSize))}
          onPageChange={(nextPage) => setPage(nextPage)}
          onSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(0);
          }}
          sizeOptions={[12, 24, 30, 60]}
          itemLabel="jobs"
          isLoading={isLoading}
        />
      </div>
    </AppLayout>
  );
}
