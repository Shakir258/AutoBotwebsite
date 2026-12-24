'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { StatCard } from '@/components/dashboard/StatCard';
import { QuickActionCard } from '@/components/dashboard/QuickActionCard';
import { JobCard } from '@/components/jobs/JobCard';
import { JobCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { api, ApiError } from '@/lib/api';
import { Job } from '@/types/job';
import { Contact } from '@/types/contact';
import {
  Briefcase,
  CheckCircle,
  Clock,
  Sparkles,
  AlertTriangle,
  XCircle,
  Users,
  Cpu,
  ArrowRight,
  RefreshCw,
  Search,
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isBackendOffline, setIsBackendOffline] = useState(false);

  const [stats, setStats] = useState<any>(null);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setIsBackendOffline(false);

    try {
      // Fetch authoritative PostgreSQL stats
      const [fetchedStats, fetchedJobs, fetchedContacts] = await Promise.all([
        api.getDashboardStats().catch(() => null),
        api.getJobs(0, 6).catch(() => []),
        api.getContacts(0, 20).catch(() => []),
      ]);

      if (fetchedStats) {
        setStats(fetchedStats);
      }
      setJobs(fetchedJobs);
      setContacts(fetchedContacts);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isBackendOffline) {
        setIsBackendOffline(true);
        setErrorMsg('The PostgreSQL database is unreachable. Ensure PostgreSQL service is active on port 5432.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to retrieve dashboard data');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Fallback to local counts if stats object is not yet populated
  const totalJobs = stats?.totalJobsDiscovered ?? jobs.length;
  const relevantJobs = stats?.totalRelevantJobs ?? jobs.filter((j) => j.isRelevant || (j.matchScore != null && j.matchScore >= 50)).length;
  const readyToApply = stats?.totalApplicationsPending ?? jobs.filter((j) => j.status === 'READY_TO_APPLY').length;
  const appliedJobs = stats?.totalApplicationsSubmitted ?? jobs.filter((j) => j.status === 'APPLIED').length;
  const reviewRequired = stats?.reviewRequired ?? jobs.filter((j) => j.status === 'REVIEW_REQUIRED').length;
  const failedJobs = stats?.totalApplicationsFailed ?? jobs.filter(
    (j) => j.status === 'APPLICATION_FAILED' || j.status === 'APPLICATION_BLOCKED'
  ).length;
  const totalContacts = stats?.totalContacts ?? contacts.length;
  const totalCompanies = stats?.totalCompanies ?? 0;
  const emailsSent = stats?.emailsSent ?? 0;
  const whatsAppSent = stats?.whatsAppSent ?? 0;

  const recentJobs = jobs.slice(0, 6);

  return (
    <AppLayout
      title="Job Search & Application Dashboard"
      subtitle="Real-time metrics and collected listings from your native PostgreSQL database"
      onRefresh={fetchDashboardData}
      isRefreshing={isLoading}
    >
      <div className="space-y-8">
        {/* Error or Backend Offline Alert */}
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold">Database Disconnected</h4>
                <p className="text-xs opacity-90 mt-0.5">{errorMsg}</p>
                {isBackendOffline && (
                  <p className="text-xs font-mono bg-rose-100 dark:bg-rose-900/60 p-2 rounded-lg mt-2 text-rose-900 dark:text-rose-200">
                    Verify PostgreSQL: netstat -ano | findstr 5432
                  </p>
                )}
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchDashboardData}
              className="border-rose-300 dark:border-rose-700 hover:bg-rose-100 dark:hover:bg-rose-900/50"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              Retry
            </Button>
          </div>
        )}

        {/* Top Metric Cards Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#f8fafc] uppercase tracking-wider">
              Overview Statistics
            </h2>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {isLoading ? 'Syncing...' : `Authoritative PostgreSQL Data`}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <StatCard
              title="Discovered Jobs"
              value={isLoading ? '—' : totalJobs}
              icon={Briefcase}
              variant="default"
              subtitle="Total in database"
            />
            <StatCard
              title="Relevant Matches"
              value={isLoading ? '—' : relevantJobs}
              icon={Sparkles}
              variant="info"
              subtitle="Scored by AI"
            />
            <StatCard
              title="Ready to Apply"
              value={isLoading ? '—' : readyToApply}
              icon={Clock}
              variant="warning"
              subtitle="Awaiting submission"
            />
            <StatCard
              title="Applications Sent"
              value={isLoading ? '—' : appliedJobs}
              icon={CheckCircle}
              variant="success"
              subtitle="Successfully applied"
            />
            <StatCard
              title="Review Required"
              value={isLoading ? '—' : reviewRequired}
              icon={AlertTriangle}
              variant="warning"
              subtitle="Needs manual check"
            />
            <StatCard
              title="Failed / Blocked"
              value={isLoading ? '—' : failedJobs}
              icon={XCircle}
              variant="danger"
              subtitle="Application error"
            />
            <StatCard
              title="Recruiter Contacts"
              value={isLoading ? '—' : totalContacts}
              icon={Users}
              variant="default"
              subtitle="Total recruiters"
            />
            <StatCard
              title="Companies"
              value={isLoading ? '—' : totalCompanies}
              icon={Briefcase}
              variant="default"
              subtitle="Master directory"
            />
            <StatCard
              title="Emails Sent"
              value={isLoading ? '—' : emailsSent}
              icon={CheckCircle}
              variant="info"
              subtitle="Outreach emails"
            />
            <StatCard
              title="WhatsApp Sent"
              value={isLoading ? '—' : whatsAppSent}
              icon={CheckCircle}
              variant="success"
              subtitle="Outreach messages"
            />
            <StatCard
              title="Database Status"
              value={isBackendOffline ? 'Offline' : 'Connected'}
              icon={Cpu}
              variant={isBackendOffline ? 'danger' : 'success'}
              subtitle="PostgreSQL 5432"
            />
          </div>
        </section>

        {/* Quick Automation Triggers */}
        <section>
          <QuickActionCard onAutomationTriggered={fetchDashboardData} />
        </section>

        {/* Recently Discovered Jobs Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#f8fafc]">
                Recently Discovered Jobs
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Latest job postings collected by AutoBot scrapers
              </p>
            </div>
            <Link href="/jobs">
              <Button variant="ghost" size="sm" className="text-xs gap-1 text-[#60a5fa] hover:text-white">
                <span>View all jobs ({totalJobs})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <JobCardSkeleton />
              <JobCardSkeleton />
              <JobCardSkeleton />
            </div>
          ) : recentJobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentJobs.map((job) => (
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
            <EmptyState
              icon={Search}
              title="No Jobs Collected Yet"
              description="Start a LinkedIn or Naukri scrape using the automation controls above to collect your first batch of jobs."
              actionLabel="View Automation Runs"
              onAction={() => router.push('/automation')}
            />
          )}
        </section>
      </div>
    </AppLayout>
  );
}
