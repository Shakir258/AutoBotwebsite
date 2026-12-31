import { Job, JobApplication } from '@/types/job';
import { Contact } from '@/types/contact';
import { Message, MessageTemplate } from '@/types/message';
import { SearchProfile } from '@/types/profile';
import { DashboardStats } from '@/types/index';
import { AutomationTriggerResponse } from '@/types/automation';

// Native Next.js API route base
const API_BASE = '/api';

export class ApiError extends Error {
  status: number;
  isBackendOffline: boolean;

  constructor(message: string, status = 500, isBackendOffline = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isBackendOffline = isBackendOffline;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const cleanPath = path.replace(/^\/?(api\/)?/, '');
  const url = `${API_BASE}/${cleanPath}`;
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });

    if (res.status === 401 && typeof window !== 'undefined') {
      const p = window.location.pathname;
      if (p !== '/login' && p !== '/register') {
        window.location.href = `/login?next=${encodeURIComponent(p)}`;
      }
      throw new ApiError('Unauthorized. Please sign in.', 401);
    }

    if (res.status === 503) {
      const errData = await res.json().catch(() => ({}));
      throw new ApiError(
        errData.error || errData.message || 'PostgreSQL database is currently disconnected.',
        503,
        true
      );
    }

    if (!res.ok) {
      let errMsg = `API request failed with status ${res.status}`;
      try {
        const errJson = await res.json();
        errMsg = errJson.error || errJson.message || errMsg;
      } catch {
        const text = await res.text();
        if (text) errMsg = text.slice(0, 150);
      }
      throw new ApiError(errMsg, res.status);
    }

    const text = await res.text();
    if (!text) return {} as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      return text as unknown as T;
    }
  } catch (err: unknown) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      err instanceof Error ? err.message : 'Network communication error',
      500,
      false
    );
  }
}

