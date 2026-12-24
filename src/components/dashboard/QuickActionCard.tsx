'use client';

import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { api } from '@/lib/api';
import { useToast } from '../ui/Toast';
import { Bot, Play } from 'lucide-react';

interface QuickActionCardProps {
  onAutomationTriggered?: () => void;
}

export function QuickActionCard({ onAutomationTriggered }: QuickActionCardProps) {
  const { success, error } = useToast();
  const [isLinkedInRunning, setIsLinkedInRunning] = useState(false);
  const [isNaukriRunning, setIsNaukriRunning] = useState(false);

  const handleLinkedInScrape = async () => {
    setIsLinkedInRunning(true);
    try {
      const res = await api.startLinkedInScrape();
      success(
        'LinkedIn Scrape Executed',
        `Discovered: ${res.discovered ?? 0} • Saved: ${res.saved ?? 0} jobs.`
      );
      if (onAutomationTriggered) onAutomationTriggered();
    } catch (err: unknown) {
      error(
        'Scrape Failed',
        err instanceof Error ? err.message : 'Ensure AutoBot backend and Playwright dependencies are active.'
      );
    } finally {
      setIsLinkedInRunning(false);
    }
  };

  const handleNaukriScrape = async () => {
    setIsNaukriRunning(true);
    try {
      const res = await api.startNaukriScrape();
      success(
        'Naukri Scrape Executed',
        `Discovered: ${res.discovered ?? 0} • Saved: ${res.saved ?? 0} jobs.`
      );
      if (onAutomationTriggered) onAutomationTriggered();
    } catch (err: unknown) {
      error(
        'Scrape Failed',
        err instanceof Error ? err.message : 'Ensure AutoBot backend and Playwright dependencies are active.'
      );
    } finally {
      setIsNaukriRunning(false);
    }
  };

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h4 className="text-sm font-semibold text-[#f8fafc]">
            Automation Controls
          </h4>
          <p className="text-xs text-[#94a3b8]">
            Directly trigger AutoBot browser collection agents
          </p>
        </div>
        <span className="badge badge-green">
          Native PostgreSQL Backend
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* LinkedIn Scrape Card */}
        <div className="p-4 rounded-xl border border-white/10 bg-[#0f172a]/60 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="badge badge-blue">
                LINKEDIN
              </span>
              <Bot className="w-4 h-4 text-[#94a3b8]" />
            </div>
            <p className="text-xs text-[#94a3b8]">
              Run local Playwright scraper for active LinkedIn search profiles.
            </p>
          </div>
          <div className="mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleLinkedInScrape}
              isLoading={isLinkedInRunning}
              className="w-full text-xs gap-1.5 min-h-[40px] sm:min-h-[34px]"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start LinkedIn Scrape</span>
            </Button>
          </div>
        </div>

        {/* Naukri Scrape Card */}
        <div className="p-4 rounded-xl border border-white/10 bg-[#0f172a]/60 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="badge badge-yellow">
                NAUKRI
              </span>
              <Bot className="w-4 h-4 text-[#94a3b8]" />
            </div>
            <p className="text-xs text-[#94a3b8]">
              Run local Playwright scraper for active Naukri search profiles.
            </p>
          </div>
          <div className="mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleNaukriScrape}
              isLoading={isNaukriRunning}
              className="w-full text-xs gap-1.5 min-h-[40px] sm:min-h-[34px]"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start Naukri Scrape</span>
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
