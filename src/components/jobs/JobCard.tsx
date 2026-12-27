'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Job } from '@/types/job';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import {
  formatRelativeTime,
  formatExperience,
  getJobStatusBadge,
  getScoreColor,
} from '@/lib/utils';
import {
  MapPin,
  Briefcase,
  DollarSign,
  Clock,
  Sparkles,
  ExternalLink,
  MessageCircle,
  Mail,
  Bot,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '../ui/Toast';
import { ApplyModal } from './ApplyModal';
import { WhatsAppModal } from './WhatsAppModal';
import { EmailModal } from './EmailModal';

interface JobCardProps {
  job: Job;
  onJobUpdated?: (updatedJob: Job) => void;
}

export function JobCard({ job, onJobUpdated }: JobCardProps) {
  const { success, error } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentJob, setCurrentJob] = useState<Job>(job);
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [isEmailOpen, setIsEmailOpen] = useState(false);

  const statusBadge = getJobStatusBadge(currentJob.status);
  const scoreColors = getScoreColor(currentJob.matchScore);

  const handleAnalyze = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsAnalyzing(true);
    try {
      const analyzed = await api.analyzeJob(currentJob.id);
      setCurrentJob(analyzed);
      success('AI Analysis Completed', `Match Score: ${analyzed.matchScore || 0}% • Status: ${analyzed.status}`);
      if (onJobUpdated) onJobUpdated(analyzed);
    } catch (err: unknown) {
      error('Analysis Failed', err instanceof Error ? err.message : 'Could not analyze job with AI');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplySuccess = (updatedJob: Job) => {
    setCurrentJob(updatedJob);
    if (onJobUpdated) onJobUpdated(updatedJob);
  };

  return (
    <>
      <Card className="hover:border-white/20 transition-all duration-200 border-white/10 flex flex-col justify-between">
        <div className="p-5 space-y-3.5">
          {/* Top Row: Platform & Status Badges */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="badge badge-gray">
                {currentJob.platform}
              </span>
              {currentJob.isEasyApply && (
                <span className="badge badge-purple">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Easy Apply
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {currentJob.matchScore != null && currentJob.matchScore > 0 && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${scoreColors.bg} ${scoreColors.text} ${scoreColors.border}`}
                >
                  {currentJob.matchScore}% Match
                </span>
              )}
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
              >
                {statusBadge.label}
              </span>
            </div>
          </div>

          {/* Job Title and Company */}
          <div>
            <Link
              href={`/jobs/${currentJob.id}`}
              prefetch={false}
              className="text-base font-semibold text-[#f8fafc] hover:text-[#3b82f6] transition-colors line-clamp-1"
            >
              {currentJob.title}
            </Link>
            <p className="text-xs text-[#94a3b8] font-medium mt-0.5">
              {currentJob.company?.name || 'Company Not Specified'}
            </p>
          </div>

          {/* Meta Details: Location, Experience, Salary */}
          <div className="grid grid-cols-2 gap-y-1.5 text-xs text-zinc-500 dark:text-zinc-400 pt-1">
            <div className="flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span className="truncate">{currentJob.location || 'Remote / Flexible'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span>{formatExperience(currentJob.experienceMin, currentJob.experienceMax)}</span>
            </div>
            {currentJob.salary && (
              <div className="flex items-center gap-1.5 col-span-2 truncate">
                <DollarSign className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="truncate">{currentJob.salary}</span>
              </div>
            )}
          </div>

          {/* Skills tags preview */}
          {currentJob.skills && currentJob.skills.split(',').map((s) => s.trim()).filter(Boolean).length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {currentJob.skills
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
                .slice(0, 3)
                .map((skill, i) => (
                  <span
                    key={i}
                    className="text-[11px] px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[#cbd5e1]"
                  >
                    {skill}
                  </span>
                ))}
              {currentJob.skills.split(',').map((s) => s.trim()).filter(Boolean).length > 3 && (
                <span className="text-[11px] text-[#94a3b8] self-center">
                  +{currentJob.skills.split(',').map((s) => s.trim()).filter(Boolean).length - 3} more
                </span>
              )}
            </div>
          )}

          {/* Discovered timestamp */}
          <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Discovered {formatRelativeTime(currentJob.discoveredAt)}
            </span>
            {currentJob.jobUrl && (
              <a
                href={currentJob.jobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#60a5fa] inline-flex items-center gap-0.5"
                title="Open original job posting"
              >
                <span>Job Link</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3 bg-[#0f172a]/60 border-t border-white/10 rounded-b-xl flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            {/* AI Analyze Action */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleAnalyze}
              isLoading={isAnalyzing}
              className="text-xs px-2.5 py-1"
              title="Analyze match using Ollama AI"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden sm:inline">AI Analyze</span>
            </Button>

            {/* Outreach buttons */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsWhatsAppOpen(true)}
              className="text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              title="WhatsApp Outreach"
            >
              <MessageCircle className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsEmailOpen(true)}
              className="text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
              title="Email Outreach"
            >
              <Mail className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center gap-1.5">
            <Link href={`/jobs/${currentJob.id}`} prefetch={false}>
              <Button variant="secondary" size="sm" className="text-xs px-3 py-1">
                Details
              </Button>
            </Link>

            {currentJob.status !== 'APPLIED' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsApplyOpen(true)}
                className="text-xs px-3 py-1 gap-1"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Apply</span>
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Modals */}
      <ApplyModal
        job={currentJob}
        isOpen={isApplyOpen}
        onClose={() => setIsApplyOpen(false)}
        onSuccess={handleApplySuccess}
      />
      <WhatsAppModal
        isOpen={isWhatsAppOpen}
        onClose={() => setIsWhatsAppOpen(false)}
        contactName="Recruiter"
        companyName={currentJob.company?.name || 'Company'}
        jobTitle={currentJob.title}
      />
      <EmailModal
        isOpen={isEmailOpen}
        onClose={() => setIsEmailOpen(false)}
        contactName="Hiring Team"
        companyName={currentJob.company?.name || 'Company'}
        jobTitle={currentJob.title}
      />
    </>
  );
}
