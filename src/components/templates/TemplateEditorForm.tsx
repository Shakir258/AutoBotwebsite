'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MessageTemplate, MessageChannel } from '@/types/message';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import {
  Save,
  ArrowLeft,
  Mail,
  MessageCircle,
  Sparkles,
  CheckCircle2,
  Tag,
  Info,
  Code2,
} from 'lucide-react';

const CLEAN_HTML_STARTER = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1e293b;max-width:600px;margin:0 auto;line-height:1.6;">
  <p style="margin:0 0 14px 0;">Hi <strong>{{contactName}}</strong>,</p>

  <p style="margin:0 0 14px 0;">
    I came across the <strong>{{jobTitle}}</strong> opportunity at <strong>{{companyName}}</strong> and would love to express my interest.
  </p>

  <p style="margin:0 0 14px 0;">
    I bring <strong>{{experienceYears}}</strong> years of hands-on experience working with:
    <br/>
    <span style="color:#0f172a;font-weight:600;">{{matchingSkills}}</span>
  </p>

  <p style="margin:0 0 16px 0;">
    You can view my resume / portfolio here:
    <a href="{{portfolioUrl}}" style="color:#2563eb;text-decoration:none;font-weight:600;">View Resume &amp; Portfolio</a>
  </p>

  <p style="margin:0 0 18px 0;">
    If this aligns with what your team is looking for, I would be happy to connect for a quick conversation.
  </p>

  <div style="border-top:1px solid #e2e8f0;padding-top:12px;font-size:13px;color:#475569;">
    Best regards,<br/>
    <strong style="color:#0f172a;">{{candidateName}}</strong><br/>
    <span style="color:#64748b;">\${{CANDIDATE_PHONE}} &bull; \${{CANDIDATE_EMAIL}}</span>
  </div>
