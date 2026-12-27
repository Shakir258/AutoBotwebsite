import { JobStatus } from '@/types/job';
import { MessageStatus } from '@/types/message';
import { AutomationRunStatus } from '@/types/automation';

/**
 * Combine multiple class names, filtering out falsy values
 */
export function cn(...inputs: (string | boolean | undefined | null)[]): string {
  return inputs.filter(Boolean).join(' ');
}

/**
 * Format date string into a user-friendly format
 */
export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(d);
  } catch {
    return dateStr;
  }
}

/**
 * Format relative time (e.g. "2 hours ago", "yesterday")
 */
export function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);

    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
    return formatDate(dateStr);
  } catch {
    return dateStr;
  }
}

/**
 * Format min-max experience in years
 */
export function formatExperience(min?: number | null, max?: number | null): string {
  if (min != null && max != null) {
    if (min === max) return `${min} yrs`;
    return `${min} - ${max} yrs`;
  }
  if (min != null) return `${min}+ yrs`;
  if (max != null) return `Up to ${max} yrs`;
  return 'Not specified';
}

/**
 * Get visual styling and label for JobStatus
 */
export function getJobStatusBadge(status?: JobStatus | string): {
  label: string;
  bg: string;
  text: string;
  border: string;
} {
  switch (status) {
    case 'APPLIED':
      return {
        label: 'Applied',
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-700 dark:text-emerald-400',
        border: 'border-emerald-500/20',
      };
    case 'APPLYING':
      return {
        label: 'Applying...',
        bg: 'bg-blue-500/10',
        text: 'text-blue-700 dark:text-blue-400',
        border: 'border-blue-500/20',
      };
    case 'READY_TO_APPLY':
      return {
        label: 'Ready to Apply',
        bg: 'bg-cyan-500/10',
        text: 'text-cyan-700 dark:text-cyan-400',
        border: 'border-cyan-500/20',
      };
    case 'RELEVANT':
      return {
        label: 'Relevant',
        bg: 'bg-indigo-500/10',
        text: 'text-indigo-700 dark:text-indigo-400',
        border: 'border-indigo-500/20',
      };
    case 'REVIEW_REQUIRED':
      return {
        label: 'Review Required',
        bg: 'bg-amber-500/10',
        text: 'text-amber-700 dark:text-amber-400',
        border: 'border-amber-500/20',
      };
    case 'APPLICATION_FAILED':
    case 'APPLICATION_BLOCKED':
      return {
        label: status === 'APPLICATION_BLOCKED' ? 'Blocked' : 'Failed',
        bg: 'bg-rose-500/10',
        text: 'text-rose-700 dark:text-rose-400',
        border: 'border-rose-500/20',
      };
    case 'SKIPPED':
      return {
        label: 'Skipped',
        bg: 'bg-zinc-500/10',
        text: 'text-zinc-600 dark:text-zinc-400',
        border: 'border-zinc-500/20',
      };
    case 'DISCOVERED':
    default:
      return {
        label: 'Discovered',
        bg: 'bg-zinc-500/10',
        text: 'text-zinc-700 dark:text-zinc-300',
        border: 'border-zinc-500/20',
      };
  }
}

/**
 * Get visual styling and label for MessageStatus
 */
export function getMessageStatusBadge(status?: MessageStatus | string): {
  label: string;
  bg: string;
  text: string;
  border: string;
} {
  switch (status) {
    case 'SENT':
      return {
        label: 'Sent',
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-700 dark:text-emerald-400',
        border: 'border-emerald-500/20',
      };
    case 'SCHEDULED':
      return {
        label: 'Scheduled',
        bg: 'bg-blue-500/10',
        text: 'text-blue-700 dark:text-blue-400',
        border: 'border-blue-500/20',
      };
    case 'PROCESSING':
      return {
        label: 'Processing',
        bg: 'bg-cyan-500/10',
        text: 'text-cyan-700 dark:text-cyan-400',
        border: 'border-cyan-500/20',
      };
    case 'FAILED':
      return {
        label: 'Failed',
        bg: 'bg-rose-500/10',
        text: 'text-rose-700 dark:text-rose-400',
        border: 'border-rose-500/20',
      };
    case 'CANCELLED':
      return {
        label: 'Cancelled',
        bg: 'bg-zinc-500/10',
        text: 'text-zinc-500 dark:text-zinc-400',
        border: 'border-zinc-500/20',
      };
    case 'SKIPPED_DUPLICATE':
      return {
        label: 'Duplicate Skipped',
        bg: 'bg-amber-500/10',
        text: 'text-amber-700 dark:text-amber-400',
        border: 'border-amber-500/20',
      };
    case 'DRAFT':
    default:
      return {
        label: 'Draft',
        bg: 'bg-zinc-500/10',
        text: 'text-zinc-700 dark:text-zinc-300',
        border: 'border-zinc-500/20',
      };
  }
}

/**
 * Get visual styling for AutomationRunStatus
 */
