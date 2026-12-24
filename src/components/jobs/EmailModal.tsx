'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { buildMailtoLink, substituteTemplateTags } from '@/lib/utils';
import { api } from '@/lib/api';
import { MessageTemplate } from '@/types/message';
import { useToast } from '../ui/Toast';
import { Mail, Check, Copy } from 'lucide-react';

interface EmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  contactName?: string;
  contactEmail?: string;
  contactId?: number;
  companyName?: string;
  jobTitle?: string;
  onSentSuccess?: () => void;
}

export function EmailModal({
  isOpen,
  onClose,
  contactName = 'Hiring Team',
  contactEmail = '',
  contactId,
  companyName = 'Company',
  jobTitle = 'Open Position',
  onSentSuccess,
}: EmailModalProps) {
  const { success, error } = useToast();
  const [email, setEmail] = useState(contactEmail);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('default');
  const [isMarkingSent, setIsMarkingSent] = useState(false);
  const [copied, setCopied] = useState(false);

  const substituteTags = (text: string) =>
    substituteTemplateTags(text, { contactName, companyName, jobTitle });

  useEffect(() => {
    setEmail(contactEmail);

    async function loadTemplates() {
      try {
        const list = await api.getTemplates('EMAIL');
        setTemplates(list);
        const defaultTmpl = list.find((t) => t.isDefault) || list[0];
        if (defaultTmpl) {
          setSelectedTemplateId(String(defaultTmpl.id));
          setSubject(substituteTags(defaultTmpl.subject || `Inquiry regarding ${jobTitle} at ${companyName}`));
          setBody(substituteTags(defaultTmpl.body));
        } else {
          setSubject(`Interested in ${jobTitle} Opportunities at ${companyName}`);
          setBody(
            `Hi ${contactName},\n\nI hope this email finds you well!\n\nI came across your profile and noticed the ${jobTitle} opening at ${companyName}. My experience and technical skillset closely align with the team's needs.\n\nI would appreciate the opportunity to connect and discuss how my background can add value to ${companyName}.\n\nBest regards,\nCandidate`
          );
        }
      } catch {
        setSubject(`Interested in ${jobTitle} Opportunities at ${companyName}`);
        setBody(
          `Hi ${contactName},\n\nI hope this email finds you well!\n\nI came across your profile and noticed the ${jobTitle} opening at ${companyName}. My experience and technical skillset closely align with the team's needs.\n\nI would appreciate the opportunity to connect and discuss how my background can add value to ${companyName}.\n\nBest regards,\nCandidate`
        );
      }
    }

    if (isOpen) {
      loadTemplates();
    }
  }, [contactName, contactEmail, companyName, jobTitle, isOpen]);

  const handleTemplateChange = (tmplId: string) => {
    setSelectedTemplateId(tmplId);
    const found = templates.find((t) => String(t.id) === tmplId);
    if (found) {
      setSubject(substituteTags(found.subject || `Inquiry regarding ${jobTitle} at ${companyName}`));
      setBody(substituteTags(found.body));
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    success('Copied to clipboard');
  };

  const handleOpenEmailClient = () => {
    if (!email) {
      error('Missing Recipient Email', 'Please specify a valid email address.');
      return;
    }
    const mailto = buildMailtoLink(email, subject, body);
    window.location.href = mailto;
  };

  const handleMarkAsSent = async () => {
    if (!contactId) {
      success('Email Action Completed');
      onClose();
      return;
    }
    setIsMarkingSent(true);
    try {
      await api.updateContactStatus(contactId, 'EMAIL', true);
      success('Outreach Logged!', 'Email outreach marked as SENT in AutoBot database.');
      if (onSentSuccess) onSentSuccess();
      onClose();
    } catch (err: unknown) {
      error('Could not log outreach', err instanceof Error ? err.message : 'Database update failed');
    } finally {
      setIsMarkingSent(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Compose Email to Recruiter"
      description="Select template, preview and customize before opening email client"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleOpenEmailClient} className="gap-1.5">
            <Mail className="w-4 h-4" />
            <span>Open in Email Client</span>
          </Button>
          {contactId && (
            <Button
              variant="success"
              onClick={handleMarkAsSent}
              isLoading={isMarkingSent}
              className="gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Mark as Sent</span>
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {/* Template Selector */}
        {templates.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
              Choose Email Template
            </label>
            <select
              value={selectedTemplateId}
              onChange={(e) => handleTemplateChange(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
            >
              {templates.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name} {t.isDefault ? '(Default)' : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
            Recipient Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="recruiter@company.com"
            className="w-full px-3.5 py-2 text-sm rounded-xl border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
            Subject Line
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-xl border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider">
              Email Body
            </label>
            <button
              onClick={handleCopy}
              className="text-xs text-[#3b82f6] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <textarea
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6] leading-relaxed"
          />
        </div>

        <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300">
          <p className="font-semibold mb-0.5">Desktop &amp; Web Email Flow:</p>
          <p className="text-blue-400/80">
            Clicking &quot;Open in Email Client&quot; creates a prefilled draft in your default email application. Click &quot;Mark as Sent&quot; once dispatched to update records.
          </p>
        </div>
      </div>
    </Modal>
  );
}
