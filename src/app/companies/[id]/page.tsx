'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { Job } from '@/types/job';
import { Contact } from '@/types/contact';
import { buildMailtoLink, buildWhatsAppLink, getJobStatusBadge } from '@/lib/utils';
import {
  ArrowLeft,
  Globe,
  MapPin,
  ExternalLink,
  Briefcase,
  Users,
  Mail,
  Phone,
} from 'lucide-react';

export default function CompanyDetailPage() {
  const params = useParams<{ id: string }>();
  const companyId = Number(params?.id);

  const [company, setCompany] = useState<any>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    if (!Number.isFinite(companyId) || companyId <= 0) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.getCompanyById(companyId);
      setCompany(data.company);
      setJobs(data.jobs);
      setContacts(data.contacts);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load company profile');
    } finally {
      setIsLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  return (
    <AppLayout
      title={company?.name || 'Company Profile'}
      subtitle={company ? `Normalized: ${company.normalizedName || '-'}` : 'Company details'}
      onRefresh={fetchDetail}
      isRefreshing={isLoading}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link href="/companies">
            <Button variant="outline" size="sm" className="gap-1.5">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Companies</span>
            </Button>
          </Link>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        {company && (company.location || company.website || company.linkedinUrl) && (
          <Card className="p-5 border-white/10">
            <div className="flex flex-wrap gap-6 text-sm">
              {company.location && (
                <div className="flex items-center gap-2 text-[#cbd5e1]">
                  <MapPin className="w-4 h-4 text-[#94a3b8]" />
                  <span>{company.location}</span>
                </div>
              )}
              {company.website && (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-[#3b82f6] hover:underline break-all"
                >
                  <Globe className="w-4 h-4 shrink-0" />
                  <span>{company.website}</span>
                </a>
              )}
              {company.linkedinUrl && (
                <a
                  href={company.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-[#3b82f6] hover:underline"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>LinkedIn Page</span>
                </a>
              )}
            </div>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Jobs Discovered */}
          <Card className="p-5 border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#f8fafc] flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#3b82f6]" />
                <span>Jobs Discovered at Company ({jobs.length})</span>
              </h3>
            </div>
            <div className="table-responsive">
              <table className="w-full text-sm border-collapse min-w-[380px]">
                <thead>
                  <tr className="bg-[#0f172a]/70 text-[#94a3b8] text-left border-b border-white/10">
                    <th className="px-3 py-2.5 font-semibold">Title</th>
                    <th className="px-3 py-2.5 font-semibold">Match</th>
                    <th className="px-3 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {jobs.map((job) => {
                    const badge = getJobStatusBadge(job.status);
                    return (
                      <tr key={job.id} className="hover:bg-white/[0.02]">
                        <td className="px-3 py-2.5">
                          <Link
                            href={`/jobs/${job.id}`}
                            className="text-[#60a5fa] hover:underline font-medium"
                          >
                            {job.title}
                          </Link>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={
                              (job.matchScore || 0) >= 75
                                ? 'text-emerald-400 font-bold'
                                : 'text-[#94a3b8]'
                            }
                          >
                            {job.matchScore ?? 0}%
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.bg} ${badge.text} ${badge.border}`}>
                            {badge.label || job.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {jobs.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-3 py-6 text-center text-[#94a3b8] text-xs">
                        No jobs discovered for this company yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Recruiter Contacts */}
          <Card className="p-5 border-white/10 space-y-4">
            <h3 className="text-sm font-semibold text-[#f8fafc] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#8b5cf6]" />
              <span>Recruiter Contacts at Company ({contacts.length})</span>
            </h3>
            <div className="table-responsive">
              <table className="w-full text-sm border-collapse min-w-[380px]">
                <thead>
                  <tr className="bg-[#0f172a]/70 text-[#94a3b8] text-left border-b border-white/10">
                    <th className="px-3 py-2.5 font-semibold">Name</th>
                    <th className="px-3 py-2.5 font-semibold">Designation</th>
                    <th className="px-3 py-2.5 font-semibold">Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {contacts.map((c) => {
                    const emailUrl =
                      c.email && c.email !== '-' && !c.doNotContact
                        ? buildMailtoLink(
                            c.email,
                            `Interested in opportunities at ${company?.name || 'your company'}`,
                            `Hi ${c.name || 'there'},\n\nI would love to connect regarding open opportunities at ${company?.name || 'your company'}.`
                          )
                        : null;
                    const waUrl =
                      c.phone && c.phone !== '-' && !c.doNotContact
                        ? buildWhatsAppLink(
                            c.phone,
                            `Hi ${c.name || 'there'}, I would love to connect regarding opportunities at ${company?.name || 'your company'}.`
                          )
                        : null;

                    return (
                      <tr key={c.id} className="hover:bg-white/[0.02]">
                        <td className="px-3 py-2.5 font-medium text-[#f8fafc]">
                          {c.name}
                        </td>
                        <td className="px-3 py-2.5 text-[#94a3b8] text-xs">
                          {c.designation || '-'}
                        </td>
                        <td className="px-3 py-2.5 text-xs space-y-1">
                          {c.email && c.email !== '-' && (
                            <div>
                              {emailUrl ? (
                                <a
                                  href={emailUrl}
                                  className="contact-link inline-flex items-center gap-1"
                                >
                                  <Mail className="w-3 h-3 shrink-0" />
                                  <span>{c.email}</span>
                                </a>
                              ) : (
                                <span className="contact-link-disabled">{c.email}</span>
                              )}
                            </div>
                          )}
                          {c.phone && c.phone !== '-' && (
                            <div>
                              {waUrl ? (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="contact-link inline-flex items-center gap-1"
                                >
                                  <Phone className="w-3 h-3 shrink-0" />
                                  <span>{c.phone}</span>
                                </a>
                              ) : (
                                <span className="contact-link-disabled">{c.phone}</span>
                              )}
                            </div>
                          )}
                          {(!c.email || c.email === '-') && (!c.phone || c.phone === '-') && (
                            <span className="text-[#64748b]">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {contacts.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-3 py-6 text-center text-[#94a3b8] text-xs">
                        No contacts found for this company yet.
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
