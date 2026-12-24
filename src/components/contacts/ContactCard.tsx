'use client';

import React, { useState } from 'react';
import { Contact } from '@/types/contact';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { formatDate, formatRelativeTime } from '@/lib/utils';
import {
  Mail,
  Phone,
  Building,
  User,
  MessageCircle,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { WhatsAppModal } from '../jobs/WhatsAppModal';
import { EmailModal } from '../jobs/EmailModal';
import { api } from '@/lib/api';
import { useToast } from '../ui/Toast';

interface ContactCardProps {
  contact: Contact;
  onContactUpdated?: (updatedContact: Contact) => void;
}

export function ContactCard({ contact, onContactUpdated }: ContactCardProps) {
  const { success, error } = useToast();
  const [currentContact, setCurrentContact] = useState<Contact>(contact);
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [isEmailOpen, setIsEmailOpen] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  const handleStatusChange = async (channel: 'EMAIL' | 'WHATSAPP') => {
    setIsTogglingStatus(true);
    const currentlySent = channel === 'EMAIL' ? currentContact.emailSent : currentContact.whatsappSent;
    const newSent = !currentlySent;

    try {
      const res = await api.updateContactStatus(currentContact.id, channel, newSent);
      const updated: Contact = {
        ...currentContact,
        emailSent: res.emailSent,
        whatsappSent: res.whatsappSent,
      };
      setCurrentContact(updated);
      success(
        'Outreach Updated',
        `Marked ${channel} as ${newSent ? 'SENT' : 'PENDING'} for ${currentContact.name}`
      );
      if (onContactUpdated) onContactUpdated(updated);
    } catch (err: unknown) {
      error('Failed to update status', err instanceof Error ? err.message : 'Database update failed');
    } finally {
      setIsTogglingStatus(false);
    }
  };

  return (
    <>
      <Card className="hover:border-white/20 transition-all border-white/10 flex flex-col justify-between">
        <div className="p-5 space-y-3.5">
          {/* Header row: Name, Company, Restrictions */}
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <h4 className="text-sm font-semibold text-[#f8fafc] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-zinc-400" />
                <span>{currentContact.name}</span>
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                <Building className="w-3 h-3 text-zinc-400" />
                <span>{currentContact.company?.name || 'Company Not Linked'}</span>
                {currentContact.designation && <span>• {currentContact.designation}</span>}
              </p>
            </div>

            {/* Verification Status or Do Not Contact */}
            <div className="flex flex-col items-end gap-1">
              {currentContact.doNotContact ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20">
                  <AlertTriangle className="w-3 h-3" />
                  Do Not Contact
                </span>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/10 text-[#cbd5e1]">
                  {currentContact.verificationStatus || 'VERIFIED'}
                </span>
              )}
            </div>
          </div>

          {/* Contact Details: Email & Phone */}
          <div className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300 pt-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 truncate">
                <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="truncate">{currentContact.email || 'No email recorded'}</span>
              </div>
              <button
                onClick={() => handleStatusChange('EMAIL')}
                disabled={isTogglingStatus}
                title="Toggle email sent status"
                className={`text-[11px] px-2 py-0.5 rounded-md font-medium border transition-colors ${
                  currentContact.emailSent
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                    : 'bg-white/5 text-[#94a3b8] border-white/10'
                }`}
              >
                {currentContact.emailSent ? 'Email Sent' : 'Pending'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 truncate">
                <Phone className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="truncate">{currentContact.phone || 'No phone recorded'}</span>
              </div>
              <button
                onClick={() => handleStatusChange('WHATSAPP')}
                disabled={isTogglingStatus}
                title="Toggle WhatsApp sent status"
                className={`text-[11px] px-2 py-0.5 rounded-md font-medium border transition-colors ${
                  currentContact.whatsappSent
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                    : 'bg-white/5 text-[#94a3b8] border-white/10'
                }`}
              >
                {currentContact.whatsappSent ? 'WA Sent' : 'Pending'}
              </button>
            </div>
          </div>

          {/* Timestamps */}
          <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1">
            <span>
              {currentContact.lastContactedAt ? (
                `Last contacted ${formatRelativeTime(currentContact.lastContactedAt)}`
              ) : (
                `Added ${formatDate(currentContact.createdAt)}`
              )}
            </span>
            {currentContact.linkedinUrl && (
              <a
                href={currentContact.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#60a5fa] hover:underline inline-flex items-center gap-0.5"
              >
                <span>LinkedIn</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
        </div>

        {/* Footer Outreach Actions */}
        <div className="p-3 bg-[#0f172a]/60 border-t border-white/10 rounded-b-xl flex items-center justify-between gap-2">
          {currentContact.doNotContact ? (
            <div className="flex-1 py-1 text-center text-xs text-rose-400/80 italic bg-rose-500/10 rounded-lg border border-rose-500/20">
              Opted out of outreach
            </div>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsWhatsAppOpen(true)}
                className="flex-1 text-xs gap-1.5 text-emerald-400 hover:bg-emerald-500/10 border-white/10"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEmailOpen(true)}
                className="flex-1 text-xs gap-1.5 text-blue-400 hover:bg-blue-500/10 border-white/10"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </Button>
            </>
          )}
        </div>
      </Card>

      {/* Modals */}
      <WhatsAppModal
        isOpen={isWhatsAppOpen}
        onClose={() => setIsWhatsAppOpen(false)}
        contactId={currentContact.id}
        contactName={currentContact.name}
        contactPhone={currentContact.phone || ''}
        companyName={currentContact.company?.name || 'Company'}
        onSentSuccess={() => {
          setCurrentContact((prev) => ({ ...prev, whatsappSent: true }));
          if (onContactUpdated) onContactUpdated({ ...currentContact, whatsappSent: true });
        }}
      />

      <EmailModal
        isOpen={isEmailOpen}
        onClose={() => setIsEmailOpen(false)}
        contactId={currentContact.id}
        contactName={currentContact.name}
        contactEmail={currentContact.email || ''}
        companyName={currentContact.company?.name || 'Company'}
        onSentSuccess={() => {
          setCurrentContact((prev) => ({ ...prev, emailSent: true }));
          if (onContactUpdated) onContactUpdated({ ...currentContact, emailSent: true });
        }}
      />
    </>
  );
}