export const api = {
  // Dashboard & Analytics
  async getDashboardStats(): Promise<DashboardStats> {
    return request<DashboardStats>('dashboard/stats');
  },

  // Jobs
  async getJobs(page = 0, size = 30, search = '', platform = '', status = ''): Promise<Job[]> {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(size),
    });
    if (search) params.append('search', search);
    if (platform && platform !== 'ALL') params.append('platform', platform);
    if (status && status !== 'ALL') params.append('status', status);

    return request<Job[]>(`jobs?${params.toString()}`);
  },

  async getJobById(id: number): Promise<Job> {
    return request<Job>(`jobs/${id}`);
  },

  async updateJobStatus(id: number, status: string): Promise<Job> {
    return request<Job>(`jobs/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async analyzeJob(id: number): Promise<Job> {
    return request<Job>(`jobs/${id}/analyze`, { method: 'POST' });
  },

  async applyToJob(id: number, notes?: string, resumeVersion?: string): Promise<JobApplication> {
    return request<JobApplication>(`jobs/${id}/apply`, {
      method: 'POST',
      body: JSON.stringify({ notes, resumeVersion }),
    });
  },

  // Applications
  async getApplications(status?: string, page = 0, size = 50): Promise<JobApplication[]> {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(size),
    });
    if (status && status !== 'ALL') params.append('status', status);
    return request<JobApplication[]>(`applications?${params.toString()}`);
  },

  async markJobApplied(id: number, notes?: string, resumeVersion?: string): Promise<{ success: boolean; job: Job }> {
    return request<{ success: boolean; job: Job }>(`applications/${id}/mark-applied`, {
      method: 'POST',
      body: JSON.stringify({ notes, resumeVersion }),
    });
  },

  // Contacts
  async getContacts(page = 0, size = 30, filter = 'all', search = ''): Promise<Contact[]> {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(size),
      filter,
    });
    if (search) params.append('search', search);
    return request<Contact[]>(`contacts?${params.toString()}`);
  },

  async getContactById(id: number): Promise<Contact> {
    return request<Contact>(`contacts/${id}`);
  },

  async getContactsOutreach(params: { filter?: string; search?: string; page?: number; size?: number } = {}): Promise<any> {
    const qs = new URLSearchParams({
      filter: params.filter || 'all',
      page: String(params.page ?? 0),
      size: String(params.size ?? 20),
    });
    if (params.search && params.search.trim()) qs.append('search', params.search.trim());
    return request<any>(`contacts/outreach?${qs.toString()}`);
  },

  async toggleContactIgnore(id: number, ignored: boolean): Promise<{ success: boolean; contactId: number; ignored: boolean }> {
    return request<{ success: boolean; contactId: number; ignored: boolean }>(`contacts/${id}/ignore`, {
      method: 'POST',
      body: JSON.stringify({ ignored }),
    });
  },

  async toggleContactOptOut(id: number, optOut: boolean, reason?: string): Promise<{ success: boolean; contactId: number; doNotContact: boolean }> {
    return request<{ success: boolean; contactId: number; doNotContact: boolean }>(`contacts/${id}/opt-out`, {
      method: 'POST',
      body: JSON.stringify({ optOut, reason }),
    });
  },

  async getContactHistory(id: number): Promise<{ contact: Contact; history: any[] }> {
    return request<{ contact: Contact; history: any[] }>(`contacts/${id}/history`);
  },

  async updateContactStatus(id: number, channel: 'EMAIL' | 'WHATSAPP', sent = true): Promise<{
    success: boolean;
    contactId: number;
    channel: string;
    sent: boolean;
    emailSent: boolean;
    whatsappSent: boolean;
  }> {
    return request<{
      success: boolean;
      contactId: number;
      channel: string;
      sent: boolean;
      emailSent: boolean;
      whatsappSent: boolean;
    }>(`contacts/${id}/status?channel=${channel}&sent=${sent}`, {
      method: 'POST',
    });
  },

  async createContact(payload: {
    name: string;
    companyName?: string;
    designation?: string;
    email?: string;
    phone?: string;
    linkedinUrl?: string;
    doNotContact?: boolean;
  }): Promise<Contact> {
    return request<Contact>('contacts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Messages
  async getMessages(channel?: string, status?: string): Promise<Message[]> {
    const params = new URLSearchParams();
    if (channel && channel !== 'ALL') params.append('channel', channel);
    if (status && status !== 'ALL') params.append('status', status);
    return request<Message[]>(`messages?${params.toString()}`);
  },

  async scheduleMessage(payload: {
    contactId: number;
    jobId?: number;
    channel?: 'EMAIL' | 'WHATSAPP';
    subject?: string;
    messageBody?: string;
  }): Promise<Message> {
    return request<Message>('messages/schedule', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async cancelMessage(id: number): Promise<Message> {
    return request<Message>(`messages/${id}/cancel`, { method: 'POST' });
  },

  async retryMessage(id: number): Promise<Message> {
    return request<Message>(`messages/${id}/retry`, { method: 'POST' });
  },

  // Templates
  async getTemplates(channel?: string): Promise<MessageTemplate[]> {
    const params = new URLSearchParams();
    if (channel && channel !== 'ALL') params.append('channel', channel);
    return request<MessageTemplate[]>(`templates?${params.toString()}`);
  },

  async getTemplateById(id: number): Promise<MessageTemplate> {
    return request<MessageTemplate>(`templates/${id}`);
  },

  async createTemplate(payload: {
    name: string;
    channel: 'EMAIL' | 'WHATSAPP';
    subject?: string | null;
    body: string;
    isDefault?: boolean;
  }): Promise<MessageTemplate> {
    return request<MessageTemplate>('templates', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateTemplate(
    id: number,
    payload: {
      name: string;
      channel: 'EMAIL' | 'WHATSAPP';
      subject?: string | null;
      body: string;
      isDefault?: boolean;
    }
  ): Promise<MessageTemplate> {
    return request<MessageTemplate>(`templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteTemplate(id: number): Promise<{ success: boolean; message?: string }> {
    return request<{ success: boolean; message?: string }>(`templates/${id}`, {
      method: 'DELETE',
    });
  },

  // Search Profiles
  async getSearchProfiles(): Promise<SearchProfile[]> {
    return request<SearchProfile[]>('search-profiles');
  },

  async toggleSearchProfile(id: number): Promise<SearchProfile> {
    return request<SearchProfile>(`search-profiles/${id}/toggle`, { method: 'PATCH' });
  },

  // Companies
  async getCompanies(search = ''): Promise<any[]> {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    return request<any[]>(`companies${params.toString() ? '?' + params.toString() : ''}`);
  },

  async getCompanyById(id: number): Promise<{ company: any; jobs: Job[]; contacts: Contact[] }> {
    return request<{ company: any; jobs: Job[]; contacts: Contact[] }>(`companies/${id}`);
  },

  // Candidate Profile & Resumes (Settings)
  async getCandidateProfile(): Promise<any> {
    return request<any>('settings/profile');
  },

  async saveCandidateProfile(payload: any): Promise<any> {
    return request<any>('settings/profile', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getResumes(): Promise<any[]> {
    return request<any[]>('settings/resumes');
  },

  // Per-User Email (SMTP / Gmail App Password) Settings
  async getEmailSettings(): Promise<{
    host: string;
    port: number;
    user: string;
    fromName: string;
    attachResume: boolean;
    showDirectButton: boolean;
    hasPassword: boolean;
    configured: boolean;
  }> {
    return request('settings/email');
  },

  async saveEmailSettings(payload: {
    host: string;
    port: number;
    user: string;
    password?: string;
    fromName?: string;
    attachResume?: boolean;
    showDirectButton?: boolean;
  }): Promise<{
    host: string;
    port: number;
    user: string;
    fromName: string;
    attachResume: boolean;
    showDirectButton: boolean;
    hasPassword: boolean;
    configured: boolean;
  }> {
    return request('settings/email', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async testEmailSettings(sendTestMail = true): Promise<{
    success: boolean;
    verified: boolean;
    to: string;
    messageId?: string | null;
    message: string;
  }> {
    return request('settings/email/test', {
      method: 'POST',
      body: JSON.stringify({ sendTestMail }),
    });
  },

  async sendDirectContactEmail(
    contactId: number,
    payload: {
      to: string;
      subject: string;
      body: string;
      templateId?: number | null;
      jobId?: number | null;
      attachResume?: boolean;
    }
  ): Promise<{
    success: boolean;
    messageId: string;
    from: string;
    to: string;
    attachedResume: boolean;
  }> {
    return request(`contacts/${contactId}/send-email`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Automation Runs & Audit Logs (read from shared PostgreSQL DB)
  async getAutomationRuns(limit = 30): Promise<{ runs: any[]; auditLogs: any[] }> {
    return request<{ runs: any[]; auditLogs: any[] }>(`automation/runs?limit=${limit}`);
  },

  async getAutomationRunById(id: number): Promise<{ run: any; logs: any[] }> {
    return request<{ run: any; logs: any[] }>(`automation/runs/${id}`);
  },

  // Outreach link helper
  async getOutreachLink(
    channel: 'whatsapp' | 'email',
    params: { phone?: string; email?: string; text?: string; subject?: string }
  ): Promise<{ channel: string; url: string }> {
    const search = new URLSearchParams({ channel, ...params });
    return request<{ channel: string; url: string }>(`outreach/link?${search.toString()}`);
  },

  // Automation triggers (client informs user that local scraper is running separately)
  async startLinkedInScrape(): Promise<AutomationTriggerResponse> {
    return {
      status: 'SUCCESS',
      discovered: 0,
      saved: 0,
      message: 'Scraping automation runs locally on your machine. Discovered jobs can be pushed directly via POST /api/sync/jobs.',
    };
  },

  async startNaukriScrape(): Promise<AutomationTriggerResponse> {
    return {
      status: 'SUCCESS',
      discovered: 0,
      saved: 0,
      message: 'Scraping automation runs locally on your machine. Discovered jobs can be pushed directly via POST /api/sync/jobs.',
    };
  },

  // Health check
  async checkBackendHealth(): Promise<{ online: boolean; message?: string }> {
    try {
      const res = await request<{ status: string; database: string }>('health');
      return { online: res.database === 'connected' };
    } catch (err: unknown) {
      return {
        online: false,
        message: err instanceof Error ? err.message : 'Database backend offline',
      };
    }
  },

  // Authentication
  async login(username: string, password: string): Promise<{ success: boolean; message?: string; user?: any }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
      credentials: 'include',
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      return { success: true, user: data.user };
    }
    return { success: false, message: data.message || data.error || 'Invalid credentials or login failed.' };
  },

  async register(payload: { fullName: string; username: string; email?: string; password: string }): Promise<{ success: boolean; message?: string; user?: any }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'include',
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      return { success: true, user: data.user };
    }
    return { success: false, message: data.message || data.error || 'Registration failed.' };
  },

  async getMe(): Promise<{ userId: number; username: string; role: string; fullName?: string; email?: string } | null> {
    const res = await fetch(`${API_BASE}/auth/me`, { credentials: 'include' });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return data?.user || null;
  },

  async logout(): Promise<void> {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    }).catch(() => {});
  },
};
