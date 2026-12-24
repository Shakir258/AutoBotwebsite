export type JobStatus =
  | 'DISCOVERED'
  | 'RELEVANT'
  | 'REVIEW_REQUIRED'
  | 'READY_TO_APPLY'
  | 'APPLYING'
  | 'APPLIED'
  | 'APPLICATION_FAILED'
  | 'APPLICATION_BLOCKED'
  | 'SKIPPED';

export type JobPlatform = 'LINKEDIN' | 'NAUKRI' | string;

export interface Company {
  id: number;
  name: string;
  normalizedName: string;
  website?: string | null;
  linkedinUrl?: string | null;
  location?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Job {
  id: number;
  platform: JobPlatform;
  platformJobId: string;
  jobUrl: string;
  title: string;
  company?: Company | null;
  location?: string | null;
  experienceMin?: number | null;
  experienceMax?: number | null;
  employmentType?: string | null;
  salary?: string | null;
  description?: string | null;
  skills?: string | null;
  postedAt?: string | null;
  discoveredAt?: string;
  applicationUrl?: string | null;
  isEasyApply?: boolean;
  isRelevant?: boolean;
  matchScore?: number;
  aiAnalysis?: string | null;
  status: JobStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface JobApplication {
  id: number;
  job: Job;
  status: JobStatus;
  appliedAt?: string | null;
  resumeVersion?: string | null;
  applicationUrl?: string | null;
  errorMessage?: string | null;
  automationRunId?: number | null;
  createdAt?: string;
  updatedAt?: string;
}
