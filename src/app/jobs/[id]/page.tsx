'use client';

import React, { useState, useEffect, useCallback, use } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApplyModal } from '@/components/jobs/ApplyModal';
import { WhatsAppModal } from '@/components/jobs/WhatsAppModal';
import { EmailModal } from '@/components/jobs/EmailModal';
import { api, ApiError } from '@/lib/api';
import { Job } from '@/types/job';
import {
  formatDate,
  formatExperience,
  getJobStatusBadge,
  getScoreColor,
} from '@/lib/utils';
import {
  ArrowLeft,
  Building,
  MapPin,
  Briefcase,
  DollarSign,
  Calendar,
  ExternalLink,
  Sparkles,
  Bot,
  MessageCircle,
  Mail,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export default function JobDetailPage() {
  const params = useParams();
  const jobId = Number(params?.id);
  const router = useRouter();
  const { success, error } = useToast();

  const [job, setJob] = useState<Job | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modals
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [isEmailOpen, setIsEmailOpen] = useState(false);

  const fetchJob = useCallback(async () => {
    if (isNaN(jobId)) {
      setErrorMsg('Invalid Job ID');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.getJobById(jobId);
      setJob(data);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isBackendOffline) {
        setErrorMsg('The PostgreSQL database is offline. Please ensure PostgreSQL is running on port 5432.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Job not found');
      }
    } finally {
      setIsLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    fetchJob();
  }, [fetchJob]);

  const handleAIAnalyze = async () => {
    if (!job) return;
    setIsAnalyzing(true);
    try {
      const updated = await api.analyzeJob(job.id);
      setJob(updated);
      success(
        'AI Relevance Analyzed',
        `Score: ${updated.matchScore || 0}% • Status: ${updated.status}`
      );
    } catch (err: unknown) {
      error('AI Analysis Failed', err instanceof Error ? err.message : 'Failed to analyze job');
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (isLoading) {
    return (
      <AppLayout title="Job Details">
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </AppLayout>
    );
  }

  if (errorMsg || !job) {
    return (
      <AppLayout title="Job Not Found">
        <div className="p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-lg font-semibold">{errorMsg || 'Job record not found'}</h2>
          <Button variant="outline" onClick={() => router.push('/jobs')}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back to Jobs
          </Button>
        </div>
      </AppLayout>
    );
  }

  const statusBadge = getJobStatusBadge(job.status);
  const scoreColors = getScoreColor(job.matchScore);

  return (
    <AppLayout
      title={job.title}
      subtitle={`${job.company?.name || 'Company'} • Discovered on ${job.platform}`}
      onRefresh={fetchJob}
    >
      <div className="space-y-6 max-w-5xl">
        {/* Back navigation */}
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94a3b8] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Jobs List</span>
        </Link>

        {/* Hero Header Card */}
        <div className="p-4 sm:p-6 rounded-2xl bg-[#1e293b]/70 backdrop-blur-md border border-white/10 shadow-md space-y-4 min-w-0 max-w-full overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className="badge badge-gray">
                  {job.platform}
                </span>
                <span
                  className={`px-3 py-0.5 rounded-full text-xs font-semibold border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
                >
                  {statusBadge.label}
                </span>
                {job.isEasyApply && (
                  <span className="badge badge-purple">
                    Easy Apply
                  </span>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-bold text-[#f8fafc]">
                {job.title}
              </h1>

              <p className="text-sm text-[#94a3b8] font-medium">
                {job.company?.name || 'Company Not Specified'}
              </p>
            </div>

            {/* Match Score Display */}
            <div className="flex items-center gap-3">
              <div
                className={`p-3 rounded-2xl border text-center min-w-[90px] ${scoreColors.bg} ${scoreColors.border}`}
              >
                <span className={`block text-2xl font-extrabold ${scoreColors.text}`}>
                  {job.matchScore ?? 0}%
                </span>
                <span className="text-[10px] uppercase font-semibold text-[#94a3b8] tracking-wider">
                  AI Match
                </span>
              </div>
            </div>
          </div>

          {/* Key Specifications Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/10 text-xs">
            <div>
              <span className="text-[#94a3b8] block mb-0.5">Location</span>
              <span className="font-semibold text-[#f8fafc] flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#64748b]" />
                {job.location || 'Remote / Flexible'}
              </span>
            </div>

            <div>
              <span className="text-[#94a3b8] block mb-0.5">Experience</span>
              <span className="font-semibold text-[#f8fafc] flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5 text-[#64748b]" />
                {formatExperience(job.experienceMin, job.experienceMax)}
              </span>
            </div>

            <div>
              <span className="text-[#94a3b8] block mb-0.5">Salary</span>
              <span className="font-semibold text-[#f8fafc] flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-[#64748b]" />
                {job.salary || 'Not Disclosed'}
              </span>
            </div>

            <div>
              <span className="text-[#94a3b8] block mb-0.5">Discovered</span>
              <span className="font-semibold text-[#f8fafc] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#64748b]" />
                {formatDate(job.discoveredAt)}
              </span>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              {job.jobUrl && (
                <a
                  href={job.jobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex"
                >
                  <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Original Job Posting</span>
                  </Button>
                </a>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={handleAIAnalyze}
                isLoading={isAnalyzing}
                className="gap-1.5 text-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#60a5fa]" />
                <span>Re-Analyze with AI</span>
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsWhatsAppOpen(true)}
                className="gap-1.5 text-xs text-emerald-400"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Recruiter</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEmailOpen(true)}
                className="gap-1.5 text-xs text-blue-400"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email Recruiter</span>
              </Button>

              {job.status !== 'APPLIED' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIsApplyOpen(true)}
                  className="gap-1.5 text-xs"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Mark as Applied</span>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* AI Relevance Analysis Box */}
        {job.aiAnalysis && (
          <Card className="p-5 border-[#3b82f6]/30 bg-[#3b82f6]/10">
            <div className="flex items-center gap-2 mb-2 text-[#60a5fa] font-semibold text-sm">
              <Sparkles className="w-4 h-4 text-[#60a5fa]" />
              <span>Ollama AI Relevance Breakdown</span>
            </div>
            <p className="text-xs text-[#cbd5e1] whitespace-pre-line leading-relaxed">
              {job.aiAnalysis}
            </p>
          </Card>
        )}

        {/* Matching Skills */}
        {job.skills && (
          <Card className="p-5 border-white/10">
            <h3 className="text-sm font-semibold text-[#f8fafc] mb-3">
              Identified Skills &amp; Keywords
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {job.skills.split(',').map((skill, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-white/5 text-[#cbd5e1] border border-white/10"
                >
                  {skill.trim()}
                </span>
              ))}
            </div>
          </Card>
        )}

        {/* Job Description */}
        <Card className="p-6 border-white/10">
          <h3 className="text-sm font-semibold text-[#f8fafc] mb-4 pb-2 border-b border-white/10">
            Full Job Description
          </h3>
          <div className="text-xs text-[#cbd5e1] leading-relaxed whitespace-pre-line break-words">
            {job.description || 'No detailed description was recorded during scraping.'}
          </div>
        </Card>
      </div>

      {/* Modals */}
      <ApplyModal
        job={job}
        isOpen={isApplyOpen}
        onClose={() => setIsApplyOpen(false)}
        onSuccess={(updated) => setJob(updated)}
      />

      <WhatsAppModal
        isOpen={isWhatsAppOpen}
        onClose={() => setIsWhatsAppOpen(false)}
        contactName="Recruiter"
        companyName={job.company?.name || 'Company'}
        jobTitle={job.title}
      />

      <EmailModal
        isOpen={isEmailOpen}
        onClose={() => setIsEmailOpen(false)}
        contactName="Hiring Team"
        companyName={job.company?.name || 'Company'}
        jobTitle={job.title}
      />
    </AppLayout>
  );
}
