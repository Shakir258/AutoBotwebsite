'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { buildWhatsAppLink, substituteTemplateTags } from '@/lib/utils';
import { api } from '@/lib/api';
import { MessageTemplate } from '@/types/message';
import { useToast } from '../ui/Toast';
import { ExternalLink, Check, Copy, MessageCircle } from 'lucide-react';

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  contactName?: string;
  contactPhone?: string;
  contactId?: number;
  companyName?: string;
  jobTitle?: string;
  onSentSuccess?: () => void;
}

export function WhatsAppModal({
  isOpen,
  onClose,
  contactName = 'Recruiter',
  contactPhone = '',
  contactId,
  companyName = 'Company',
  jobTitle = 'Role',
  onSentSuccess,
}: WhatsAppModalProps) {
  const { success, error } = useToast();
  const [phone, setPhone] = useState(contactPhone);
  const [messageText, setMessageText] = useState('');
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('default');
  const [isMarkingSent, setIsMarkingSent] = useState(false);
  const [copied, setCopied] = useState(false);

  const substituteTags = (text: string) =>
    substituteTemplateTags(text, { contactName, companyName, jobTitle });

  useEffect(() => {
    setPhone(contactPhone);

    async function loadTemplates() {
      try {
        const list = await api.getTemplates('WHATSAPP');
        setTemplates(list);
        const defaultTmpl = list.find((t) => t.isDefault) || list[0];
        if (defaultTmpl) {
          setSelectedTemplateId(String(defaultTmpl.id));
          setMessageText(substituteTags(defaultTmpl.body));
        } else {
          const fallback = `Hi ${contactName}, hope you're having a great day! I noticed your open ${jobTitle} role at ${companyName}. I have strong background in this stack and would love to connect briefly regarding open opportunities. Thank you!`;
          setMessageText(fallback);
        }
      } catch {
        const fallback = `Hi ${contactName}, hope you're having a great day! I noticed your open ${jobTitle} role at ${companyName}. I have strong background in this stack and would love to connect briefly regarding open opportunities. Thank you!`;
        setMessageText(fallback);
      }
    }

    if (isOpen) {
      loadTemplates();
    }
  }, [contactName, contactPhone, companyName, jobTitle, isOpen]);

  const handleTemplateChange = (tmplId: string) => {
    setSelectedTemplateId(tmplId);
    if (tmplId === 'default') {
      const fallback = `Hi ${contactName}, hope you're having a great day! I noticed your open ${jobTitle} role at ${companyName}. I have strong background in this stack and would love to connect briefly regarding open opportunities. Thank you!`;
      setMessageText(fallback);
      return;
    }
    const found = templates.find((t) => String(t.id) === tmplId);
    if (found) {
      setMessageText(substituteTags(found.body));
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(messageText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    success('Copied to clipboard');
  };

  const handleOpenWhatsApp = () => {
    if (!phone) {
      error('Missing Phone Number', 'Please enter a valid phone number with country code (e.g. 919876543210)');
      return;
    }
    const url = buildWhatsAppLink(phone, messageText);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleMarkAsSent = async () => {
    if (!contactId) {
      success('Status Updated', 'WhatsApp message opened. (No contact record linked)');
      onClose();
      return;
    }
    setIsMarkingSent(true);
    try {
      await api.updateContactStatus(contactId, 'WHATSAPP', true);
      success('Outreach Logged!', 'WhatsApp outreach marked as SENT in AutoBot database.');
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
      title="Contact Recruiter via WhatsApp"
      description="Select template, preview and customize before opening WhatsApp chat"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleOpenWhatsApp} className="gap-1.5 bg-emerald-600 hover:bg-emerald-700">
            <ExternalLink className="w-4 h-4" />
            <span>Open WhatsApp Web</span>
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
              Choose WhatsApp Template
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
            Recipient WhatsApp Number
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 919876543210 (include country code without +)"
            className="w-full px-3.5 py-2 text-sm rounded-xl border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider">
              Message Content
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
            rows={5}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6] leading-relaxed"
          />
        </div>

        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
          <p className="font-semibold mb-0.5">Direct WhatsApp Action:</p>
          <p className="text-emerald-400/80">
            Clicking &quot;Open WhatsApp Web&quot; opens WhatsApp with your populated message. After sending, click &quot;Mark as Sent&quot; to log it in AutoBot.
          </p>
        </div>
      </div>
    </Modal>
  );
}
