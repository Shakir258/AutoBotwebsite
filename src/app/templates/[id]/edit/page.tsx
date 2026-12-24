'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { TemplateEditorForm } from '@/components/templates/TemplateEditorForm';
import { api } from '@/lib/api';
import { MessageTemplate } from '@/types/message';
import { RefreshCw, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import Link from 'next/link';

export default function EditTemplatePage() {
  const params = useParams();
  const router = useRouter();
  const idStr = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const templateId = idStr ? parseInt(idStr, 10) : NaN;

  const [template, setTemplate] = useState<MessageTemplate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isNaN(templateId)) {
      setErrorMsg('Invalid template ID requested.');
      setIsLoading(false);
      return;
    }

    async function loadTemplate() {
      setIsLoading(true);
      try {
        const data = await api.getTemplateById(templateId);
        setTemplate(data);
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not fetch template details');
      } finally {
        setIsLoading(false);
      }
    }

    loadTemplate();
  }, [templateId]);

  return (
    <AppLayout
      title={template ? `Edit Template: ${template.name}` : 'Edit Message Template'}
      subtitle="Modify message body, placeholders, and default channel settings"
    >
      <div className="max-w-6xl mx-auto py-2">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-[#94a3b8]">
            <RefreshCw className="w-6 h-6 animate-spin text-[#3b82f6]" />
            <p className="text-sm">Loading template details from database...</p>
          </div>
        ) : errorMsg || !template ? (
          <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 max-w-lg mx-auto text-center space-y-4">
            <p className="text-sm font-medium">{errorMsg || 'Template not found'}</p>
            <Link href="/templates">
              <Button variant="secondary" className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Templates</span>
              </Button>
            </Link>
          </div>
        ) : (
          <TemplateEditorForm initialData={template} isEditMode={true} />
        )}
      </div>
    </AppLayout>
  );
}