</div>`;

interface TemplateEditorFormProps {
  initialData?: MessageTemplate;
  isEditMode?: boolean;
}

const AVAILABLE_TAGS = [
  { label: 'Recruiter Name', tag: '{{contactName}}' },
  { label: 'Company Name', tag: '{{companyName}}' },
  { label: 'Job Title', tag: '{{jobTitle}}' },
  { label: 'Candidate Name', tag: '{{candidateName}}' },
  { label: 'Matching Skills', tag: '{{matchingSkills}}' },
  { label: 'Years Experience', tag: '{{experienceYears}}' },
  { label: 'Portfolio / Resume', tag: '{{portfolioUrl}}' },
];

export function TemplateEditorForm({ initialData, isEditMode = false }: TemplateEditorFormProps) {
  const router = useRouter();
  const { success, error } = useToast();

  const [name, setName] = useState(initialData?.name || '');
  const [channel, setChannel] = useState<MessageChannel>(initialData?.channel || 'EMAIL');
  const [subject, setSubject] = useState(initialData?.subject || '');
  const [body, setBody] = useState(initialData?.body || '');
  const [isDefault, setIsDefault] = useState(initialData?.isDefault || false);
  const [isSaving, setIsSaving] = useState(false);

  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);

  const insertTag = (tag: string) => {
    if (!bodyTextareaRef.current) {
      setBody((prev) => prev + ' ' + tag);
      return;
    }

    const textarea = bodyTextareaRef.current;
    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;

    const newBody = body.substring(0, startPos) + tag + body.substring(endPos);
    setBody(newBody);

    // Reposition cursor right after inserted tag
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(startPos + tag.length, startPos + tag.length);
    }, 0);
  };

  const insertSubjectTag = (tag: string) => {
    setSubject((prev) => prev + (prev.endsWith(' ') || prev === '' ? '' : ' ') + tag);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      error('Validation Error', 'Please enter a template name.');
      return;
    }
    if (!body.trim()) {
      error('Validation Error', 'Please enter the message body.');
      return;
    }

    setIsSaving(true);
    try {
      if (isEditMode && initialData) {
        await api.updateTemplate(initialData.id, {
          name,
          channel,
          subject: channel === 'EMAIL' ? subject : undefined,
          body,
          isDefault,
        });
        success('Template Updated', `"${name}" has been updated successfully.`);
      } else {
        await api.createTemplate({
          name,
          channel,
          subject: channel === 'EMAIL' ? subject : undefined,
          body,
          isDefault,
        });
        success('Template Created', `"${name}" has been created successfully.`);
      }
      router.push('/templates');
    } catch (err: unknown) {
      error('Save Failed', err instanceof Error ? err.message : 'Could not save message template');
    } finally {
      setIsSaving(false);
    }
  };

  const renderSamplePreview = (text: string) => {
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

  const isHtmlBody = channel === 'EMAIL' && /<[a-z][\s\S]*>/i.test(body);
  const previewSrcDoc = `<!doctype html><html><head><meta charset="utf-8"/><style>body{margin:0;padding:12px;background:#ffffff;color:#1e293b;font-family:Arial,Helvetica,sans-serif;font-size:14px;}</style></head><body>${renderSamplePreview(body)}</body></html>`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Form Editor */}
      <div className="lg:col-span-7 space-y-6">
        <Card className="p-6">
          <form onSubmit={handleSave} className="space-y-5">
            {/* Template Name */}
            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider mb-2">
                Template Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Senior Java Recruiter Outreach"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f172a] border border-white/10 text-[#f8fafc] text-sm focus:outline-none focus:border-[#3b82f6] transition-colors placeholder:text-[#94a3b8]/40"
              />
            </div>

            {/* Channel Switcher */}
            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider mb-2">
                Outreach Channel *
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setChannel('EMAIL')}
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                    channel === 'EMAIL'
                      ? 'bg-[#3b82f6]/15 text-[#3b82f6] border-[#3b82f6]'
                      : 'bg-[#0f172a] text-[#94a3b8] border-white/10 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <Mail className="w-4 h-4" />
                  <span>Email Channel</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChannel('WHATSAPP')}
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                    channel === 'WHATSAPP'
                      ? 'bg-[#f59e0b]/15 text-[#f59e0b] border-[#f59e0b]'
                      : 'bg-[#0f172a] text-[#94a3b8] border-white/10 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Channel</span>
                </button>
              </div>
            </div>

            {/* Subject Line (for EMAIL channel) */}
            {channel === 'EMAIL' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider">
                    Email Subject Line *
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[#94a3b8]">Quick tags:</span>
                    <button
                      type="button"
                      onClick={() => insertSubjectTag('{{jobTitle}}')}
                      className="text-[10px] bg-white/5 hover:bg-white/10 text-[#3b82f6] px-2 py-0.5 rounded border border-white/10"
                    >
                      + Job
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSubjectTag('{{companyName}}')}
                      className="text-[10px] bg-white/5 hover:bg-white/10 text-[#3b82f6] px-2 py-0.5 rounded border border-white/10"
                    >
                      + Company
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Inquiry regarding {{jobTitle}} position at {{companyName}}"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f172a] border border-white/10 text-[#f8fafc] text-sm focus:outline-none focus:border-[#3b82f6] transition-colors placeholder:text-[#94a3b8]/40"
                />
              </div>
            )}

            {/* Dynamic Tag Inserter Pills */}
            <div>
              <div className="flex items-center gap-1.5 text-xs text-[#94a3b8] mb-2 font-medium">
                <Tag className="w-3.5 h-3.5 text-[#3b82f6]" />
                <span>Click to insert dynamic placeholder into body:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_TAGS.map((t) => (
                  <button
                    key={t.tag}
                    type="button"
                    onClick={() => insertTag(t.tag)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-white/5 hover:bg-[#3b82f6]/20 border border-white/10 hover:border-[#3b82f6]/40 text-[#f8fafc] transition-colors cursor-pointer"
                  >
                    <span className="text-[#3b82f6] font-mono">+</span>
                    <span>{t.tag}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Message Body */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider">
                  Message Body {channel === 'EMAIL' ? '(Plain Text or HTML) *' : '*'}
                </label>
                {channel === 'EMAIL' && (
                  <button
                    type="button"
                    onClick={() => setBody(CLEAN_HTML_STARTER)}
                    className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-[#3b82f6]/15 hover:bg-[#3b82f6]/25 border border-[#3b82f6]/30 text-[#60a5fa] font-medium transition-colors cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Load Clean HTML Starter</span>
                  </button>
                )}
              </div>
              <textarea
                ref={bodyTextareaRef}
                required
                rows={isHtmlBody ? 12 : 9}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={`Hi {{contactName}},\n\nI noticed the {{jobTitle}} opening at {{companyName}}. With my experience in {{matchingSkills}}, I would love to connect briefly.\n\nBest regards,\n{{candidateName}}`}
                className={`w-full px-3.5 py-2.5 rounded-xl bg-[#0f172a] border border-white/10 text-[#f8fafc] text-base sm:text-sm focus:outline-none focus:border-[#3b82f6] transition-colors leading-relaxed placeholder:text-[#94a3b8]/40 ${
                  isHtmlBody ? 'font-mono text-xs' : 'font-sans'
                }`}
              />
            </div>

            {/* Set as Default Checkbox */}
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#0f172a] border border-white/10">
              <input
                id="isDefault"
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 rounded text-[#3b82f6] bg-[#1e293b] border-white/20 focus:ring-[#3b82f6] cursor-pointer"
              />
              <label htmlFor="isDefault" className="text-xs text-[#f8fafc] cursor-pointer select-none">
                <span className="font-semibold">Set as default {channel} template</span>
                <span className="block text-[#94a3b8] text-[11px] mt-0.5">
                  Used automatically when initiating quick outreach from Contacts and Jobs.
                </span>
              </label>
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <Link href="/templates">
                <Button variant="secondary" type="button" className="gap-2">
                  <ArrowLeft className="w-4 h-4" />
                  <span>Cancel</span>
                </Button>
              </Link>
              <Button type="submit" isLoading={isSaving} className="gap-2">
                <Save className="w-4 h-4" />
                <span>{isEditMode ? 'Update Template' : 'Save Template'}</span>
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {/* Right Column: Real-time Live Preview */}
      <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#3b82f6]" />
            <h3 className="text-sm font-semibold text-[#f8fafc]">Live Output Preview</h3>
          </div>
          <span className={`badge ${channel === 'EMAIL' ? 'badge-blue' : 'badge-yellow'}`}>
            {channel}
          </span>
        </div>

        {channel === 'EMAIL' ? (
          /* Email Client Preview Box */
          <Card className="overflow-hidden border-white/15 shadow-xl">
            {/* Fake Email client window chrome */}
            <div className="bg-[#0f172a] p-3 border-b border-white/10 flex items-center justify-between text-xs text-[#94a3b8]">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                <span className="ml-2 font-mono text-[11px] text-[#94a3b8]">New Message</span>
              </div>
              <Mail className="w-3.5 h-3.5 text-[#3b82f6]" />
            </div>

            <div className="p-4 space-y-3 bg-[#1e293b]/90 text-xs">
              <div className="space-y-2 pb-3 border-b border-white/10 font-sans">
                <div className="flex items-center gap-2">
                  <span className="w-14 text-[#94a3b8] font-semibold text-[11px] uppercase">To:</span>
                  <span className="text-[#f8fafc] bg-white/5 px-2 py-0.5 rounded border border-white/10">
                    Sarah Jenkins &lt;s.jenkins@acme.com&gt;
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-14 text-[#94a3b8] font-semibold text-[11px] uppercase">Subject:</span>
                  <span className="text-white font-medium">
                    {subject ? renderSamplePreview(subject) : <span className="text-[#94a3b8]/40">No subject specified</span>}
                  </span>
                </div>
              </div>

              {isHtmlBody ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-[#94a3b8]">
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                      <Code2 className="w-3 h-3" />
                      HTML Mode — Sandboxed Email Preview
                    </span>
                    <span>Plain-text fallback auto-generated</span>
                  </div>
                  <iframe
                    title="Email HTML Preview"
                    srcDoc={previewSrcDoc}
                    sandbox=""
                    className="w-full min-h-[280px] rounded-lg border border-white/10 bg-white"
                  />
                </div>
              ) : (
                <div className="whitespace-pre-wrap text-[#f8fafc] text-xs leading-relaxed min-h-[160px] pt-1">
                  {body ? renderSamplePreview(body) : <span className="text-[#94a3b8]/40 italic">Type message body to see preview...</span>}
                </div>
              )}
            </div>
          </Card>
        ) : (
          /* WhatsApp Chat Bubble Preview Box */
          <Card className="overflow-hidden border-white/15 shadow-xl bg-[#0b141a]">
            {/* Fake WhatsApp Chat header */}
            <div className="bg-[#202c33] p-3 border-b border-white/10 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#3b82f6] flex items-center justify-center text-white font-semibold text-xs">
                SJ
              </div>
              <div>
                <p className="text-xs font-semibold text-[#e9edef]">Sarah Jenkins (Acme Tech)</p>
                <p className="text-[10px] text-emerald-400">online</p>
              </div>
            </div>

            {/* Chat background */}
            <div className="p-4 min-h-[220px] flex flex-col justify-end bg-[radial-gradient(#1f2c34_1px,transparent_1px)] bg-[size:16px_16px]">
              <div className="flex justify-end">
                <div className="max-w-[88%] bg-[#005c4b] text-[#e9edef] rounded-2xl rounded-tr-xs p-3.5 text-xs shadow-md leading-relaxed whitespace-pre-wrap">
                  {body ? renderSamplePreview(body) : <span className="text-white/40 italic">Type WhatsApp message to see preview...</span>}
                  <div className="flex items-center justify-end gap-1 mt-2 text-[10px] text-white/60">
                    <span>10:45 AM</span>
                    <span className="text-sky-300">✓✓</span>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}

        <div className="flex items-start gap-2 p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-[#94a3b8]">
          <Info className="w-4 h-4 text-[#3b82f6] shrink-0 mt-0.5" />
          <p className="leading-normal">
            When sending to recruiters, AutoBot dynamically substitutes each placeholder with their real contact, company, and matching job data.
          </p>
        </div>
      </div>
    </div>
  );
}
