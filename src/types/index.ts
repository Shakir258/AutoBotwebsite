export * from './job';
export * from './contact';
export * from './message';
export * from './automation';
export * from './profile';

export interface DashboardStats {
  totalJobsDiscovered: number;
  totalRelevantJobs: number;
  totalApplicationsSubmitted: number;
  totalApplicationsPending: number;
  totalApplicationsFailed: number;
  totalCompanies: number;
  totalContacts: number;
  emailsScheduled: number;
  emailsSent: number;
  whatsAppScheduled: number;
  whatsAppSent: number;
  duplicatesPrevented: number;
  failedMessages: number;
}
