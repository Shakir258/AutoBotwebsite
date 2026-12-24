import { Job, Company, JobApplication } from '@/types/job';
import { Contact } from '@/types/contact';
import { Message, MessageTemplate } from '@/types/message';
import { SearchProfile } from '@/types/profile';

/**
 * Standard SQL SELECT clause for jobs with joined company details
 */
export const JOB_SELECT_FIELDS = `
  jobs.id,
  jobs.platform,
  jobs.platform_job_id,
  jobs.job_url,
  jobs.title,
  jobs.company_id,
  jobs.location,
  jobs.salary,
  jobs.experience_min,
  jobs.experience_max,
  jobs.employment_type,
  jobs.description,
  jobs.skills,
  jobs.is_easy_apply,
  jobs.is_relevant,
  jobs.match_score,
  jobs.ai_analysis,
  jobs.status,
  jobs.application_url,
  jobs.posted_at,
  jobs.discovered_at,
  jobs.created_at,
  jobs.updated_at,
  companies.name as company_name,
  companies.normalized_name as company_normalized_name,
  companies.website as company_website,
  companies.linkedin_url as company_linkedin_url,
  companies.location as company_location
`;

/**
 * Standard SQL SELECT clause for contacts with joined company details
 */
export const CONTACT_SELECT_FIELDS = `
  contacts.id,
  contacts.company_id,
  contacts.name,
  contacts.designation,
  contacts.email,
  contacts.normalized_email,
  contacts.phone,
  contacts.normalized_phone,
  contacts.linkedin_url,
  contacts.source,
  contacts.verification_status,
  contacts.do_not_contact,
  contacts.opt_out_reason,
  contacts.contact_count,
  contacts.last_contacted_at,
  contacts.email_sent,
  contacts.email_sent_at,
  contacts.whatsapp_sent,
  contacts.whatsapp_sent_at,
  contacts.created_at,
  contacts.updated_at,
  companies.name as company_name,
  companies.normalized_name as company_normalized_name,
  companies.website as company_website,
  companies.linkedin_url as company_linkedin_url,
  companies.location as company_location
`;

/**
 * Map raw SQL database row to Job interface
 */
export function mapJobRow(row: any): Job {
  return {
    id: Number(row.id),
    platform: row.platform || 'LINKEDIN',
    platformJobId: row.platform_job_id || '',
    jobUrl: row.job_url || '',
    title: row.title || '',
    company: row.company_id || row.company_name ? {
      id: row.company_id ? Number(row.company_id) : 0,
      name: row.company_name || 'Company',
      normalizedName: row.company_normalized_name || '',
      website: row.company_website || null,
      linkedinUrl: row.company_linkedin_url || null,
      location: row.company_location || null,
    } : null,
    location: row.location || null,
    experienceMin: row.experience_min != null ? Number(row.experience_min) : null,
    experienceMax: row.experience_max != null ? Number(row.experience_max) : null,
    employmentType: row.employment_type || null,
    salary: row.salary || null,
    description: row.description || null,
    skills: row.skills || null,
    postedAt: row.posted_at ? new Date(row.posted_at).toISOString() : null,
    discoveredAt: row.discovered_at ? new Date(row.discovered_at).toISOString() : undefined,
    applicationUrl: row.application_url || null,
    isEasyApply: Boolean(row.is_easy_apply),
    isRelevant: Boolean(row.is_relevant),
    matchScore: row.match_score != null ? Number(row.match_score) : 0,
    aiAnalysis: row.ai_analysis || null,
    status: row.status || 'DISCOVERED',
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
  };
}

/**
 * Map raw SQL database row to Contact interface
 */
