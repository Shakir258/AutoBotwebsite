'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { api, ApiError } from '@/lib/api';
import { Message, MessageChannel, MessageTemplate } from '@/types/message';
import { Contact } from '@/types/contact';
import { formatDate } from '@/lib/utils';
import {
  MessageSquare,
  Mail,
  Send,
  XCircle,
  RotateCw,
  PlusCircle,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Info,
  ExternalLink,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export default function MessagesPage() {
  const router = useRouter();
  const { success, error } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters
  const [filterChannel, setFilterChannel] = useState<'ALL' | 'EMAIL' | 'WHATSAPP'>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  // Schedule Modal
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState<number | ''>('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('default');
  const [selectedChannel, setSelectedChannel] = useState<MessageChannel>('EMAIL');
  const [customSubject, setCustomSubject] = useState('');
  const [customBody, setCustomBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchMessagesAndDependencies = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const [msgList, contactList, tmplList] = await Promise.all([
        api.getMessages(filterChannel !== 'ALL' ? filterChannel : undefined, filterStatus !== 'ALL' ? filterStatus : undefined),
        api.getContacts(0, 100).catch(() => []),
        api.getTemplates().catch(() => []),
      ]);
      setMessages(msgList);
      setContacts(contactList);
      setTemplates(tmplList);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isBackendOffline) {
        setErrorMsg('The PostgreSQL database is currently offline. Start PostgreSQL on port 5432.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to retrieve message records');
      }
    } finally {
      setIsLoading(false);
    }
  }, [filterChannel, filterStatus]);

  useEffect(() => {
    fetchMessagesAndDependencies();
  }, [fetchMessagesAndDependencies]);

  const totalPages = Math.max(1, Math.ceil(messages.length / pageSize));
  const paginatedMessages = useMemo(
    () => messages.slice(page * pageSize, (page + 1) * pageSize),
    [messages, page, pageSize]
  );

  // Handle template selection in schedule modal
  const handleTemplateSelection = (tmplId: string, channel: MessageChannel, contactId: number | '') => {
    setSelectedTemplateId(tmplId);
    const targetContact = contacts.find((c) => c.id === contactId);
    const contactName = targetContact?.name || 'Recruiter';
    const companyName = targetContact?.company?.name || 'Company';

    if (tmplId === 'default') {
      if (channel === 'EMAIL') {
        setCustomSubject(`Inquiry regarding open opportunities at ${companyName}`);
        setCustomBody(`Hi ${contactName},\n\nI hope this email finds you well!\n\nI am reaching out to express my interest in relevant software engineering roles at ${companyName}.\n\nBest regards,\nCandidate`);
      } else {
        setCustomSubject('');
        setCustomBody(`Hi ${contactName}, hope you're having a great day! I noticed open opportunities at ${companyName} and would love to connect briefly. Thank you!`);
      }
      return;
    }

    const found = templates.find((t) => String(t.id) === tmplId);
    if (found) {
      setCustomSubject(
        (found.subject || '')
          .replace(/\{\{contactName\}\}/gi, contactName)
          .replace(/\{\{companyName\}\}/gi, companyName)
          .replace(/\{\{candidateName\}\}/gi, 'Candidate')
      );
      setCustomBody(
        found.body
          .replace(/\$\{\{?RECRUITER_NAME\}?\}|\{\{contactName\}\}/gi, contactName)
          .replace(/\$\{\{?COMPANY_NAME\}?\}|\{\{companyName\}\}/gi, companyName)
          .replace(/\$\{\{?CANDIDATE_NAME\}?\}|\{\{candidateName\}\}/gi, 'Candidate')
          .replace(/\$\{\{?CANDIDATE_SKILLS\}?\}|\{\{matchingSkills\}\}/gi, 'Full-Stack Development, React, Next.js, Java')
          .replace(/\$\{\{?TOTAL_EXPERIENCE\}?\}|\{\{experienceYears\}\}/gi, '4+')
          .replace(/\$\{\{?RESUME_LINK\}?\}|\{\{portfolioUrl\}\}/gi, 'https://drive.google.com/resume')
      );
    }
  };

  const handleScheduleMessage = async () => {
    if (!selectedContactId) {
      error('Missing Contact', 'Please select a recruiter contact.');
      return;
    }
    setIsSubmitting(true);
    try {
      const newMsg = await api.scheduleMessage({
        contactId: Number(selectedContactId),
        channel: selectedChannel,
        subject: selectedChannel === 'EMAIL' ? customSubject : undefined,
        messageBody: customBody,
      });
      setMessages((prev) => [newMsg, ...prev]);
      success('Message Scheduled', `Scheduled ${selectedChannel} outreach in AutoBot queue.`);
      setIsScheduleOpen(false);
    } catch (err: unknown) {
      error('Failed to Schedule', err instanceof Error ? err.message : 'Scheduling failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelMessage = async (id: number) => {
    try {
      const updated = await api.cancelMessage(id);
      setMessages((prev) => prev.map((m) => (m.id === id ? updated : m)));
      success('Message Cancelled', `Message #${id} marked as CANCELLED.`);
    } catch (err: unknown) {
      error('Could not cancel', err instanceof Error ? err.message : 'Failed to cancel message');
    }
  };

  const handleRetryMessage = async (id: number) => {
    try {
      const updated = await api.retryMessage(id);
      setMessages((prev) => prev.map((m) => (m.id === id ? updated : m)));
      success('Dispatch Executed', `Message #${id} marked as SENT.`);
    } catch (err: unknown) {
      error('Retry Failed', err instanceof Error ? err.message : 'Failed to dispatch message');
    }
  };

  return (
    <AppLayout
      title="Outreach & Message Center"
      subtitle="Scheduled and dispatched outreach messages to recruiter contacts"
      onRefresh={fetchMessagesAndDependencies}
      isRefreshing={isLoading}
    >
      <div className="space-y-6">
        {/* Error notice */}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center justify-between">
            <p className="text-xs">{errorMsg}</p>
            <Button variant="outline" size="sm" onClick={fetchMessagesAndDependencies}>
              Retry
            </Button>
          </div>
        )}

        {/* Top Header Actions & Filter Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={filterChannel}
              onChange={(e) => setFilterChannel(e.target.value as any)}
              className="text-xs px-3.5 py-2 rounded-xl border border-white/10 bg-[#1e293b] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
            >
              <option value="ALL">All Channels</option>
              <option value="EMAIL">Email</option>
              <option value="WHATSAPP">WhatsApp</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="text-xs px-3.5 py-2 rounded-xl border border-white/10 bg-[#1e293b] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
            >
              <option value="ALL">All Statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="SENT">Sent</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>

          <Button
            variant="primary"
            onClick={() => {
              setIsScheduleOpen(true);
              handleTemplateSelection(selectedTemplateId, selectedChannel, selectedContactId);
            }}
            className="gap-2 text-xs"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Schedule Outreach</span>
          </Button>
        </div>

        {/* Messages Table Card */}
        <Card className="overflow-hidden">
          <div className="table-responsive overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm min-w-[700px]">
              <thead>
                <tr className="border-b border-white/10 bg-[#0f172a]/60 text-[#94a3b8]">
                  <th className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider">Contact</th>
                  <th className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider">Channel</th>
                  <th className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider">Subject</th>
                  <th className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider">Scheduled For</th>
                  <th className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-xs uppercase tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-[#94a3b8]">
                      <div className="flex items-center justify-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin text-[#3b82f6]" />
                        <span>Loading messages...</span>
                      </div>
                    </td>
                  </tr>
                ) : messages.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-[#94a3b8]">
                      <MessageSquare className="w-10 h-10 mx-auto text-[#94a3b8]/40 mb-3" />
                      <p className="font-medium text-sm">No outreach messages scheduled or sent yet.</p>
                      <p className="text-xs text-[#94a3b8] mt-1">Click &quot;Schedule Outreach&quot; or reach out from the Contacts page.</p>
                    </td>
                  </tr>
                ) : (
                  paginatedMessages.map((msg) => (
                    <tr key={msg.id} className="hover:bg-white/[0.02] transition-colors">
                      {/* Contact */}
                      <td className="py-4 px-4 font-semibold">
                        {msg.contact?.id ? (
                          <Link
                            href={`/contacts`}
                            className="text-[#3b82f6] hover:underline"
                          >
                            {msg.contact.name}
                          </Link>
                        ) : (
                          <span className="text-[#94a3b8]">N/A</span>
                        )}
                        {msg.contact?.company?.name && (
                          <span className="block text-xs text-[#94a3b8] font-normal">
                            {msg.contact.company.name}
                          </span>
                        )}
                      </td>

                      {/* Channel Badge */}
                      <td className="py-4 px-4">
                        {msg.channel === 'EMAIL' ? (
                          <span className="badge badge-blue">
                            <Mail className="w-3 h-3 mr-1" />
                            EMAIL
                          </span>
                        ) : (
                          <span className="badge badge-yellow">
                            <MessageSquare className="w-3 h-3 mr-1" />
                            WHATSAPP
                          </span>
                        )}
                      </td>

                      {/* Subject */}
                      <td className="py-4 px-4 text-xs text-[#94a3b8] max-w-xs truncate">
                        {msg.subject || 'Application Inquiry'}
                      </td>

                      {/* Scheduled For */}
                      <td className="py-4 px-4 text-xs text-[#94a3b8]">
                        {msg.scheduledAt ? formatDate(msg.scheduledAt) : 'Immediate'}
                      </td>

                      {/* Status Badge */}
                      <td className="py-4 px-4">
                        {msg.status === 'SENT' ? (
                          <span className="badge badge-green">SENT</span>
                        ) : msg.status === 'SCHEDULED' ? (
                          <span className="badge badge-yellow">SCHEDULED</span>
                        ) : msg.status === 'FAILED' ? (
                          <span className="badge badge-red">FAILED</span>
                        ) : msg.status === 'SKIPPED_DUPLICATE' ? (
                          <span className="badge badge-gray">SKIPPED</span>
                        ) : (
                          <span className="badge badge-gray">{msg.status}</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-right space-x-2">
                        {(msg.status === 'SCHEDULED' || msg.status === 'FAILED') && (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => handleRetryMessage(msg.id)}
                            className="p-1.5 h-8 px-2.5 text-xs gap-1"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Send Now</span>
                          </Button>
                        )}
                        {msg.status === 'SCHEDULED' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleCancelMessage(msg.id)}
                            className="p-1.5 h-8 w-8 text-[#94a3b8] hover:text-rose-400 hover:bg-rose-500/10"
                            title="Cancel Message"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {!isLoading && messages.length > 0 && (
          <Pagination
            page={page}
            size={pageSize}
            totalElements={messages.length}
            totalPages={totalPages}
            onPageChange={(nextPage) => setPage(nextPage)}
            onSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(0);
            }}
            sizeOptions={[10, 20, 50, 100]}
            itemLabel="messages"
            isLoading={isLoading}
          />
        )}
      </div>

      {/* Schedule Form Modal */}
      {isScheduleOpen && (
        <Modal
          isOpen={isScheduleOpen}
          onClose={() => setIsScheduleOpen(false)}
          title="Schedule New Outreach Message"
          description="Select target recruiter, message template, and dispatch channel"
          footer={
            <>
              <Button variant="outline" onClick={() => setIsScheduleOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleScheduleMessage}
                isLoading={isSubmitting}
                className="gap-1.5"
              >
                <span>Schedule Outreach</span>
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            {/* Contact Select */}
            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                Select Target Contact *
              </label>
              <select
                value={selectedContactId}
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : '';
                  setSelectedContactId(val);
                  handleTemplateSelection(selectedTemplateId, selectedChannel, val);
                }}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
              >
                <option value="">-- Choose Recruiter Contact --</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.company?.name || 'Company'}) • {c.email || c.phone || 'No direct detail'}
                  </option>
                ))}
              </select>
            </div>

            {/* Template Select */}
            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                Message Template
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => handleTemplateSelection(e.target.value, selectedChannel, selectedContactId)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
              >
                <option value="default">Default Standard Template</option>
                {templates
                  .filter((t) => t.channel === selectedChannel)
                  .map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.name} {t.isDefault ? '(Default)' : ''}
                    </option>
                  ))}
              </select>
            </div>

            {/* Channel Select */}
            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                Outreach Channel *
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChannel('EMAIL');
                    handleTemplateSelection(selectedTemplateId, 'EMAIL', selectedContactId);
                  }}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    selectedChannel === 'EMAIL'
                      ? 'border-[#3b82f6] bg-[#3b82f6]/15 text-[#3b82f6]'
                      : 'border-white/10 text-[#94a3b8] hover:text-white'
                  }`}
                >
                  <Mail className="w-4 h-4" />
                  <span>Email Channel</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChannel('WHATSAPP');
                    handleTemplateSelection(selectedTemplateId, 'WHATSAPP', selectedContactId);
                  }}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    selectedChannel === 'WHATSAPP'
                      ? 'border-[#f59e0b] bg-[#f59e0b]/15 text-[#f59e0b]'
                      : 'border-white/10 text-[#94a3b8] hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>WhatsApp Channel</span>
                </button>
              </div>
            </div>

            {/* Subject (for EMAIL) */}
            {selectedChannel === 'EMAIL' && (
              <div>
                <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                  Subject Line
                </label>
                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  className="w-full text-sm px-3.5 py-2 rounded-xl border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
            )}

            {/* Message Body */}
            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                Message Body
              </label>
              <textarea
                rows={5}
                value={customBody}
                onChange={(e) => setCustomBody(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6] leading-relaxed"
              />
            </div>
          </div>
        </Modal>
      )}
    </AppLayout>
  );
}
