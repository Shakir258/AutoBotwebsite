'use client';

import React, { useState } from 'react';
import { Job, JobApplication } from '@/types/job';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { api } from '@/lib/api';
import { useToast } from '../ui/Toast';
import { Bot, CheckCircle2, ExternalLink, ShieldAlert } from 'lucide-react';
import { getJobStatusBadge } from '@/lib/utils';

interface ApplyModalProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (updatedJob: Job, application: JobApplication) => void;
}

export function ApplyModal({ job, isOpen, onClose, onSuccess }: ApplyModalProps) {
  const { success, error } = useToast();
  const [isApplying, setIsApplying] = useState(false);
  const [resultApplication, setResultApplication] = useState<JobApplication | null>(null);

  if (!job) return null;

  const handleApply = async () => {
    setIsApplying(true);
    try {
      const application = await api.applyToJob(job.id);
      setResultApplication(application);

      const updatedJob: Job = {
        ...job,
        status: application.status,
      };

      if (application.status === 'APPLIED') {
        success('Application Submitted!', `Successfully applied to ${job.title} at ${job.company?.name || 'company'}.`);
      } else if (application.status === 'REVIEW_REQUIRED') {
        success('Review Required', 'Job requires manual form step or captcha confirmation.');
      } else {
        error('Application Status: ' + application.status, application.errorMessage || 'Browser automation completed with warnings.');
      }

      if (onSuccess) onSuccess(updatedJob, application);
    } catch (err: unknown) {
      error('Failed to Apply', err instanceof Error ? err.message : 'Backend application process failed.');
    } finally {
      setIsApplying(false);
    }
  };

  const statusBadge = getJobStatusBadge(resultApplication ? resultApplication.status : job.status);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Job Application Submission"
      description="Execute automated browser submission via AutoBot Playwright engine"
      footer={
        resultApplication ? (
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button variant="outline" onClick={onClose} disabled={isApplying}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleApply} isLoading={isApplying}>
              <Bot className="w-4 h-4 mr-1.5" />
              Confirm & Apply Now
            </Button>
          </>
        )
      }
    >
      <div className="space-y-4">
        {/* Job summary card */}
        <div className="p-4 rounded-xl bg-[#0f172a]/70 border border-white/10">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="font-semibold text-sm text-[#f8fafc]">{job.title}</h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {job.company?.name || 'Company'} • {job.location || 'Location not specified'}
              </p>
            </div>
            <span
              className={`inline-flex items-center text-xs px-2.5 py-0.5 rounded-full font-medium border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
            >
              {statusBadge.label}
            </span>
          </div>

          <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Platform: <strong className="text-zinc-700 dark:text-zinc-300">{job.platform}</strong></span>
            {job.jobUrl && (
              <a
                href={job.jobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#60a5fa] hover:underline inline-flex items-center gap-1"
              >
                <span>View Job Page</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Status result after apply */}
        {resultApplication ? (
          <div
            className={`p-4 rounded-xl border ${
              resultApplication.status === 'APPLIED'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
                : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100'
            }`}
          >
            <div className="flex items-start gap-3">
              {resultApplication.status === 'APPLIED' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              )}
              <div>
                <h5 className="text-sm font-semibold">
                  Status: {resultApplication.status}
                </h5>
                <p className="text-xs mt-1 opacity-90">
                  {resultApplication.errorMessage ||
                    'Application record was saved in PostgreSQL database.'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-xs text-zinc-500 dark:text-zinc-400 space-y-2">
            <p>
              When you confirm, AutoBot will:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Launch Playwright browser context using configured candidate profile.</li>
              <li>Upload default active resume version to the job portal.</li>
              <li>Record application status in PostgreSQL and synchronize dashboard metrics.</li>
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}
