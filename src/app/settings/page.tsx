'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { Save, FileText, Database, Info, Mail, Eye, EyeOff, Send, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';

interface CandidateProfileForm {
  id: number | null;
  fullName: string;
  email: string;
  phone: string;
  totalExperienceYears: string | number;
  location: string;
  currentRole: string;
  skills: string;
  education: string;
  summary: string;
  linkedinProfile: string;
  githubUrl: string;
  portfolioUrl: string;
}

const emptyForm: CandidateProfileForm = {
  id: null,
  fullName: '',
  email: '',
  phone: '',
  totalExperienceYears: 0,
  location: '',
  currentRole: '',
  skills: '',
  education: '',
  summary: '',
  linkedinProfile: '',
  githubUrl: '',
  portfolioUrl: '',
};

export default function SettingsPage() {
  const { success, error } = useToast();
  const [form, setForm] = useState<CandidateProfileForm>(emptyForm);
  const [resumes, setResumes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Per-User Email (SMTP / Gmail App Password) State
  const [smtpForm, setSmtpForm] = useState({
    fromName: '',
    user: '',
    password: '',
    host: 'smtp.gmail.com',
    port: 465,
    attachResume: false,
    showDirectButton: true,
    hasPassword: false,
    configured: false,
  });
  const [showSmtpPassword, setShowSmtpPassword] = useState(false);
  const [showAdvancedSmtp, setShowAdvancedSmtp] = useState(false);
  const [isSavingSmtp, setIsSavingSmtp] = useState(false);
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);

  const fetchSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const [profileData, resumesData, emailData] = await Promise.all([
        api.getCandidateProfile(),
        api.getResumes().catch(() => []),
        api.getEmailSettings().catch(() => null),
      ]);
      setForm({
        ...emptyForm,
        ...profileData,
        totalExperienceYears: profileData?.totalExperienceYears ?? 0,
      });
      setResumes(resumesData);
      if (emailData) {
        setSmtpForm({
          fromName: emailData.fromName || profileData?.fullName || '',
          user: emailData.user || '',
          password: '',
          host: emailData.host || 'smtp.gmail.com',
          port: emailData.port || 465,
          attachResume: Boolean(emailData.attachResume),
          showDirectButton: emailData.showDirectButton !== false,
          hasPassword: Boolean(emailData.hasPassword),
          configured: Boolean(emailData.configured),
        });
      }
    } catch (err: unknown) {
      error('Load Failed', err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  }, [error]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const saved = await api.saveCandidateProfile(form);
      setForm({
        ...emptyForm,
        ...saved,
        totalExperienceYears: saved?.totalExperienceYears ?? 0,
      });
      success('Profile Updated', 'Candidate profile saved to PostgreSQL.');
    } catch (err: unknown) {
      error('Save Failed', err instanceof Error ? err.message : 'Could not save profile');
    } finally {
      setIsSaving(false);
    }
  };

  const updateField = (field: keyof CandidateProfileForm, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSmtp(true);
    try {
      const saved = await api.saveEmailSettings({
        host: smtpForm.host,
        port: Number(smtpForm.port) || 465,
        user: smtpForm.user,
        password: smtpForm.password || undefined,
        fromName: smtpForm.fromName,
        attachResume: smtpForm.attachResume,
        showDirectButton: smtpForm.showDirectButton,
      });
      setSmtpForm((prev) => ({
        ...prev,
        ...saved,
        password: '',
      }));
      success('Email Settings Saved', 'Your personal SMTP credentials were encrypted and saved.');
    } catch (err: unknown) {
      error('Save Failed', err instanceof Error ? err.message : 'Could not save email settings');
    } finally {
      setIsSavingSmtp(false);
    }
  };

  const handleTestSmtp = async () => {
    setIsTestingSmtp(true);
    try {
      const res = await api.testEmailSettings(true);
      success('Test Email Sent', res.message);
    } catch (err: unknown) {
      error('SMTP Test Failed', err instanceof Error ? err.message : 'Could not send test email');
    } finally {
      setIsTestingSmtp(false);
    }
  };

  return (
    <AppLayout
      title="Candidate & Settings"
      subtitle="Shared candidate profile and resume metadata stored in PostgreSQL"
      onRefresh={fetchSettings}
      isRefreshing={isLoading}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Candidate Profile Form */}
        <Card className="lg:col-span-2 p-4 sm:p-6 border-white/10 min-w-0">
          <h2 className="text-lg font-bold text-[#f8fafc] mb-5">Candidate Profile</h2>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1.5">Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1.5">Phone Number</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1.5">Total Exp (Years)</label>
                <input
                  type="number"
                  value={form.totalExperienceYears}
                  onChange={(e) => updateField('totalExperienceYears', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1.5">Location</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#94a3b8] mb-1.5">Current Role / Designation</label>
              <input
                type="text"
                value={form.currentRole}
                onChange={(e) => updateField('currentRole', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#94a3b8] mb-1.5">Key Skills (comma separated)</label>
              <input
                type="text"
                value={form.skills}
                onChange={(e) => updateField('skills', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#94a3b8] mb-1.5">Education Summary</label>
              <input
                type="text"
                value={form.education}
                onChange={(e) => updateField('education', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#94a3b8] mb-1.5">Professional Bio / Summary</label>
              <textarea
                rows={4}
                value={form.summary}
                onChange={(e) => updateField('summary', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1.5">LinkedIn Profile URL</label>
                <input
                  type="text"
                  value={form.linkedinProfile}
                  onChange={(e) => updateField('linkedinProfile', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1.5">GitHub URL</label>
                <input
                  type="text"
                  value={form.githubUrl}
                  onChange={(e) => updateField('githubUrl', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1.5">Portfolio URL</label>
                <input
                  type="text"
                  value={form.portfolioUrl}
                  onChange={(e) => updateField('portfolioUrl', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" isLoading={isSaving} className="gap-2">
              <Save className="w-4 h-4" />
              <span>Update Profile</span>
            </Button>
          </form>
        </Card>

        {/* Per-User Email (SMTP / Gmail) Card */}
        <Card className="lg:col-span-2 lg:order-3 p-4 sm:p-6 border-white/10 min-w-0 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#f8fafc] flex items-center gap-2">
                <Mail className="w-5 h-5 text-[#3b82f6]" />
                <span>Email (SMTP / Gmail)</span>
              </h2>
              <p className="text-xs text-[#94a3b8] mt-0.5">
                Configure your own Gmail App Password to send rich HTML outreach emails directly in 1 click.
              </p>
            </div>
            <span className={smtpForm.configured ? 'badge badge-green self-start sm:self-auto' : 'badge badge-yellow self-start sm:self-auto'}>
              {smtpForm.configured ? 'Configured' : 'Not Configured'}
            </span>
          </div>

          <form onSubmit={handleSaveSmtp} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1.5">Sender Display Name</label>
                <input
                  type="text"
                  value={smtpForm.fromName}
                  onChange={(e) => setSmtpForm((prev) => ({ ...prev, fromName: e.target.value }))}
                  placeholder="e.g. Aasif Saifi"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1.5">Gmail / SMTP Email *</label>
                <input
                  type="email"
                  required
                  value={smtpForm.user}
                  onChange={(e) => setSmtpForm((prev) => ({ ...prev, user: e.target.value }))}
                  placeholder="you@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#94a3b8] mb-1.5">
                App Password {smtpForm.hasPassword ? '(Encrypted & Saved)' : '*'}
              </label>
              <div className="relative">
                <input
                  type={showSmtpPassword ? 'text' : 'password'}
                  required={!smtpForm.hasPassword}
                  value={smtpForm.password}
                  onChange={(e) => setSmtpForm((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder={smtpForm.hasPassword ? '•••••••••••• (leave blank to keep saved password)' : 'Enter 16-character Gmail App Password'}
                  autoComplete="new-password"
                  className="w-full px-3.5 py-2.5 pr-11 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
                <button
                  type="button"
                  onClick={() => setShowSmtpPassword((prev) => !prev)}
                  aria-label={showSmtpPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[#64748b] hover:text-[#f8fafc] transition-colors cursor-pointer"
                >
                  {showSmtpPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2 p-3 rounded-lg bg-[#0f172a]/70 border border-white/10 text-[11px] text-[#94a3b8]">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Stored encrypted with <strong className="text-[#f8fafc]">AES-256-GCM</strong> — isolated strictly to your account. For Gmail, go to{' '}
                <strong className="text-[#cbd5e1]">Google Account → Security → 2-Step Verification → App passwords</strong> and generate a free 16-character password.
              </p>
            </div>

            {/* Auto-attach Resume Toggle */}
            <label className="flex items-center gap-3 p-3 rounded-lg bg-[#0f172a]/70 border border-white/10 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={smtpForm.attachResume}
                onChange={(e) => setSmtpForm((prev) => ({ ...prev, attachResume: e.target.checked }))}
                className="w-4 h-4 rounded text-[#3b82f6] bg-[#1e293b] border-white/20 focus:ring-[#3b82f6] cursor-pointer"
              />
              <span className="text-xs text-[#f8fafc]">
                <span className="font-semibold">Auto-attach default PDF resume</span>
                <span className="block text-[11px] text-[#94a3b8]">Attaches your active resume automatically when the PDF exists on server disk.</span>
              </span>
            </label>

            {/* Show / Hide Send Direct Button Toggle */}
            <label className="flex items-center gap-3 p-3 rounded-lg bg-[#0f172a]/70 border border-white/10 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={smtpForm.showDirectButton}
                onChange={(e) => setSmtpForm((prev) => ({ ...prev, showDirectButton: e.target.checked }))}
                className="w-4 h-4 rounded text-[#3b82f6] bg-[#1e293b] border-white/20 focus:ring-[#3b82f6] cursor-pointer"
              />
              <span className="text-xs text-[#f8fafc]">
                <span className="font-semibold">Show &ldquo;Send Direct&rdquo; button on Contacts page</span>
                <span className="block text-[11px] text-[#94a3b8]">Turn off to hide the 1-click SMTP button and only show Mail App / Mark Sent.</span>
              </span>
            </label>

            {/* Collapsible Advanced SMTP */}
            <div>
              <button
                type="button"
                onClick={() => setShowAdvancedSmtp((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs text-[#94a3b8] hover:text-[#f8fafc] transition-colors cursor-pointer"
              >
                {showAdvancedSmtp ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>Advanced SMTP Settings</span>
              </button>
              {showAdvancedSmtp && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                  <div>
                    <label className="block text-xs text-[#94a3b8] mb-1.5">SMTP Host</label>
                    <input
                      type="text"
                      value={smtpForm.host}
                      onChange={(e) => setSmtpForm((prev) => ({ ...prev, host: e.target.value }))}
                      placeholder="smtp.gmail.com"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#94a3b8] mb-1.5">SMTP Port</label>
                    <input
                      type="number"
                      value={smtpForm.port}
                      onChange={(e) => setSmtpForm((prev) => ({ ...prev, port: Number(e.target.value) || 465 }))}
                      placeholder="465"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0f172a] border border-white/10 text-base sm:text-sm text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Button type="submit" variant="primary" isLoading={isSavingSmtp} className="gap-2">
                <Save className="w-4 h-4" />
                <span>Save Email Settings</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={!smtpForm.configured || isTestingSmtp}
                isLoading={isTestingSmtp}
                onClick={handleTestSmtp}
                className="gap-2"
              >
                <Send className="w-4 h-4" />
                <span>Send Test Email</span>
              </Button>
            </div>
          </form>
        </Card>

        {/* Right Column: Resumes & System Info */}
        <div className="space-y-6">
          <Card className="p-5 border-white/10 space-y-4">
            <h3 className="text-sm font-semibold text-[#f8fafc] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#3b82f6]" />
              <span>Uploaded Resumes ({resumes.length})</span>
            </h3>
            <div className="table-responsive">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0f172a]/70 text-[#94a3b8] text-left border-b border-white/10">
                    <th className="px-3 py-2 font-semibold">Title</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {resumes.map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-[#f8fafc]">{r.title}</div>
                        <div className="text-[11px] text-[#94a3b8]">{r.fileType}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={r.isDefault ? 'badge badge-green' : 'badge badge-gray'}>
                          {r.isDefault ? 'ACTIVE DEFAULT' : 'STORED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {resumes.length === 0 && (
                    <tr>
                      <td colSpan={2} className="px-3 py-4 text-center text-[#94a3b8]">
                        No resume files uploaded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-[#94a3b8] flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#3b82f6]" />
              <span>Resume uploads &amp; Playwright browser settings are managed in the Spring Boot AutoBot app.</span>
            </p>
          </Card>

          <Card className="p-5 border-white/10 space-y-3">
            <h3 className="text-sm font-semibold text-[#f8fafc] flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <span>System Configuration</span>
            </h3>
            <div>
              <label className="block text-[11px] text-[#94a3b8] mb-1">Database Engine</label>
              <input
                type="text"
                readOnly
                value="PostgreSQL (localhost:5432/autobot)"
                className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-xs text-[#cbd5e1]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#94a3b8] mb-1">Job Scraping / Playwright</label>
              <input
                type="text"
                readOnly
                value="Handled exclusively by Spring Boot AutoBot"
                className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-xs text-[#cbd5e1]"
              />
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
