import { Contact } from './contact';
import { Job } from './job';

export type MessageChannel = 'EMAIL' | 'WHATSAPP';

export type MessageStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'PROCESSING'
  | 'SENT'
  | 'FAILED'
  | 'CANCELLED'
  | 'SKIPPED_DUPLICATE';

export interface MessageTemplate {
  id: number;
  name: string;
  channel: MessageChannel;
  subject?: string | null;
  body: string;
  isDefault?: boolean;
  createdAt?: string;
}

export interface Message {
  id: number;
  contact: Contact;
  job?: Job | null;
  channel: MessageChannel;
  template?: MessageTemplate | null;
  subject?: string | null;
  messageBody: string;
  scheduledAt?: string | null;
  sentAt?: string | null;
  status: MessageStatus;
  providerMessageId?: string | null;
  errorMessage?: string | null;
  createdAt?: string;
  updatedAt?: string;
}
