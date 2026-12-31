'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { Contact } from '@/types/contact';
import { MessageTemplate } from '@/types/message';
import { formatDate, buildMailtoLink, buildWhatsAppLink, formatWhatsAppDigits, buildTelLink } from '@/lib/utils';
import {
  Users,
  Clock,
  MailCheck,
  CheckCheck,
  EyeOff,
  Search,
  X,
  FileText,
  UserPlus,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  FileCheck,
  Briefcase,
  ExternalLink,
  Calendar,
  RefreshCw,
  Eye,
  RotateCcw,
  History,
  Send,
  Check,
  Circle,
  UserX,
  Copy,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface OutreachItem {
  contact: Contact;
  ignored: boolean;
  ignoredAt: string | null;
  jobId: number | null;
  postTitle: string | null;
  postContent: string | null;
  postUrl: string | null;
  postDate: string | null;
}

function resolveVars(
  text: string,
  item: OutreachItem,
  cp?: {
    fullName?: string;
    email?: string;
    phone?: string;
    totalExperienceYears?: string | number;
    skills?: string;
    linkedinProfile?: string;
    githubUrl?: string;
    portfolioUrl?: string;
    currentRole?: string;
    location?: string;
  } | null,
  resumeTitle?: string | null
): string {
  const c = item.contact;
  const name = c.name?.trim() || 'there';
  const company = c.company?.name || 'your company';
  const jobTitle = item.postTitle || 'open opportunities';
  return text
    .replace(/\$\{\{RECRUITER_NAME\}\}|\{\{contactName\}\}|\{\{name\}\}/gi, name)
    .replace(/\$\{\{COMPANY_NAME\}\}|\{\{companyName\}\}|\{\{company\}\}/gi, company)
    .replace(/\$\{\{JOB_TITLE\}\}|\{\{jobTitle\}\}/gi, jobTitle)
    .replace(/\$\{\{CANDIDATE_NAME\}\}/gi, cp?.fullName || 'Candidate')
    .replace(/\$\{\{CANDIDATE_PHONE\}\}/gi, cp?.phone || '')
    .replace(/\$\{\{CANDIDATE_EMAIL\}\}/gi, cp?.email || '')
    .replace(/\$\{\{TOTAL_EXPERIENCE\}\}/gi, cp?.totalExperienceYears !== undefined && cp?.totalExperienceYears !== '' ? `${cp.totalExperienceYears} years` : '')
    .replace(/\$\{\{CANDIDATE_SKILLS\}\}/gi, cp?.skills || '')
    .replace(/\$\{\{LINKEDIN_URL\}\}/gi, cp?.linkedinProfile || '')
    .replace(/\$\{\{GITHUB_URL\}\}/gi, cp?.githubUrl || '')
    .replace(/\$\{\{PORTFOLIO_URL\}\}/gi, cp?.portfolioUrl || '')
    .replace(/\$\{\{CURRENT_ROLE\}\}/gi, cp?.currentRole || '')
    .replace(/\$\{\{LOCATION\}\}/gi, cp?.location || '')
    .replace(/\$\{\{RESUME_LINK\}\}/gi, resumeTitle || 'Resume available upon request');
}

function ContactsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { success, error } = useToast();

  const initialFilter = (['all', 'pending', 'email_sent', 'whatsapp_sent', 'ignored'].includes(
    (searchParams.get('filter') || '').toLowerCase()
  )
    ? (searchParams.get('filter') || 'all').toLowerCase()
    : 'all') as 'all' | 'pending' | 'email_sent' | 'whatsapp_sent' | 'ignored';
  const initialSearch = searchParams.get('search') || '';
  const initialPage = Math.max(0, parseInt(searchParams.get('page') || '0', 10) || 0);
  const rawSize = parseInt(searchParams.get('size') || '20', 10) || 20;
  const initialSize = [10, 20, 50, 100].includes(rawSize) ? rawSize : 20;

  const [items, setItems] = useState<OutreachItem[]>([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, emailSent: 0, whatsappSent: 0, ignored: 0 });
  const [pagination, setPagination] = useState({ page: initialPage, size: initialSize, totalElements: 0, totalPages: 1, numberOfElements: 0 });
  const [activeEmailTemplate, setActiveEmailTemplate] = useState<MessageTemplate | null>(null);
  const [activeWhatsappTemplate, setActiveWhatsappTemplate] = useState<MessageTemplate | null>(null);
  const [activeResume, setActiveResume] = useState<{ id: number; title: string; fileType: string; isDefault: boolean } | null>(null);
  const [candidateProfile, setCandidateProfile] = useState<any>(null);

  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'email_sent' | 'whatsapp_sent' | 'ignored'>(initialFilter);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialSize);

  // Sync URL query params so refresh / Back preserves page, size, filter, and search
  useEffect(() => {
    const qs = new URLSearchParams();
    if (activeFilter !== 'all') qs.set('filter', activeFilter);
    if (searchQuery) qs.set('search', searchQuery);
    if (page > 0) qs.set('page', String(page));
    if (pageSize !== 20) qs.set('size', String(pageSize));
    const queryStr = qs.toString();
    router.replace(queryStr ? `/contacts?${queryStr}` : '/contacts', { scroll: false });
  }, [activeFilter, searchQuery, page, pageSize, router]);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modals
  const [postModalItem, setPostModalItem] = useState<OutreachItem | null>(null);
  const [previewItem, setPreviewItem] = useState<OutreachItem | null>(null);
  const [previewTab, setPreviewTab] = useState<'EMAIL' | 'WHATSAPP'>('EMAIL');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSavingContact, setIsSavingContact] = useState(false);
  const [confirmSentPrompt, setConfirmSentPrompt] = useState<{ item: OutreachItem; channel: 'EMAIL' | 'WHATSAPP' } | null>(null);
  const [isMarkingSent, setIsMarkingSent] = useState(false);
  const [smtpConfigured, setSmtpConfigured] = useState<boolean>(false);
  const [showDirectButton, setShowDirectButton] = useState<boolean>(true);
  const [sendingDirectId, setSendingDirectId] = useState<number | null>(null);
  const [newContact, setNewContact] = useState({
    name: '',
    companyName: '',
    designation: '',
    email: '',
    phone: '',
    linkedinUrl: '',
    doNotContact: false,
  });

  const fetchOutreach = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.getContactsOutreach({
        filter: activeFilter,
        search: searchQuery,
        page,
        size: pageSize,
      });
      setItems(data.items || []);
      setCounts(data.counts || { total: 0, pending: 0, emailSent: 0, whatsappSent: 0, ignored: 0 });
      setPagination(data.pagination || { page: 0, size: pageSize, totalElements: 0, totalPages: 1, numberOfElements: 0 });
      setActiveEmailTemplate(data.activeEmailTemplate || null);
      setActiveWhatsappTemplate(data.activeWhatsappTemplate || null);
      setActiveResume(data.activeResume || null);
      setCandidateProfile(data.candidateProfile || null);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load recruiter outreach directory');
    } finally {
      setIsLoading(false);
    }
  }, [activeFilter, searchQuery, page, pageSize]);

  useEffect(() => {
    fetchOutreach();
  }, [fetchOutreach]);

  useEffect(() => {
    api.getEmailSettings()
      .then((cfg) => {
        setSmtpConfigured(Boolean(cfg?.configured));
        setShowDirectButton(cfg?.showDirectButton !== false);
      })
      .catch(() => {
        setSmtpConfigured(false);
        setShowDirectButton(true);
      });
  }, []);

  const handleFilterChange = (f: typeof activeFilter) => {
    setActiveFilter(f);
    setPage(0);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(0);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setSearchQuery('');
    setPage(0);
  };

  const isHtmlText = (text: string) => /<[a-z][\s\S]*>/i.test(text || '');

  const stripHtmlTags = (html: string) =>
    html
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
      .replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  const getEmailData = (item: OutreachItem) => {
    const rawSub =
      activeEmailTemplate?.subject ||
      'Reaching out regarding open opportunities at ${{COMPANY_NAME}}';
    const rawBody =
      activeEmailTemplate?.body ||
      'Hi ${{RECRUITER_NAME}},\n\nI hope you are doing well!\n\nI came across your profile and would love to explore opportunities at ${{COMPANY_NAME}}.\n\nBest regards,\nCandidate';
    const subject = resolveVars(rawSub, item, candidateProfile, activeResume?.title);
    const body = resolveVars(rawBody, item, candidateProfile, activeResume?.title);
    const isHtml = isHtmlText(body);
    const plainBody = isHtml ? stripHtmlTags(body) : body;
    const email = item.contact.email?.trim() || '';
    const mailtoUrl = email && email !== '-' ? buildMailtoLink(email, subject, plainBody) : '';
    return { subject, body, plainBody, isHtml, mailtoUrl, email };
  };

  const handleSendDirectEmail = async (item: OutreachItem) => {
    const emailData = getEmailData(item);
    if (!emailData.email) return;

    if (!smtpConfigured) {
      error('Email Not Configured', 'Please add your Gmail App Password in Settings first.');
      return;
    }

    setSendingDirectId(item.contact.id);
    try {
      const res = await api.sendDirectContactEmail(item.contact.id, {
        to: emailData.email,
        subject: emailData.subject,
        body: emailData.body,
        templateId: activeEmailTemplate?.id ?? null,
        jobId: item.jobId ?? null,
      });
      applyLocalStatusUpdate(item, 'EMAIL', true);
      success(
        'Email Sent Directly',
        `${emailData.email} sent from ${res.from}${res.attachedResume ? ' (with resume)' : ''}.`
      );
    } catch (err: unknown) {
      error('Direct Send Failed', err instanceof Error ? err.message : 'Could not send email');
    } finally {
      setSendingDirectId(null);
    }
  };

  const handleCopyFormattedHtml = async (html: string, plainText: string) => {
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([plainText], { type: 'text/plain' }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(html);
      }
      setCopiedField('Formatted HTML');
      setTimeout(() => setCopiedField(null), 1800);
      success('Styled HTML Copied', 'Paste (Ctrl+V) directly into Gmail Compose.');
    } catch {
      handleCopy('Email Body', html);
    }
  };

  const getWhatsappData = (item: OutreachItem) => {
    const rawBody =
      activeWhatsappTemplate?.body ||
      'Hi ${{RECRUITER_NAME}}, I noticed open roles at ${{COMPANY_NAME}} and would love to connect.';
    const body = resolveVars(rawBody, item, candidateProfile, activeResume?.title);
    const phone = item.contact.phone?.trim() || '';
    const waDigits = formatWhatsAppDigits(phone);
    const whatsappUrl = waDigits ? buildWhatsAppLink(phone, body) : '';
    return { body, whatsappUrl, phone, waDigits };
  };

  const hasValidField = (val?: string | null) => {
    const t = val?.trim() || '';
    return t.length > 0 && t !== '-';
  };

  const isPendingOutreach = (c: { email?: string | null; phone?: string | null; emailSent?: boolean; whatsappSent?: boolean }) =>
    (hasValidField(c.email) && !c.emailSent) || (hasValidField(c.phone) && !c.whatsappSent);

  const matchesActiveFilter = (
    c: { email?: string | null; phone?: string | null; emailSent?: boolean; whatsappSent?: boolean },
    ignored: boolean
  ) => {
    if (activeFilter === 'ignored') return ignored;
    if (ignored) return false;
    if (activeFilter === 'pending') return isPendingOutreach(c);
    if (activeFilter === 'email_sent') return Boolean(c.emailSent);
    if (activeFilter === 'whatsapp_sent') return Boolean(c.whatsappSent);
    return true;
  };

  const applyLocalStatusUpdate = (item: OutreachItem, channel: 'EMAIL' | 'WHATSAPP', nextSent: boolean) => {
    const prevContact = item.contact;
    const prevPending = !item.ignored && isPendingOutreach(prevContact);
    const updatedContact =
      channel === 'EMAIL'
        ? { ...prevContact, emailSent: nextSent }
        : { ...prevContact, whatsappSent: nextSent };
    const nextPending = !item.ignored && isPendingOutreach(updatedContact);
    const stillVisible = matchesActiveFilter(updatedContact, item.ignored);

    setItems((prev) =>
      stillVisible
        ? prev.map((entry) =>
            entry.contact.id === item.contact.id ? { ...entry, contact: updatedContact } : entry
          )
        : prev.filter((entry) => entry.contact.id !== item.contact.id)
    );

    if (!item.ignored) {
      setCounts((prev) => ({
        ...prev,
        pending: Math.max(0, prev.pending + (nextPending ? 1 : 0) - (prevPending ? 1 : 0)),
        emailSent:
          channel === 'EMAIL'
            ? Math.max(0, prev.emailSent + (nextSent ? 1 : -1))
            : prev.emailSent,
        whatsappSent:
          channel === 'WHATSAPP'
            ? Math.max(0, prev.whatsappSent + (nextSent ? 1 : -1))
            : prev.whatsappSent,
      }));
    }

    if (!stillVisible) {
      setPagination((prev) => {
        const nextTotal = Math.max(0, prev.totalElements - 1);
        return {
          ...prev,
          totalElements: nextTotal,
          totalPages: Math.max(1, Math.ceil(nextTotal / Math.max(1, prev.size))),
          numberOfElements: Math.max(0, prev.numberOfElements - 1),
        };
      });
    }
  };

  const applyLocalIgnoreUpdate = (item: OutreachItem, nextIgnored: boolean) => {
    const prevPending = !item.ignored && isPendingOutreach(item.contact);
    const nextPending = !nextIgnored && isPendingOutreach(item.contact);
    const stillVisible = matchesActiveFilter(item.contact, nextIgnored);

    setItems((prev) =>
      stillVisible
        ? prev.map((entry) =>
            entry.contact.id === item.contact.id
              ? { ...entry, ignored: nextIgnored, ignoredAt: nextIgnored ? new Date().toISOString() : null }
              : entry
          )
        : prev.filter((entry) => entry.contact.id !== item.contact.id)
    );

    setCounts((prev) => ({
      total: Math.max(0, prev.total + (nextIgnored ? -1 : 1)),
      pending: Math.max(0, prev.pending + (nextPending ? 1 : 0) - (prevPending ? 1 : 0)),
      emailSent: item.contact.emailSent
        ? Math.max(0, prev.emailSent + (nextIgnored ? -1 : 1))
        : prev.emailSent,
      whatsappSent: item.contact.whatsappSent
        ? Math.max(0, prev.whatsappSent + (nextIgnored ? -1 : 1))
        : prev.whatsappSent,
      ignored: Math.max(0, prev.ignored + (nextIgnored ? 1 : -1)),
    }));

    if (!stillVisible) {
      setPagination((prev) => {
        const nextTotal = Math.max(0, prev.totalElements - 1);
        return {
          ...prev,
          totalElements: nextTotal,
          totalPages: Math.max(1, Math.ceil(nextTotal / Math.max(1, prev.size))),
          numberOfElements: Math.max(0, prev.numberOfElements - 1),
        };
      });
    }
  };

  const handleToggleStatus = async (item: OutreachItem, channel: 'EMAIL' | 'WHATSAPP') => {
    const currentSent = channel === 'EMAIL' ? item.contact.emailSent : item.contact.whatsappSent;
    const nextSent = !currentSent;
    try {
      await api.updateContactStatus(item.contact.id, channel, nextSent);
      applyLocalStatusUpdate(item, channel, nextSent);
      success(
        `${channel === 'EMAIL' ? 'Email' : 'WhatsApp'} Updated`,
        `${item.contact.name} marked as ${nextSent ? 'SENT' : 'NOT SENT'}`
      );
    } catch (err: unknown) {
      error('Update Failed', err instanceof Error ? err.message : 'Could not update outreach status');
    }
  };

  const handleOutreachClick = (item: OutreachItem, channel: 'EMAIL' | 'WHATSAPP') => {
    const alreadySent = channel === 'EMAIL' ? item.contact.emailSent : item.contact.whatsappSent;
    if (!alreadySent) {
      setConfirmSentPrompt({ item, channel });
    }
  };

  const handleConfirmMarkSent = async () => {
    if (!confirmSentPrompt) return;
    setIsMarkingSent(true);
    try {
      const { item, channel } = confirmSentPrompt;
      await api.updateContactStatus(item.contact.id, channel, true);
      applyLocalStatusUpdate(item, channel, true);
      success(
        `${channel === 'EMAIL' ? 'Email' : 'WhatsApp'} Marked as Sent`,
        `${item.contact.name} updated to SENT.`
      );
      setConfirmSentPrompt(null);
    } catch (err: unknown) {
      error('Update Failed', err instanceof Error ? err.message : 'Could not update outreach status');
    } finally {
      setIsMarkingSent(false);
    }
  };

  const handleToggleIgnore = async (item: OutreachItem) => {
    const nextIgnored = !item.ignored;
    try {
      await api.toggleContactIgnore(item.contact.id, nextIgnored);
      applyLocalIgnoreUpdate(item, nextIgnored);
      success(
        nextIgnored ? 'Moved to Ignored' : 'Restored',
        `${item.contact.name} ${nextIgnored ? 'moved to Ignored tab.' : 'restored to outreach directory.'}`
      );
    } catch (err: unknown) {
      error('Action Failed', err instanceof Error ? err.message : 'Could not update ignored status');
    }
  };

  const handleCopy = (label: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1800);
    success('Copied', `${label} copied to clipboard`);
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContact.name.trim()) return;
    setIsSavingContact(true);
    try {
      await api.createContact(newContact);
      success('Recruiter Added', `${newContact.name} saved to PostgreSQL.`);
      setIsAddModalOpen(false);
      setNewContact({
        name: '',
        companyName: '',
        designation: '',
        email: '',
        phone: '',
        linkedinUrl: '',
        doNotContact: false,
      });
      fetchOutreach();
    } catch (err: unknown) {
      error('Save Failed', err instanceof Error ? err.message : 'Failed to create contact');
    } finally {
      setIsSavingContact(false);
    }
  };

  // Windowed pagination matching AutoBot (±2 around current)
  const startPage = Math.max(0, pagination.page - 2);
  const endPage = Math.min(Math.max(0, pagination.totalPages - 1), pagination.page + 2);
  const pageNumbers: number[] = [];
  for (let p = startPage; p <= endPage; p++) pageNumbers.push(p);

  const tabs = [
    { key: 'all' as const, label: 'Ready for Outreach', icon: Users, count: counts.total },
    { key: 'pending' as const, label: 'Pending', icon: Clock, count: counts.pending },
    { key: 'email_sent' as const, label: 'Email Sent', icon: MailCheck, count: counts.emailSent },
    { key: 'whatsapp_sent' as const, label: 'WhatsApp Sent', icon: CheckCheck, count: counts.whatsappSent },
    { key: 'ignored' as const, label: 'Ignored', icon: EyeOff, count: counts.ignored },
  ];

  return (
    <AppLayout
      title="Recruiters & Contacts"
      subtitle="Direct 1-click outreach to discovered recruiters via Email & WhatsApp with auto-resolved templates."
      onRefresh={fetchOutreach}
      isRefreshing={isLoading}
    >
      <div className="space-y-5 sm:space-y-6 min-w-0 w-full max-w-full overflow-x-hidden">
        {/* Top Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 min-w-0">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-[#f8fafc] break-words">Recruiter Outreach Directory</h2>
            <p className="text-xs text-[#94a3b8] mt-1">
              Direct 1-click outreach to discovered recruiters via Email, WhatsApp &amp; Phone Call with auto-resolved templates.
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap w-full sm:w-auto">
            <Link href="/templates" className="flex-1 sm:flex-none">
              <Button variant="secondary" size="sm" className="gap-1.5 w-full sm:w-auto min-h-[40px] sm:min-h-[34px]">
                <FileText className="w-4 h-4" />
                <span>Manage Templates</span>
              </Button>
            </Link>
            <Button variant="primary" size="sm" className="gap-1.5 flex-1 sm:flex-none w-full sm:w-auto min-h-[40px] sm:min-h-[34px]" onClick={() => setIsAddModalOpen(true)}>
              <UserPlus className="w-4 h-4" />
              <span>Add Recruiter</span>
            </Button>
          </div>
        </div>

        {/* Active Setup Summary Banner */}
        <div
          className="rounded-xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4 border border-[#3b82f6]/25"
          style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(139,92,246,0.1))' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-[#3b82f6]/20 text-[#60a5fa]">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] uppercase text-[#94a3b8] font-semibold">Active Email Template</div>
              <div className="text-sm font-semibold text-[#f8fafc] truncate">
                {activeEmailTemplate?.name || 'Default Outreach Template'}
              </div>
              <Link href="/templates" className="text-[11px] text-[#3b82f6] hover:underline">
                Change active &rarr;
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-[#25d366]/20 text-[#25d366]">
              <MessageCircle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] uppercase text-[#94a3b8] font-semibold">Active WhatsApp Template</div>
              <div className="text-sm font-semibold text-[#f8fafc] truncate">
                {activeWhatsappTemplate?.name || 'Default Connect Template'}
              </div>
              <Link href="/templates" className="text-[11px] text-[#25d366] hover:underline">
                Change active &rarr;
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-[#a855f7]/20 text-[#c084fc]">
              <FileCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] uppercase text-[#94a3b8] font-semibold">Attached Resume</div>
              <div className="text-sm font-semibold text-[#f8fafc] truncate">
                {activeResume?.title || 'Default Resume'}
              </div>
              <Link href="/settings" className="text-[11px] text-[#c084fc] hover:underline">
                View in Settings &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Filter Bar & Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 min-w-0">
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-0.5 px-0.5 sm:flex-wrap sm:overflow-visible max-w-full">
            {tabs.map((tab) => {
              const isActive = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => handleFilterChange(tab.key)}
                  className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 min-h-[38px] ${isActive
                      ? 'text-white bg-[#3b82f6]/20 border-[#3b82f6]'
                      : 'text-[#94a3b8] bg-white/5 border-white/10 hover:text-white hover:bg-white/10'
                    }`}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${isActive ? 'bg-[#3b82f6] text-white' : 'bg-white/10 text-[#cbd5e1]'
                      }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full lg:w-auto lg:min-w-[340px]">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search recruiter, company, email..."
              className="flex-1 min-w-0 px-3.5 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc] placeholder-[#64748b] focus:outline-none focus:border-[#3b82f6]"
            />
            <Button type="submit" variant="secondary" size="sm" title="Search">
              <Search className="w-4 h-4" />
            </Button>
            {(searchQuery || searchInput) && (
              <Button type="button" variant="secondary" size="sm" onClick={handleClearSearch} title="Clear search">
                <X className="w-4 h-4" />
              </Button>
            )}
          </form>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 flex items-center justify-between text-xs">
            <span>{errorMsg}</span>
            <Button variant="outline" size="sm" onClick={fetchOutreach}>Retry</Button>
          </div>
        )}

        {/* Outreach Cards List */}
        {isLoading ? (
          <div className="p-10 text-center text-sm text-[#94a3b8]">Loading recruiter outreach directory...</div>
        ) : items.length === 0 ? (
          <div className="card p-12 text-center">
            <UserX className="w-12 h-12 text-[#64748b] mx-auto mb-3" />
            <h3 className="text-base font-semibold text-[#f8fafc] mb-1">No Outreach Contacts Found</h3>
            <p className="text-xs text-[#94a3b8] max-w-md mx-auto mb-5">
              Only recruiters who have at least one verified contact method (Email or Mobile Phone) are displayed here.
            </p>
            <Button variant="primary" size="sm" className="gap-1.5" onClick={() => setIsAddModalOpen(true)}>
              <UserPlus className="w-4 h-4" />
              <span>Add New Recruiter</span>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => {
              const c = item.contact;
              const hasEmail = Boolean(c.email && c.email.trim() && c.email.trim() !== '-');
              const hasPhone = Boolean(c.phone && c.phone.trim() && c.phone.trim() !== '-');
              const emailData = getEmailData(item);
              const waData = getWhatsappData(item);
              const initial = (c.name || 'R').trim().charAt(0).toUpperCase();

              return (
                <div
                  key={c.id}
                  id={`card-${c.id}`}
                  className="bg-[#1e293b]/70 border border-white/10 rounded-xl p-3.5 sm:p-5 hover:border-[#3b82f6]/40 transition-all min-w-0 max-w-full overflow-hidden"
                >
                  {/* Card Top: Recruiter Identity */}
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3.5 sm:gap-4 pb-4 mb-4 border-b border-white/10 min-w-0">
                    <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1 max-w-full">
                      <div
                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center font-bold text-white shrink-0"
                        style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)' }}
                      >
                        {initial}
                      </div>
                      <div className="min-w-0 flex-1 max-w-full">
                        <div className="flex items-center gap-2 flex-wrap mb-1 min-w-0 max-w-full">
                          <Link
                            href={`/contacts/${c.id}`}
                            prefetch={false}
                            className="text-sm sm:text-base font-semibold text-[#f8fafc] hover:text-[#60a5fa] transition-colors break-words max-w-full"
                          >
                            {c.name}
                          </Link>
                          {c.company?.name && (
                            <span
                              title={c.company.name}
                              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide bg-blue-500/15 text-[#3b82f6] border border-blue-500/30 max-w-full break-words whitespace-normal leading-snug"
                            >
                              {c.company.name}
                            </span>
                          )}
                          <span className={`badge ${c.doNotContact ? 'badge-red' : 'badge-green'}`}>
                            {c.doNotContact ? 'OPTED OUT' : 'ELIGIBLE'}
                          </span>
                        </div>

                        <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-xs text-[#94a3b8]">
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="w-3.5 h-3.5" />
                            {c.designation || 'Talent Acquisition'}
                          </span>
                          {c.linkedinUrl && (
                            <a
                              href={c.linkedinUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#3b82f6] hover:underline"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              LinkedIn Profile
                            </a>
                          )}
                          {item.postDate && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              Posted {formatDate(item.postDate)}
                            </span>
                          )}
                          {c.createdAt && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              Created {formatDate(c.createdAt)}
                            </span>
                          )}
                          {c.updatedAt && (
                            <span className="inline-flex items-center gap-1">
                              <RefreshCw className="w-3.5 h-3.5" />
                              Updated {formatDate(c.updatedAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="gap-1.5 text-xs"
                        onClick={() => setPostModalItem(item)}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Post</span>
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="gap-1.5 text-xs"
                        onClick={() => {
                          setPreviewItem(item);
                          setPreviewTab(hasEmail ? 'EMAIL' : 'WHATSAPP');
                        }}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview / Copy</span>
                      </Button>
                      <Button
                        variant={item.ignored ? 'primary' : 'secondary'}
                        size="sm"
                        className="gap-1.5 text-xs"
                        onClick={() => handleToggleIgnore(item)}
                      >
                        {item.ignored ? <RotateCcw className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{item.ignored ? 'Restore' : 'Ignore'}</span>
                      </Button>
                      <Link href={`/contacts/${c.id}`} prefetch={false}>
                        <Button variant="secondary" size="sm" title="View Full History">
                          <History className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </div>

                  {/* Channels Grid: Email & WhatsApp Side-by-Side */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Email Channel */}
                    <div
                      className={`rounded-lg p-3.5 sm:p-4 border border-white/10 flex flex-col justify-between gap-3 ${hasEmail ? 'bg-[#0f172a]/50' : 'bg-[#0f172a]/25 opacity-50'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#60a5fa] inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5" />
                          Email Outreach
                        </span>
                        {hasEmail && (
                          <span className={`badge ${c.emailSent ? 'badge-green' : 'badge-gray'}`}>
                            {c.emailSent ? 'SENT' : 'NOT SENT'}
                          </span>
                        )}
                      </div>

                      {hasEmail ? (
                        <a
                          href={emailData.mailtoUrl}
                          onClick={() => handleOutreachClick(item, 'EMAIL')}
                          className="contact-link text-sm font-medium break-all"
                        >
                          {emailData.email}
                        </a>
                      ) : (
                        <div className="text-xs italic text-[#94a3b8]">No email address on file</div>
                      )}

                      {hasEmail && (
                        <div className="flex items-center gap-2 flex-wrap">
                            {showDirectButton && (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                isLoading={sendingDirectId === c.id}
                                disabled={c.doNotContact || sendingDirectId === c.id}
                                onClick={() => handleSendDirectEmail(item)}
                                title={smtpConfigured ? 'Send formatted HTML email directly from your Gmail' : 'Configure Gmail App Password in Settings to enable 1-click send'}
                                className="gap-1.5"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>{smtpConfigured ? 'Send Direct' : 'Send Email (Setup)'}</span>
                              </Button>
                            )}
                            <a
                              href={emailData.mailtoUrl}
                              onClick={() => handleOutreachClick(item, 'EMAIL')}
                              className={showDirectButton ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'}
                              title="Open in default mail app (plain text)"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>Mail App</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(item, 'EMAIL')}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-all cursor-pointer min-h-[34px] ${c.emailSent
                                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                                  : 'bg-white/10 border-white/10 text-[#94a3b8] hover:text-white hover:bg-white/15'
                                }`}
                            >
                              {c.emailSent ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                              <span>{c.emailSent ? 'Email Sent' : 'Mark Sent'}</span>
                            </button>
                        </div>
                      )}
                    </div>

                    {/* WhatsApp Channel */}
                    <div
                      className={`rounded-lg p-3.5 sm:p-4 border border-white/10 flex flex-col justify-between gap-3 ${hasPhone ? 'bg-[#0f172a]/50' : 'bg-[#0f172a]/25 opacity-50'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#25d366] inline-flex items-center gap-1.5">
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp Outreach
                        </span>
                        {hasPhone && (
                          <span className={`badge ${c.whatsappSent ? 'badge-green' : 'badge-gray'}`}>
                            {c.whatsappSent ? 'SENT' : 'NOT SENT'}
                          </span>
                        )}
                      </div>

                      {hasPhone ? (
                        <div className="text-sm font-medium text-[#f8fafc] break-all">
                          <span>{waData.phone}</span>
                          {waData.waDigits && (
                            <span className="text-xs text-[#94a3b8] ml-2">(wa.me/{waData.waDigits})</span>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs italic text-[#94a3b8]">No phone number on file</div>
                      )}

                      {hasPhone && (() => {
                        const telUrl = !c.doNotContact ? buildTelLink(waData.phone) : null;
                        return (
                          <div className="flex items-center gap-2 flex-wrap">
                            {waData.whatsappUrl && (
                              <a
                                href={waData.whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => handleOutreachClick(item, 'WHATSAPP')}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#25d366] hover:bg-[#1eb857] text-white min-h-[40px] sm:min-h-[34px] flex-1 sm:flex-none"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>Open WhatsApp</span>
                              </a>
                            )}
                            {telUrl && (
                              <a
                                href={telUrl}
                                title={`Call ${c.name} (${waData.phone})`}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#3b82f6]/15 hover:bg-[#3b82f6]/25 border border-[#3b82f6]/40 text-[#60a5fa] min-h-[40px] sm:min-h-[34px]"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>Call</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(item, 'WHATSAPP')}
                              className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-all cursor-pointer min-h-[40px] sm:min-h-[34px] ${c.whatsappSent
                                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                                  : 'bg-white/10 border-white/10 text-[#94a3b8] hover:text-white hover:bg-white/15'
                                }`}
                            >
                              {c.whatsappSent ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                              <span>{c.whatsappSent ? 'WhatsApp Sent' : 'Mark Sent'}</span>
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Reusable Mobile-Responsive Pagination */}
            <Pagination
              page={pagination.page}
              size={pagination.size}
              totalElements={pagination.totalElements}
              totalPages={pagination.totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
              onSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(0);
              }}
              sizeOptions={[10, 20, 50, 100]}
              itemLabel="recruiters"
              isLoading={isLoading}
            />
          </div>
        )}
      </div>

      {/* Post Details Modal */}
      <Modal
        isOpen={Boolean(postModalItem)}
        onClose={() => setPostModalItem(null)}
        contentClassName="px-0 py-2 flex flex-col overflow-hidden"
        description={
          postModalItem ? (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#94a3b8]">
              {postModalItem.contact.company?.name && <span>Company: <strong className="text-[#f8fafc]">{postModalItem.contact.company.name}</strong></span>}
              {postModalItem.postDate && <span>Posted: <strong className="text-[#f8fafc]">{formatDate(postModalItem.postDate)}</strong></span>}
            </div>
          ) : undefined
        }
        headerActions={
          postModalItem && (postModalItem.postUrl || postModalItem.jobId) ? (
            <>
              {postModalItem.postUrl && (
                <a href={postModalItem.postUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Original Post</span>
                </a>
              )}
              {postModalItem.jobId && (
                <Link href={`/jobs/${postModalItem.jobId}`} prefetch={false}>
                  <Button variant="secondary" size="sm" className="gap-1.5">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>View Job Record</span>
                  </Button>
                </Link>
              )}
            </>
          ) : undefined
        }
      >
        {postModalItem && (() => {
          const currentIndex = items.findIndex((entry) => entry.contact.id === postModalItem.contact.id);
          const hasPrev = currentIndex > 0;
          const hasNext = currentIndex >= 0 && currentIndex < items.length - 1;
          return (
            <div className="flex flex-col min-h-0 gap-2">
              <div className="flex flex-col min-h-0">
                <div className="flex items-center justify-between gap-2 px-3 mb-1.5">
                  <label className="text-[11px] font-semibold text-[#94a3b8] uppercase">Actual Post Content</label>
                  <Button
                    variant={postModalItem.ignored ? 'secondary' : 'danger'}
                    size="sm"
                    className="gap-1.5"
                    onClick={async () => {
                      const target = postModalItem;
                      const nextItem = hasNext ? items[currentIndex + 1] : null;
                      await handleToggleIgnore(target);
                      setPostModalItem(nextItem);
                    }}
                  >
                    {postModalItem.ignored ? <RotateCcw className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{postModalItem.ignored ? 'Restore' : 'Ignore Post'}</span>
                  </Button>
                </div>
                <div className="whitespace-pre-wrap bg-[#0f172a]/70 border-y border-white/10 px-3 py-2.5 text-xs leading-relaxed max-h-[48vh] overflow-y-auto text-[#f8fafc]">
                  {postModalItem.postContent || 'No linked job post content found for this recruiter.'}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 pt-2 border-t border-white/10 flex-wrap shrink-0">
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!hasPrev}
                    className="gap-1"
                    onClick={() => hasPrev && setPostModalItem(items[currentIndex - 1])}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!hasNext}
                    className="gap-1"
                    onClick={() => hasNext && setPostModalItem(items[currentIndex + 1])}
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setPostModalItem(null)}>Close</Button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Preview / Copy Modal */}
      <Modal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={`Outreach Message Preview — ${previewItem?.contact.name || ''}`}
      >
        {previewItem && (() => {
          const emailData = getEmailData(previewItem);
          const waData = getWhatsappData(previewItem);
          return (
            <div className="space-y-4">
              <div className="flex gap-2 border-b border-white/10 pb-2">
                <Button
                  variant={previewTab === 'EMAIL' ? 'primary' : 'secondary'}
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setPreviewTab('EMAIL')}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Content</span>
                </Button>
                <Button
                  variant={previewTab === 'WHATSAPP' ? 'primary' : 'secondary'}
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setPreviewTab('WHATSAPP')}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Content</span>
                </Button>
              </div>

              {previewTab === 'EMAIL' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#94a3b8] mb-1">RECIPIENT EMAIL</label>
                    <input readOnly value={emailData.email || '-'} className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-xs text-[#f8fafc]" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-[#94a3b8]">SUBJECT LINE</label>
                      <button type="button" onClick={() => handleCopy('Subject', emailData.subject)} className="text-[11px] text-[#60a5fa] hover:underline inline-flex items-center gap-1 cursor-pointer">
                        {copiedField === 'Subject' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        Copy Subject
                      </button>
                    </div>
                    <input readOnly value={emailData.subject} className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-xs text-[#f8fafc]" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                      <label className="text-[11px] font-semibold text-[#94a3b8]">
                        {emailData.isHtml ? 'HTML MESSAGE PREVIEW' : 'MESSAGE BODY'}
                      </label>
                      <div className="flex items-center gap-3">
                        {emailData.isHtml && (
                          <button
                            type="button"
                            onClick={() => handleCopyFormattedHtml(emailData.body, emailData.plainBody)}
                            className="text-[11px] text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedField === 'Formatted HTML' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            Copy Styled HTML
                          </button>
                        )}
                        <button type="button" onClick={() => handleCopy('Email Body', emailData.body)} className="text-[11px] text-[#60a5fa] hover:underline inline-flex items-center gap-1 cursor-pointer">
                          {copiedField === 'Email Body' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {emailData.isHtml ? 'Copy Raw HTML' : 'Copy Body'}
                        </button>
                      </div>
                    </div>
                    {emailData.isHtml ? (
                      <iframe
                        title="Contact Email HTML Preview"
                        srcDoc={`<!doctype html><html><head><meta charset="utf-8"/><style>body{margin:0;padding:12px;background:#ffffff;color:#1e293b;font-family:Arial,Helvetica,sans-serif;font-size:14px;}</style></head><body>${emailData.body}</body></html>`}
                        sandbox=""
                        className="w-full min-h-[240px] rounded-lg border border-white/10 bg-white"
                      />
                    ) : (
                      <textarea readOnly rows={8} value={emailData.body} className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-xs text-[#f8fafc]" />
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#94a3b8] mb-1">RECIPIENT PHONE</label>
                    <input readOnly value={waData.phone || '-'} className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-xs text-[#f8fafc]" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-[#94a3b8]">WHATSAPP MESSAGE</label>
                      <button type="button" onClick={() => handleCopy('WhatsApp Body', waData.body)} className="text-[11px] text-[#25d366] hover:underline inline-flex items-center gap-1 cursor-pointer">
                        {copiedField === 'WhatsApp Body' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        Copy Message
                      </button>
                    </div>
                    <textarea readOnly rows={6} value={waData.body} className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-xs text-[#f8fafc]" />
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Add Recruiter Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Recruiter"
      >
        <form onSubmit={handleAddContact} className="space-y-3">
          <div>
            <label className="block text-xs text-[#94a3b8] mb-1">Name *</label>
            <input required value={newContact.name} onChange={(e) => setNewContact({ ...newContact, name: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94a3b8] mb-1">Company</label>
              <input value={newContact.companyName} onChange={(e) => setNewContact({ ...newContact, companyName: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc]" />
            </div>
            <div>
              <label className="block text-xs text-[#94a3b8] mb-1">Designation</label>
              <input value={newContact.designation} onChange={(e) => setNewContact({ ...newContact, designation: e.target.value })} placeholder="Talent Acquisition" className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc]" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94a3b8] mb-1">Email</label>
              <input type="email" value={newContact.email} onChange={(e) => setNewContact({ ...newContact, email: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc]" />
            </div>
            <div>
              <label className="block text-xs text-[#94a3b8] mb-1">Phone</label>
              <input value={newContact.phone} onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc]" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#94a3b8] mb-1">LinkedIn URL</label>
            <input value={newContact.linkedinUrl} onChange={(e) => setNewContact({ ...newContact, linkedinUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isSavingContact}>Save Recruiter</Button>
          </div>
        </form>
      </Modal>
      {/* Mark as Sent Confirmation Popup */}
      <Modal
        isOpen={Boolean(confirmSentPrompt)}
        onClose={() => {
          if (!isMarkingSent) setConfirmSentPrompt(null);
        }}
        maxWidth="md"
        title={
          confirmSentPrompt?.channel === 'WHATSAPP'
            ? 'Mark WhatsApp as Sent?'
            : 'Mark Email as Sent?'
        }
        description={
          confirmSentPrompt
            ? `Confirm your outreach status for ${confirmSentPrompt.item.contact.name}`
            : undefined
        }
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isMarkingSent}
              onClick={() => setConfirmSentPrompt(null)}
            >
              Not Yet
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              isLoading={isMarkingSent}
              onClick={handleConfirmMarkSent}
              className={
                confirmSentPrompt?.channel === 'WHATSAPP'
                  ? 'gap-1.5 bg-[#25d366] hover:bg-[#1eb857] border-transparent text-white'
                  : 'gap-1.5'
              }
            >
              <Check className="w-3.5 h-3.5" />
              <span>Yes, Mark as Sent</span>
            </Button>
          </>
        }
      >
        {confirmSentPrompt && (
          <div className="space-y-3 text-sm text-[#cbd5e1]">
            <p>
              Did you send the{' '}
              <strong
                className={
                  confirmSentPrompt.channel === 'WHATSAPP'
                    ? 'text-[#25d366]'
                    : 'text-[#60a5fa]'
                }
              >
                {confirmSentPrompt.channel === 'WHATSAPP' ? 'WhatsApp' : 'Email'}
              </strong>{' '}
              message to{' '}
              <strong className="text-[#f8fafc]">
                {confirmSentPrompt.item.contact.name}
              </strong>
              {confirmSentPrompt.item.contact.company?.name
                ? ` (${confirmSentPrompt.item.contact.company.name})`
                : ''}
              ?
            </p>
            <p className="text-xs text-[#94a3b8]">
              Clicking &ldquo;Yes, Mark as Sent&rdquo; will update this contact&apos;s badge to{' '}
              <span className="text-emerald-400 font-semibold">SENT</span> and log it in your outreach history.
            </p>
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}

export default function ContactsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0f172a]" />}>
      <ContactsPageContent />
    </Suspense>
  );
}