export function mapContactRow(row: any): Contact {
  return {
    id: Number(row.id),
    company: row.company_id || row.company_name ? {
      id: row.company_id ? Number(row.company_id) : 0,
      name: row.company_name || 'Company',
      normalizedName: row.company_normalized_name || '',
      website: row.company_website || null,
      linkedinUrl: row.company_linkedin_url || null,
      location: row.company_location || null,
    } : null,
    name: row.name || '',
    designation: row.designation || null,
    email: row.email || null,
    normalizedEmail: row.normalized_email || null,
    phone: row.phone || null,
    normalizedPhone: row.normalized_phone || null,
    linkedinUrl: row.linkedin_url || null,
    source: row.source || null,
    verificationStatus: row.verification_status || 'VERIFIED',
    doNotContact: Boolean(row.do_not_contact),
    optOutReason: row.opt_out_reason || null,
    contactCount: row.contact_count != null ? Number(row.contact_count) : 0,
    lastContactedAt: row.last_contacted_at ? new Date(row.last_contacted_at).toISOString() : null,
    emailSent: Boolean(row.email_sent),
    emailSentAt: row.email_sent_at ? new Date(row.email_sent_at).toISOString() : null,
    whatsappSent: Boolean(row.whatsapp_sent),
    whatsappSentAt: row.whatsapp_sent_at ? new Date(row.whatsapp_sent_at).toISOString() : null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
  };
}

/**
 * Map raw SQL database row to JobApplication interface
 */
export function mapJobApplicationRow(row: any): JobApplication {
  return {
    id: Number(row.app_id || row.id),
    job: mapJobRow(row),
    status: row.app_status || row.status || 'APPLIED',
    appliedAt: row.applied_at ? new Date(row.applied_at).toISOString() : null,
    resumeVersion: row.resume_version || null,
    applicationUrl: row.app_application_url || row.application_url || null,
    errorMessage: row.error_message || null,
    automationRunId: row.automation_run_id ? Number(row.automation_run_id) : null,
    createdAt: row.app_created_at ? new Date(row.app_created_at).toISOString() : undefined,
    updatedAt: row.app_updated_at ? new Date(row.app_updated_at).toISOString() : undefined,
  };
}

/**
 * Map raw SQL database row to Message interface
 */
export function mapMessageRow(row: any): Message {
  return {
    id: Number(row.message_id || row.id),
    contact: mapContactRow(row),
    job: row.job_id ? mapJobRow(row) : null,
    channel: row.channel || 'EMAIL',
    subject: row.subject || null,
    messageBody: row.message_body || '',
    scheduledAt: row.scheduled_at ? new Date(row.scheduled_at).toISOString() : null,
    sentAt: row.sent_at ? new Date(row.sent_at).toISOString() : null,
    status: row.message_status || row.status || 'DRAFT',
    providerMessageId: row.provider_message_id || null,
    errorMessage: row.error_message || null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
  };
}

/**
 * Map raw SQL database row to SearchProfile interface
 */
export function mapSearchProfileRow(row: any): SearchProfile {
  return {
    id: Number(row.id),
    name: row.name || '',
    jobTitles: row.job_titles || null,
    requiredSkills: row.required_skills || null,
    optionalSkills: row.optional_skills || null,
    locations: row.locations || null,
    minExperienceYears: row.min_experience_years != null ? Number(row.min_experience_years) : null,
    maxExperienceYears: row.max_experience_years != null ? Number(row.max_experience_years) : null,
    platforms: row.platforms || null,
    searchIntervalMinutes: row.search_interval_minutes != null ? Number(row.search_interval_minutes) : 30,
    maxJobsPerExecution: row.max_jobs_per_execution != null ? Number(row.max_jobs_per_execution) : 30,
    active: Boolean(row.active),
    lastRunAt: row.last_run_at ? new Date(row.last_run_at).toISOString() : null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
  };
}

/**
 * Map raw SQL database row to MessageTemplate interface
 */
export function mapTemplateRow(row: any): MessageTemplate {
  return {
    id: Number(row.id),
    name: row.name || '',
    channel: (row.channel || 'EMAIL') as 'EMAIL' | 'WHATSAPP',
    subject: row.subject || null,
    body: row.body || '',
    isDefault: Boolean(row.is_default),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
  };
}