export function getAutomationStatusBadge(status?: AutomationRunStatus | string): {
  label: string;
  bg: string;
  text: string;
  border: string;
} {
  switch (status) {
    case 'COMPLETED':
      return {
        label: 'Completed',
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-700 dark:text-emerald-400',
        border: 'border-emerald-500/20',
      };
    case 'RUNNING':
      return {
        label: 'Running',
        bg: 'bg-blue-500/10',
        text: 'text-blue-700 dark:text-blue-400',
        border: 'border-blue-500/20',
      };
    case 'FAILED':
      return {
        label: 'Failed',
        bg: 'bg-rose-500/10',
        text: 'text-rose-700 dark:text-rose-400',
        border: 'border-rose-500/20',
      };
    case 'PAUSED':
      return {
        label: 'Paused',
        bg: 'bg-amber-500/10',
        text: 'text-amber-700 dark:text-amber-400',
        border: 'border-amber-500/20',
      };
    case 'CANCELLED':
    default:
      return {
        label: 'Cancelled',
        bg: 'bg-zinc-500/10',
        text: 'text-zinc-500 dark:text-zinc-400',
        border: 'border-zinc-500/20',
      };
  }
}

/**
 * Clean phone number and generate standard tel: dialer URI
 */
export function buildTelLink(phone?: string | null): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  if (!trimmed || trimmed === '-') return null;
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;
  return `tel:${hasPlus ? '+' : ''}${digits}`;
}

/**
 * Normalize a phone number to WhatsApp wa.me digits (single source of truth).
 * Uses NEXT_PUBLIC_DEFAULT_COUNTRY_CODE when set, defaulting to '91' (India).
 */
export function formatWhatsAppDigits(
  phone?: string | null,
  defaultCountryCode = process.env.NEXT_PUBLIC_DEFAULT_COUNTRY_CODE || '91'
): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  if (!trimmed || trimmed === '-') return null;

  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;

  if (hasPlus) {
    return digits.length >= 8 && digits.length <= 15 ? digits : null;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `${defaultCountryCode}${digits.slice(1)}`;
  }
  if (digits.length === 10) {
    return `${defaultCountryCode}${digits}`;
  }
  if (digits.length >= 11 && digits.length <= 15) {
    return digits;
  }
  return null;
}

/**
 * Clean phone number and generate official WhatsApp click-to-chat URL
 */
export function buildWhatsAppLink(phone: string, text?: string): string {
  const cleanPhone = formatWhatsAppDigits(phone);
  if (!cleanPhone) return '';
  const encodedText = text ? encodeURIComponent(text) : '';
  return `https://wa.me/${cleanPhone}${encodedText ? `?text=${encodedText}` : ''}`;
}

/**
 * Generate standard mailto: link
 */
export function buildMailtoLink(email: string, subject?: string, body?: string): string {
  const params: string[] = [];
  if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
  if (body) params.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${email.trim()}${params.length ? `?${params.join('&')}` : ''}`;
}

/**
 * Get match score color class
 */
export function getScoreColor(score?: number | null): {
  text: string;
  bg: string;
  border: string;
} {
  if (score == null) return { text: 'text-zinc-500', bg: 'bg-zinc-100 dark:bg-zinc-800', border: 'border-zinc-200 dark:border-zinc-700' };
  if (score >= 80) return { text: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' };
  if (score >= 60) return { text: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' };
  if (score >= 40) return { text: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' };
  return { text: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20' };
}

export interface TemplateTagContext {
  contactName?: string;
  companyName?: string;
  jobTitle?: string;
  candidateName?: string;
  candidateSkills?: string;
  totalExperience?: string;
  resumeLink?: string;
  candidatePhone?: string;
  candidateEmail?: string;
  linkedinUrl?: string;
  currentRole?: string;
}

/**
 * Replace both ${{TAG}} and {{tag}} style placeholders in outreach templates
 */
export function substituteTemplateTags(text: string, ctx: TemplateTagContext): string {
  const {
    contactName = 'Hiring Team',
    companyName = 'your company',
    jobTitle = 'Open Position',
    candidateName = 'Candidate',
    candidateSkills = 'Full-Stack Development, React, Next.js, Java, Spring Boot',
    totalExperience = '4+',
    resumeLink = 'https://drive.google.com/resume',
    candidatePhone = '',
    candidateEmail = '',
    linkedinUrl = '',
    currentRole = 'Software Developer',
  } = ctx;

  return text
    .replace(/\$\{\{?RECRUITER_NAME\}?\}|\{\{contactName\}\}/gi, contactName)
    .replace(/\$\{\{?COMPANY_NAME\}?\}|\{\{companyName\}\}/gi, companyName)
    .replace(/\$\{\{?JOB_TITLE\}?\}|\{\{jobTitle\}\}/gi, jobTitle)
    .replace(/\$\{\{?CANDIDATE_NAME\}?\}|\{\{candidateName\}\}/gi, candidateName)
    .replace(/\$\{\{?CANDIDATE_SKILLS\}?\}|\{\{matchingSkills\}\}/gi, candidateSkills)
    .replace(/\$\{\{?TOTAL_EXPERIENCE\}?\}|\{\{experienceYears\}\}/gi, totalExperience)
    .replace(/\$\{\{?RESUME_LINK\}?\}|\{\{portfolioUrl\}\}/gi, resumeLink)
    .replace(/\$\{\{?CANDIDATE_PHONE\}?\}/gi, candidatePhone)
    .replace(/\$\{\{?CANDIDATE_EMAIL\}?\}/gi, candidateEmail)
    .replace(/\$\{\{?LINKEDIN_URL\}?\}/gi, linkedinUrl)
    .replace(/\$\{\{?CURRENT_ROLE\}?\}/gi, currentRole);
}
