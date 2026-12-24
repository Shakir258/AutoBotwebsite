'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SearchProfile } from '@/types/profile';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import {
  Sliders,
  MapPin,
  Briefcase,
  CheckCircle2,
  Info,
  Calendar,
  Layers,
  Power,
  RefreshCw,
} from 'lucide-react';

export default function SearchProfilesPage() {
  const { success, error } = useToast();
  const [profiles, setProfiles] = useState<SearchProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const fetchProfiles = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.getSearchProfiles();
      setProfiles(data);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to retrieve search profiles');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  const handleToggleActive = async (profileId: number) => {
    setTogglingId(profileId);
    try {
      const updated = await api.toggleSearchProfile(profileId);
      setProfiles((prev) => prev.map((p) => (p.id === profileId ? updated : p)));
      success(
        'Profile Updated',
        `Profile "${updated.name}" is now ${updated.active ? 'ACTIVE' : 'INACTIVE'}`
      );
    } catch (err: unknown) {
      error('Failed to toggle', err instanceof Error ? err.message : 'Database update failed');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <AppLayout
      title="Search Profiles"
      subtitle="View and configure search criteria stored in PostgreSQL for your external scraping agents"
      onRefresh={fetchProfiles}
      isRefreshing={isLoading}
    >
      <div className="space-y-6 max-w-4xl">
        {/* Backend Note Banner */}
        <div className="p-4 rounded-xl bg-[#1e293b]/70 border border-white/10 flex items-start gap-3 text-xs text-[#94a3b8]">
          <Info className="w-4 h-4 text-[#3b82f6] shrink-0 mt-0.5" />
          <p>
            Search profiles are stored directly in the PostgreSQL database. Your local scraping automation uses these parameters to discover matching positions on LinkedIn and Naukri.
          </p>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center justify-between text-xs">
            <span>{errorMsg}</span>
            <Button variant="outline" size="sm" onClick={fetchProfiles}>
              Retry
            </Button>
          </div>
        )}

        {/* Profile Cards */}
        {profiles.length > 0 ? (
          profiles.map((profile) => (
            <Card key={profile.id} className="p-6 border-white/10 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-bold text-[#f8fafc]">
                      {profile.name}
                    </h3>
                    <span
                      className={profile.active ? 'badge badge-green' : 'badge badge-gray'}
                    >
                      {profile.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-[#94a3b8]">
                    Search interval: Every {profile.searchIntervalMinutes || 30} minutes • Max jobs per execution: {profile.maxJobsPerExecution || 30}
                  </p>
                </div>

                <Button
                  variant={profile.active ? 'outline' : 'primary'}
                  size="sm"
                  onClick={() => handleToggleActive(profile.id)}
                  isLoading={togglingId === profile.id}
                  className="gap-1.5 text-xs self-start sm:self-center"
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{profile.active ? 'Deactivate' : 'Activate Profile'}</span>
                </Button>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                <div>
                  <span className="font-semibold text-[#94a3b8] uppercase tracking-wider block mb-1">
                    Target Job Titles
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.jobTitles ? (
                      profile.jobTitles.split(',').map((t, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-white/10 text-[#f8fafc] font-medium border border-white/10"
                        >
                          {t.trim()}
                        </span>
                      ))
                    ) : (
                      <span className="text-[#94a3b8]/40">All matching titles</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="font-semibold text-zinc-500 uppercase tracking-wider block mb-1">
                    Target Locations
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.locations && profile.locations.trim() ? (
                      profile.locations.split(',').map((loc, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[#f8fafc] font-medium"
                        >
                          {loc.trim()}
                        </span>
                      ))
                    ) : (
                      <span className="text-zinc-400">Any Location / Remote</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="font-semibold text-zinc-500 uppercase tracking-wider block mb-1">
                    Required Core Skills
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.requiredSkills ? (
                      profile.requiredSkills.split(',').filter(Boolean).map((s, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-200 dark:border-indigo-800"
                        >
                          {s.trim()}
                        </span>
                      ))
                    ) : (
                      <span className="text-zinc-400">Not specified</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="font-semibold text-zinc-500 uppercase tracking-wider block mb-1">
                    Optional Secondary Skills
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.optionalSkills && profile.optionalSkills.trim() ? (
                      profile.optionalSkills.split(',').filter(Boolean).map((s, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[#94a3b8]"
                        >
                          {s.trim()}
                        </span>
                      ))
                    ) : (
                      <span className="text-zinc-400">None</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="font-semibold text-zinc-500 uppercase tracking-wider block mb-1">
                    Experience Range
                  </span>
                  <p className="text-zinc-800 dark:text-zinc-200 font-medium">
                    {profile.minExperienceYears ?? 0} to {profile.maxExperienceYears ?? 10} Years
                  </p>
                </div>

                <div>
                  <span className="font-semibold text-zinc-500 uppercase tracking-wider block mb-1">
                    Configured Scraping Platforms
                  </span>
                  <p className="text-zinc-800 dark:text-zinc-200 font-medium">
                    {profile.platforms || 'LINKEDIN, NAUKRI'}
                  </p>
                </div>
              </div>
            </Card>
          ))
        ) : (
          <Card className="p-8 text-center text-xs text-zinc-500">
            <p>No search profiles configured yet in PostgreSQL database.</p>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
