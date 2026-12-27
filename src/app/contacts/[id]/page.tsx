'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { Contact } from '@/types/contact';
import { formatDate, buildMailtoLink, buildWhatsAppLink, buildTelLink } from '@/lib/utils';
import { ArrowLeft, Phone } from 'lucide-react';

export default function ContactDetailPage() {
  const params = useParams<{ id: string }>();
  const contactId = Number(params?.id);
  const { success, error } = useToast();

  const [contact, setContact] = useState<Contact | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchDetail = useCallback(async () => {
    if (!Number.isFinite(contactId) || contactId <= 0) return;
    setIsLoading(true);
    try {
      const data = await api.getContactHistory(contactId);
      setContact(data.contact);
      setHistory(data.history || []);
    } catch (err: unknown) {
      error('Load Failed', err instanceof Error ? err.message : 'Failed to load contact timeline');
    } finally {
      setIsLoading(false);
    }
  }, [contactId, error]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleToggleOptOut = async () => {
    if (!contact) return;
    setIsUpdating(true);
    try {
      const nextOptOut = !contact.doNotContact;
      await api.toggleContactOptOut(contact.id, nextOptOut);
      setContact({ ...contact, doNotContact: nextOptOut });
      success(
        'Status Updated',
        nextOptOut ? 'Marked as Do Not Contact.' : 'Removed Do Not Contact restriction.'
      );
    } catch (err: unknown) {
      error('Update Failed', err instanceof Error ? err.message : 'Could not update status');
    } finally {
      setIsUpdating(false);
    }
  };

  const renderEmail = (email?: string | null) => {
    if (!email || email === '-') return <span className="text-[#94a3b8]">-</span>;
    if (contact?.doNotContact) return <span className="contact-link-disabled">{email}</span>;
    return (
      <a
        href={buildMailtoLink(email, `Opportunities at ${contact?.company?.name || 'your company'}`, `Hi ${contact?.name || 'there'},`)}
        className="contact-link"
      >
        {email}
      </a>
    );
  };

  const renderPhone = (phone?: string | null) => {
    if (!phone || phone === '-') return <span className="text-[#94a3b8]">-</span>;
    if (contact?.doNotContact) return <span className="contact-link-disabled">{phone}</span>;
    const telUrl = buildTelLink(phone);
    const waUrl = buildWhatsAppLink(phone, `Hi ${contact?.name || 'there'},`);
    return (
      <div className="inline-flex items-center gap-2 flex-wrap">
        {waUrl ? (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="contact-link"
          >
            {phone}
          </a>
        ) : (
          <span className="text-[#f8fafc]">{phone}</span>
        )}
        {telUrl && (
          <a
            href={telUrl}
            title={`Call ${phone}`}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#3b82f6]/15 hover:bg-[#3b82f6]/25 border border-[#3b82f6]/40 text-[#60a5fa]"
          >
            <Phone className="w-3 h-3" />
            <span>Call</span>
          </a>
        )}
      </div>
    );
  };

  return (
    <AppLayout
      title={contact?.name || 'Contact Timeline'}
      subtitle={
        contact
          ? `${contact.designation || 'Recruiter'} at ${contact.company?.name || 'Unknown Company'}`
          : 'Contact profile & outreach history'
      }
      onRefresh={fetchDetail}
      isRefreshing={isLoading}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/contacts">
            <Button variant="secondary" size="sm" className="gap-1.5">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Contacts</span>
            </Button>
          </Link>

          {contact && (
            <Button
              variant={contact.doNotContact ? 'primary' : 'danger'}
              size="sm"
              isLoading={isUpdating}
              onClick={handleToggleOptOut}
            >
              {contact.doNotContact ? 'Remove Do Not Contact' : 'Mark Do Not Contact'}
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left: Contact Profile */}
          <Card className="p-5 border-white/10 space-y-3.5 text-sm">
            <h3 className="text-base font-semibold text-[#f8fafc] pb-2 border-b border-white/10">Contact Profile</h3>
            <div>
              <span className="block text-xs text-[#94a3b8]">Company</span>
              {contact?.company?.id ? (
                <Link href={`/companies/${contact.company.id}`} className="text-[#3b82f6] hover:underline font-medium">
                  {contact.company.name}
                </Link>
              ) : (
                <span className="text-[#94a3b8]">-</span>
              )}
            </div>
            <div>
              <span className="block text-xs text-[#94a3b8]">Email</span>
              {renderEmail(contact?.email)}
            </div>
            <div>
              <span className="block text-xs text-[#94a3b8]">Phone</span>
              {renderPhone(contact?.phone)}
            </div>
            <div>
              <span className="block text-xs text-[#94a3b8]">Normalized Email</span>
              {renderEmail(contact?.normalizedEmail)}
            </div>
            <div>
              <span className="block text-xs text-[#94a3b8]">Normalized Phone</span>
              {renderPhone(contact?.normalizedPhone)}
            </div>
            <div>
              <span className="block text-xs text-[#94a3b8]">Outreach Count</span>
              <span className="text-[#f8fafc] font-semibold">{contact?.contactCount ?? 0}</span>
            </div>
            <div>
              <span className="block text-xs text-[#94a3b8] mb-1">Do Not Contact Status</span>
              <span className={`badge ${contact?.doNotContact ? 'badge-red' : 'badge-green'}`}>
                {contact?.doNotContact ? 'OPTED OUT' : 'ALLOWED'}
              </span>
            </div>
            <div>
              <span className="block text-xs text-[#94a3b8]">Created At</span>
              <span className="text-[#cbd5e1] text-xs">{contact?.createdAt ? formatDate(contact.createdAt) : '-'}</span>
            </div>
            <div>
              <span className="block text-xs text-[#94a3b8]">Updated At</span>
              <span className="text-[#cbd5e1] text-xs">{contact?.updatedAt ? formatDate(contact.updatedAt) : '-'}</span>
            </div>
          </Card>

          {/* Right: Communication Timeline */}
          <Card className="lg:col-span-2 p-5 border-white/10 space-y-4">
            <h3 className="text-base font-semibold text-[#f8fafc]">Communication Timeline</h3>
            <div className="table-responsive">
              <table className="w-full text-sm border-collapse min-w-[520px]">
                <thead>
                  <tr className="bg-[#0f172a]/70 text-[#94a3b8] text-left border-b border-white/10">
                    <th className="px-4 py-2.5 font-semibold">Date</th>
                    <th className="px-4 py-2.5 font-semibold">Channel</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Subject / Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {history.map((msg) => (
                    <tr key={msg.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-2.5 text-xs text-[#94a3b8] whitespace-nowrap">
                        {msg.createdAt ? formatDate(msg.createdAt) : '-'}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`badge ${msg.channel === 'EMAIL' ? 'badge-blue' : 'badge-yellow'}`}>
                          {msg.channel}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`badge ${
                            msg.status === 'SENT'
                              ? 'badge-green'
                              : msg.status === 'SKIPPED_DUPLICATE'
                              ? 'badge-gray'
                              : msg.status === 'FAILED'
                              ? 'badge-red'
                              : 'badge-yellow'
                          }`}
                        >
                          {msg.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[#cbd5e1]">
                        {msg.subject || msg.errorMessage || '-'}
                      </td>
                    </tr>
                  ))}
                  {!isLoading && history.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-xs text-[#94a3b8]">
                        No communication history recorded for this contact yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
