export type AutomationRunType =
  | 'LINKEDIN_JOB_SCRAPE'
  | 'NAUKRI_JOB_SCRAPE'
  | 'JOB_ANALYSIS'
  | 'CONTACT_DISCOVERY'
  | 'AUTO_APPLY'
  | 'EMAIL_CAMPAIGN'
  | 'WHATSAPP_CAMPAIGN';

export type AutomationRunStatus =
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'PAUSED';

export interface AutomationRun {
  id: number;
  type: AutomationRunType;
  platform?: string | null;
  startedAt?: string;
  finishedAt?: string | null;
  status: AutomationRunStatus;
  itemsProcessed?: number;
  itemsCreated?: number;
  itemsSkipped?: number;
  itemsFailed?: number;
  errorMessage?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AutomationTriggerResponse {
  status: 'SUCCESS' | 'FAILED' | string;
  discovered?: number;
  saved?: number;
  message?: string;
}
