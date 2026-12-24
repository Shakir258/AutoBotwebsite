'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { Save, FileText, Database, Info } from 'lucide-react';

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

  const fetchSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const [profileData, resumesData] = await Promise.all([
        api.getCandidateProfile(),
        api.getResumes().catch(() => []),
      ]);
      setForm({
        ...emptyForm,
        ...profileData,
        totalExperienceYears: profileData?.totalExperienceYears ?? 0,
      });
      setResumes(resumesData);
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
