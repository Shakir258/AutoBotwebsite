'use client';

import React from 'react';
import { Search, RotateCcw } from 'lucide-react';

export interface FilterState {
  search: string;
  platform: string;
  status: string;
  relevance: string;
  sortBy: 'newest' | 'score' | 'title';
}

interface JobFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  onReset: () => void;
}

export function JobFilters({ filters, onChange, onReset }: JobFiltersProps) {
  const handleChange = (key: keyof FilterState, value: string) => {
    onChange({
      ...filters,
      [key]: value,
    });
  };

  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.platform !== 'ALL' ||
    filters.status !== 'ALL' ||
    filters.relevance !== 'ALL' ||
    filters.sortBy !== 'newest';

  return (
    <div className="bg-[#1e293b]/70 backdrop-blur-md rounded-xl border border-white/10 p-4 space-y-3">
      {/* Search Input Row */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94a3b8]" />
        <input
          type="text"
          value={filters.search}
          onChange={(e) => handleChange('search', e.target.value)}
          placeholder="Search by job title, company, skills, or location..."
          className="w-full pl-10 pr-4 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6] placeholder:text-[#94a3b8]/40"
        />
      </div>

      {/* Dropdown Filters Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
        {/* Platform Filter */}
        <div>
          <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1">
            Platform
          </label>
          <select
            value={filters.platform}
            onChange={(e) => handleChange('platform', e.target.value)}
            className="w-full text-xs font-medium px-3 py-1.5 rounded-lg border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
          >
            <option value="ALL">All Platforms</option>
            <option value="LINKEDIN">LinkedIn</option>
            <option value="NAUKRI">Naukri</option>
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1">
            Status
          </label>
          <select
            value={filters.status}
            onChange={(e) => handleChange('status', e.target.value)}
            className="w-full text-xs font-medium px-3 py-1.5 rounded-lg border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
          >
            <option value="ALL">All Statuses</option>
            <option value="DISCOVERED">Discovered</option>
            <option value="RELEVANT">Relevant</option>
            <option value="READY_TO_APPLY">Ready to Apply</option>
            <option value="APPLYING">Applying</option>
            <option value="APPLIED">Applied</option>
            <option value="REVIEW_REQUIRED">Review Required</option>
            <option value="APPLICATION_FAILED">Application Failed</option>
            <option value="SKIPPED">Skipped</option>
          </select>
        </div>

        {/* Relevance Filter */}
        <div>
          <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1">
            Relevance
          </label>
          <select
            value={filters.relevance}
            onChange={(e) => handleChange('relevance', e.target.value)}
            className="w-full text-xs font-medium px-3 py-1.5 rounded-lg border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
          >
            <option value="ALL">All Relevance</option>
            <option value="RELEVANT_ONLY">Relevant Only</option>
            <option value="SCORE_70">Score ≥ 70%</option>
            <option value="SCORE_50">Score ≥ 50%</option>
          </select>
        </div>

        {/* Sort Order */}
        <div>
          <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1">
            Sort By
          </label>
          <select
            value={filters.sortBy}
            onChange={(e) => handleChange('sortBy', e.target.value as FilterState['sortBy'])}
            className="w-full text-xs font-medium px-3 py-1.5 rounded-lg border border-white/10 bg-[#0f172a] text-[#f8fafc] focus:outline-none focus:border-[#3b82f6]"
          >
            <option value="newest">Newest First</option>
            <option value="score">Highest Match Score</option>
            <option value="title">Job Title (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Active filter reset row */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
          <span className="text-[#94a3b8]">Filters are active</span>
          <button
            onClick={onReset}
            className="inline-flex items-center gap-1 text-[#3b82f6] hover:underline cursor-pointer font-medium"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset filters</span>
          </button>
        </div>
      )}
    </div>
  );
}
