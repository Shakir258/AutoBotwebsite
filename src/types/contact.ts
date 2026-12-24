import { Company } from './job';

export type ContactVerificationStatus =
  | 'UNVERIFIED'
  | 'PUBLICLY_DISCOVERED'
  | 'VERIFIED'
  | 'BOUNCED'
  | 'USER_PROVIDED';

export interface Contact {
  id: number;
  company?: Company | null;
  name: string;
  designation?: string | null;
  email?: string | null;
  normalizedEmail?: string | null;
  phone?: string | null;
  normalizedPhone?: string | null;
  linkedinUrl?: string | null;
  source?: string | null;
  verificationStatus?: ContactVerificationStatus;
  doNotContact?: boolean;
  optOutReason?: string | null;
  contactCount?: number;
  lastContactedAt?: string | null;
  emailSent?: boolean;
  emailSentAt?: string | null;
  whatsappSent?: boolean;
  whatsappSentAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}
