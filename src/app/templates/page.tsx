'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { api, ApiError } from '@/lib/api';
import { MessageTemplate } from '@/types/message';
import { useToast } from '@/components/ui/Toast';
import {
  FileCode,
  Plus,
  Edit,
  Trash2,
  Mail,
  MessageCircle,
  Eye,
  CheckCircle2,
  RefreshCw,
  Copy,
} from 'lucide-react';

export default function TemplatesPage() {
  const router = useRouter();
  const { success, error } = useToast();
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<'ALL' | 'EMAIL' | 'WHATSAPP'>('ALL');

  // Preview Modal state
  const [previewTemplate, setPreviewTemplate] = useState<MessageTemplate | null>(null);
  const [copied, setCopied] = useState(false);

  // Delete confirmation
  const [templateToDelete, setTemplateToDelete] = useState<MessageTemplate | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchTemplates = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.getTemplates(selectedChannel !== 'ALL' ? selectedChannel : undefined);
      setTemplates(data);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isBackendOffline) {
        setErrorMsg('The PostgreSQL database is offline. Start PostgreSQL on port 5432.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to retrieve message templates');
      }
    } finally {
      setIsLoading(false);
    }
  }, [selectedChannel]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const filteredTemplates = useMemo(() => {
    if (selectedChannel === 'ALL') return templates;
    return templates.filter((t) => t.channel === selectedChannel);
  }, [templates, selectedChannel]);

  const handleDelete = async () => {
    if (!templateToDelete) return;
    setIsDeleting(true);
    try {
      await api.deleteTemplate(templateToDelete.id);
      success('Template Deleted', `"${templateToDelete.name}" was removed successfully.`);
      setTemplateToDelete(null);
      fetchTemplates();
    } catch (err: unknown) {
      error('Delete Failed', err instanceof Error ? err.message : 'Could not delete template');
    } finally {
      setIsDeleting(false);
    }
  };

  const renderSampleContent = (text: string) => {
    return text
      .replace(/\$\{\{?RECRUITER_NAME\}?\}|\{\{contactName\}\}/gi, 'Sarah Jenkins')
      .replace(/\$\{\{?COMPANY_NAME\}?\}|\{\{companyName\}\}/gi, 'Acme Technologies')
      .replace(/\$\{\{?JOB_TITLE\}?\}|\{\{jobTitle\}\}/gi, 'Senior Full-Stack Engineer')
      .replace(/\$\{\{?CANDIDATE_NAME\}?\}|\{\{candidateName\}\}/gi, 'Alex Morgan')
      .replace(/\$\{\{?CANDIDATE_SKILLS\}?\}|\{\{matchingSkills\}\}/gi, 'TypeScript, React, Next.js, Node.js, PostgreSQL')
      .replace(/\$\{\{?TOTAL_EXPERIENCE\}?\}|\{\{experienceYears\}\}/gi, '5+')
      .replace(/\$\{\{?RESUME_LINK\}?\}|\{\{portfolioUrl\}\}/gi, 'https://drive.google.com/your-resume')
      .replace(/\$\{\{?CANDIDATE_PHONE\}?\}/gi, '+91 98765 43210')
      .replace(/\$\{\{?CANDIDATE_EMAIL\}?\}/gi, 'alex.morgan@example.com')
      .replace(/\$\{\{?LINKEDIN_URL\}?\}/gi, 'https://linkedin.com/in/alex-morgan');
  };

  return (
    <AppLayout
      title="Message Templates"
      subtitle="Configure reusable WhatsApp and Email outreach templates with dynamic placeholders"
      onRefresh={fetchTemplates}
      isRefreshing={isLoading}
    >
      <div className="space-y-6">
        {/* Error notification */}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center justify-between">
            <p className="text-xs">{errorMsg}</p>
            <Button size="sm" variant="outline" onClick={fetchTemplates}>
              Retry
            </Button>
          </div>
        )}

        {/* Top Header Actions & Filter Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          {/* Channel Filter Tabs */}
          <div className="flex items-center p-1 rounded-xl bg-[#1e293b] border border-white/10 w-fit">
            <button
              onClick={() => setSelectedChannel('ALL')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedChannel === 'ALL'
                  ? 'bg-[#3b82f6] text-white shadow-sm'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              All Channels ({templates.length})
            </button>
            <button
              onClick={() => setSelectedChannel('EMAIL')}
              className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedChannel === 'EMAIL'
                  ? 'bg-[#3b82f6] text-white shadow-sm'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-blue-400" />
              Email ({templates.filter((t) => t.channel === 'EMAIL').length})
            </button>
            <button
              onClick={() => setSelectedChannel('WHATSAPP')}
              className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedChannel === 'WHATSAPP'
                  ? 'bg-[#3b82f6] text-white shadow-sm'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5 text-yellow-400" />
              WhatsApp ({templates.filter((t) => t.channel === 'WHATSAPP').length})
            </button>
          </div>

          {/* New Template CTA */}
          <Link href="/templates/new">
            <Button className="w-full sm:w-auto gap-2">
              <Plus className="w-4 h-4" />
              <span>New Template</span>
            </Button>
          </Link>
        </div>

        {/* Templates Table Card */}
        <Card className="overflow-hidden">
          <div className="table-responsive overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm min-w-[650px]">
              <thead>
                <tr className="border-b border-white/10 bg-[#0f172a]/60 text-[#94a3b8]">
                  <th className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider">Template Name</th>
                  <th className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider">Channel</th>
                  <th className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider">Subject Line</th>
                  <th className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider">Default</th>
                  <th className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[#94a3b8]">
                      <div className="flex items-center justify-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin text-[#3b82f6]" />
                        <span>Loading templates...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredTemplates.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[#94a3b8]">
                      <FileCode className="w-10 h-10 mx-auto text-[#94a3b8]/40 mb-3" />
                      <p className="font-medium text-sm">No custom message templates created yet.</p>
                      <p className="text-xs text-[#94a3b8] mt-1">Click &quot;New Template&quot; to configure your first outreach copy.</p>
                    </td>
                  </tr>
                ) : (
                  filteredTemplates.map((template) => (
                    <tr
                      key={template.id}
                      className="hover:bg-white/[0.02] transition-colors group"
                    >
                      {/* Name */}
                      <td className="py-4 px-4 font-semibold text-[#f8fafc]">
                        <Link
                          href={`/templates/${template.id}/edit`}
                          className="hover:text-[#3b82f6] transition-colors"
                        >
                          {template.name}
                        </Link>
                      </td>

                      {/* Channel Badge */}
                      <td className="py-4 px-4">
                        {template.channel === 'EMAIL' ? (
                          <span className="badge badge-blue">
                            <Mail className="w-3 h-3 mr-1" />
                            EMAIL
                          </span>
                        ) : (
                          <span className="badge badge-yellow">
                            <MessageCircle className="w-3 h-3 mr-1" />
                            WHATSAPP
                          </span>
                        )}
                      </td>

                      {/* Subject Line */}
                      <td className="py-4 px-4 text-xs text-[#94a3b8] max-w-xs truncate">
                        {template.subject && template.subject.trim() ? (
                          template.subject
                        ) : (
                          <span className="text-white/20">—</span>
                        )}
                      </td>

                      {/* Default status */}
                      <td className="py-4 px-4">
                        {template.isDefault ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" />
                            Default
                          </span>
                        ) : (
                          <span className="text-xs text-[#94a3b8]/40">—</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-right space-x-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setPreviewTemplate(template)}
                          title="Preview Template"
                          className="p-1.5 h-8 w-8 text-[#94a3b8] hover:text-white"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <Link href={`/templates/${template.id}/edit`} prefetch={false}>
                          <Button
                            size="sm"
                            variant="secondary"
                            title="Edit Template"
                            className="p-1.5 h-8 px-2.5 text-xs gap-1"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setTemplateToDelete(template)}
                          title="Delete Template"
                          className="p-1.5 h-8 w-8 text-[#94a3b8] hover:text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Preview Modal */}
      {previewTemplate && (
        <Modal
          isOpen={Boolean(previewTemplate)}
          onClose={() => setPreviewTemplate(null)}
          title={`Preview: ${previewTemplate.name}`}
          description={`Sample rendered outreach message for ${previewTemplate.channel}`}
          footer={
            <>
              <Button variant="outline" onClick={() => setPreviewTemplate(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const content = previewTemplate.channel === 'EMAIL'
                    ? `Subject: ${renderSampleContent(previewTemplate.subject || '')}\n\n${renderSampleContent(previewTemplate.body)}`
                    : renderSampleContent(previewTemplate.body);
                  navigator.clipboard.writeText(content);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                  success('Copied rendered template to clipboard');
                }}
                className="gap-1.5"
              >
                <Copy className="w-4 h-4" />
                <span>{copied ? 'Copied!' : 'Copy Sample'}</span>
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            {/* Channel Badge and info */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span className={`badge ${previewTemplate.channel === 'EMAIL' ? 'badge-blue' : 'badge-yellow'}`}>
                {previewTemplate.channel}
              </span>
              <span className="text-xs text-[#94a3b8]">Placeholders substituted with demo values</span>
            </div>

            {/* Email client preview */}
            {previewTemplate.channel === 'EMAIL' ? (
              <div className="rounded-xl border border-white/10 bg-[#0f172a] p-4 space-y-3 font-sans text-xs">
                <div className="space-y-1.5 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2 text-[#94a3b8]">
                    <span className="w-16 font-semibold uppercase">Subject:</span>
                    <span className="text-white font-medium">
                      {renderSampleContent(previewTemplate.subject || 'No Subject')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[#94a3b8]">
                    <span className="w-16 font-semibold uppercase">To:</span>
                    <span>sarah.jenkins@acme.com</span>
                  </div>
                </div>
                <div className="whitespace-pre-wrap text-[#f8fafc] leading-relaxed pt-1">
                  {renderSampleContent(previewTemplate.body)}
                </div>
              </div>
            ) : (
              /* WhatsApp chat bubble preview */
              <div className="rounded-xl border border-white/10 bg-[#0b141a] p-5 space-y-3 font-sans">
                <div className="flex items-center gap-2 pb-3 border-b border-white/10 text-xs text-[#94a3b8]">
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>WhatsApp Chat Preview (+91 98765 43210)</span>
                </div>
                <div className="flex justify-end">
                  <div className="max-w-[85%] bg-[#005c4b] text-[#e9edef] rounded-2xl rounded-tr-xs p-3.5 text-xs shadow-md leading-relaxed whitespace-pre-wrap">
                    {renderSampleContent(previewTemplate.body)}
                    <div className="flex items-center justify-end gap-1 mt-2 text-[10px] text-white/60">
                      <span>10:42 AM</span>
                      <span>✓✓</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {templateToDelete && (
        <Modal
          isOpen={Boolean(templateToDelete)}
          onClose={() => setTemplateToDelete(null)}
          title="Delete Message Template"
          description="Are you sure you want to delete this template?"
          footer={
            <>
              <Button variant="outline" onClick={() => setTemplateToDelete(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleDelete}
                isLoading={isDeleting}
                className="gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Template</span>
              </Button>
            </>
          }
        >
          <div className="text-sm text-[#f8fafc] space-y-2">
            <p>
              This will permanently delete <strong className="text-white">&quot;{templateToDelete.name}&quot;</strong> from your database.
            </p>
            {templateToDelete.isDefault && (
              <p className="text-xs text-amber-400 bg-amber-500/10 p-2.5 rounded-lg border border-amber-500/20">
                ⚠️ Warning: This is currently your default {templateToDelete.channel} template.
              </p>
            )}
          </div>
        </Modal>
      )}
    </AppLayout>
  );
}
