'use client';

import React from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { TemplateEditorForm } from '@/components/templates/TemplateEditorForm';

export default function NewTemplatePage() {
  return (
    <AppLayout
      title="New Message Template"
      subtitle="Create a personalized message template for WhatsApp or Email outreach"
    >
      <div className="max-w-6xl mx-auto py-2">
        <TemplateEditorForm isEditMode={false} />
      </div>
    </AppLayout>
  );
}
