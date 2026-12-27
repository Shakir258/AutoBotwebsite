'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import {
  Building2,
  Search,
  ExternalLink,
  Eye,
  Briefcase,
  Users,
} from 'lucide-react';

interface CompanyRow {
  id: number;
  name: string;
  normalizedName: string;
  website: string | null;
  linkedinUrl: string | null;
  location: string | null;
  jobsCount: number;
  contactsCount: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  const fetchCompanies = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.getCompanies();
      setCompanies(data);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load companies');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.normalizedName.toLowerCase().includes(q) ||
        (c.location || '').toLowerCase().includes(q)
    );
  }, [companies, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginatedCompanies = useMemo(
    () => filtered.slice(page * pageSize, (page + 1) * pageSize),
    [filtered, page, pageSize]
  );

  return (
    <AppLayout
      title="Company Master Directory"
      subtitle="All companies discovered across LinkedIn & Naukri from the shared PostgreSQL database"
      onRefresh={fetchCompanies}
      isRefreshing={isLoading}
    >
      <div className="space-y-6">
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center justify-between text-xs">
            <span>{errorMsg}</span>
            <Button variant="outline" size="sm" onClick={fetchCompanies}>
              Retry
            </Button>
          </div>
        )}

        {/* Search & Count */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search company name, normalized key, location..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#0f172a] border border-white/10 text-sm text-[#f8fafc] placeholder-[#64748b] focus:outline-none focus:border-[#3b82f6]"
            />
          </div>
          <span className="text-xs text-[#94a3b8]">
            Showing <strong className="text-[#f8fafc]">{filtered.length}</strong> of {companies.length} companies
          </span>
        </div>

        {/* Table Card */}
        <Card className="p-0 border-white/10 overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-[#94a3b8]">
              Loading companies...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Building2}
                title="No Companies Found"
                description={
                  search
                    ? 'No companies match your search query.'
                    : 'No companies stored yet in PostgreSQL.'
                }
              />
            </div>
          ) : (
            <div className="table-responsive">
              <table className="w-full text-sm border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-[#0f172a]/70 text-[#94a3b8] text-left border-b border-white/10">
                    <th className="px-4 py-3 font-semibold">Company Name</th>
                    <th className="px-4 py-3 font-semibold">Normalized Key</th>
                    <th className="px-4 py-3 font-semibold">Website</th>
                    <th className="px-4 py-3 font-semibold">Location</th>
                    <th className="px-4 py-3 font-semibold">Jobs</th>
                    <th className="px-4 py-3 font-semibold">Contacts</th>
                    <th className="px-4 py-3 font-semibold">Updated</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {paginatedCompanies.map((c) => (
                    <tr key={c.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3 font-semibold text-[#f8fafc]">
                        <Link
                          href={`/companies/${c.id}`}
                          prefetch={false}
                          className="text-[#60a5fa] hover:underline"
                        >
                          {c.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-[#94a3b8] text-xs font-mono">
                        {c.normalizedName || '-'}
                      </td>
                      <td className="px-4 py-3">
                        {c.website ? (
                          <a
                            href={c.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#3b82f6] hover:underline text-xs break-all"
                          >
                            <span className="truncate max-w-[180px]">{c.website}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-[#64748b]">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[#cbd5e1] text-xs">
                        {c.location || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="badge badge-blue">
                          <Briefcase className="w-3 h-3" />
                          {c.jobsCount}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="badge badge-purple">
                          <Users className="w-3 h-3" />
                          {c.contactsCount}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#94a3b8] text-xs whitespace-nowrap">
                        {c.updatedAt ? formatDate(c.updatedAt) : c.createdAt ? formatDate(c.createdAt) : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/companies/${c.id}`} prefetch={false}>
                          <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Profile</span>
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {!isLoading && filtered.length > 0 && (
          <Pagination
            page={page}
            size={pageSize}
            totalElements={filtered.length}
            totalPages={totalPages}
            onPageChange={(nextPage) => setPage(nextPage)}
            onSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(0);
            }}
            sizeOptions={[10, 20, 50, 100]}
            itemLabel="companies"
            isLoading={isLoading}
          />
        )}
      </div>
    </AppLayout>
  );
}
