import { z } from 'zod';

export const JobStatusEnum = z.enum([
  'DISCOVERED',
  'RELEVANT',
  'REVIEW_REQUIRED',
  'READY_TO_APPLY',
  'APPLYING',
  'APPLIED',
  'APPLICATION_FAILED',
  'APPLICATION_BLOCKED',
  'SKIPPED',
]);

export const JobCreateSchema = z.object({
  platform: z.string().min(1, 'Platform is required'),
  platformJobId: z.string().min(1, 'Platform Job ID is required'),
  jobUrl: z.string().url('Valid Job URL is required'),
  title: z.string().min(1, 'Title is required'),
  companyName: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  salary: z.string().optional().nullable(),
  employmentType: z.string().optional().nullable(),
  experienceMin: z.number().int().nonnegative().optional().nullable(),
  experienceMax: z.number().int().nonnegative().optional().nullable(),
  description: z.string().optional().nullable(),
  skills: z.string().optional().nullable(),
  isEasyApply: z.boolean().optional().default(false),
  isRelevant: z.boolean().optional().default(false),
  matchScore: z.number().int().min(0).max(100).optional().default(0),
  aiAnalysis: z.string().optional().nullable(),
  status: JobStatusEnum.optional().default('DISCOVERED'),
  postedAt: z.string().optional().nullable(),
});

export const BulkJobSyncSchema = z.object({
  jobs: z.array(JobCreateSchema).min(1, 'At least one job required in sync payload'),
});

export const JobUpdateStatusSchema = z.object({
  status: JobStatusEnum,
});

export const MarkAppliedSchema = z.object({
  notes: z.string().optional().nullable(),
  resumeVersion: z.string().optional().nullable(),
});

export const ContactStatusUpdateSchema = z.object({
  channel: z.enum(['EMAIL', 'WHATSAPP']),
  sent: z.boolean().default(true),
  notes: z.string().optional().nullable(),
});

export const MessageScheduleSchema = z.object({
  contactId: z.number().int().positive(),
  jobId: z.number().int().positive().optional().nullable(),
  channel: z.enum(['EMAIL', 'WHATSAPP']).default('EMAIL'),
  subject: z.string().optional().nullable(),
  messageBody: z.string().min(1, 'Message body is required'),
  scheduledAt: z.string().optional().nullable(),
});

export const SearchProfileSchema = z.object({
  name: z.string().min(1, 'Profile name required'),
  jobTitles: z.string().optional().nullable(),
  requiredSkills: z.string().optional().nullable(),
  optionalSkills: z.string().optional().nullable(),
  locations: z.string().optional().nullable(),
  minExperienceYears: z.number().int().nonnegative().optional().nullable(),
  maxExperienceYears: z.number().int().nonnegative().optional().nullable(),
  platforms: z.string().optional().nullable(),
  searchIntervalMinutes: z.number().int().positive().optional().default(30),
  maxJobsPerExecution: z.number().int().positive().optional().default(30),
  active: z.boolean().optional().default(true),
});
