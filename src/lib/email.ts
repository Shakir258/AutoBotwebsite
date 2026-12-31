import fs from 'fs';
import nodemailer from 'nodemailer';
import { query } from '@/lib/db';
import { decryptSecret } from '@/lib/crypto';

export const SMTP_KEYS = {
  HOST: 'SMTP_HOST',
  PORT: 'SMTP_PORT',
  USER: 'SMTP_USER',
  PASS_ENC: 'SMTP_PASS_ENC',
  FROM_NAME: 'SMTP_FROM_NAME',
  ATTACH_RESUME: 'SMTP_ATTACH_RESUME',
  SHOW_DIRECT_BTN: 'SMTP_SHOW_DIRECT_BTN',
} as const;

export interface PublicSmtpConfig {
  host: string;
  port: number;
  user: string;
  fromName: string;
  attachResume: boolean;
  showDirectButton: boolean;
  hasPassword: boolean;
  configured: boolean;
}

interface InternalSmtpConfig extends PublicSmtpConfig {
  password: string;
}

export function isHtmlContent(body: string): boolean {
  return /<[a-z][\s\S]*>/i.test(body || '');
}

export function htmlToPlainText(html: string): string {
  if (!html) return '';
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function wrapPlainTextAsHtml(text: string): string {
  const escaped = escapeHtml(text || '').replace(/\r\n/g, '\n');
  const paragraphs = escaped
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 12px 0;line-height:1.6;">${p.replace(/\n/g, '<br/>')}</p>`)
    .join('');
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1e293b;max-width:600px;margin:0 auto;">${paragraphs}</div>`;
}

export async function getRawUserSmtpRows(userId: number): Promise<Map<string, string>> {
  const keys = Object.values(SMTP_KEYS);
  const rows = await query<{ setting_key: string; setting_value: string | null }>(
    `SELECT setting_key, setting_value
     FROM system_settings
     WHERE user_id = $1 AND setting_key = ANY($2::text[])`,
    [userId, keys]
  );
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.setting_key && row.setting_value != null) {
      map.set(row.setting_key, row.setting_value);
    }
  }
  return map;
}

export async function getPublicUserSmtpConfig(userId: number): Promise<PublicSmtpConfig> {
  const map = await getRawUserSmtpRows(userId);
  const host = (map.get(SMTP_KEYS.HOST) || 'smtp.gmail.com').trim();
  const port = parseInt(map.get(SMTP_KEYS.PORT) || '465', 10) || 465;
  const user = (map.get(SMTP_KEYS.USER) || '').trim();
  const fromName = (map.get(SMTP_KEYS.FROM_NAME) || '').trim();
  const attachResume = map.get(SMTP_KEYS.ATTACH_RESUME) === 'true';
  const showDirectButton = map.get(SMTP_KEYS.SHOW_DIRECT_BTN) !== 'false';
  const hasPassword = Boolean(map.get(SMTP_KEYS.PASS_ENC));
  return {
    host,
    port,
    user,
    fromName,
    attachResume,
    showDirectButton,
    hasPassword,
    configured: Boolean(host && port && user && hasPassword),
  };
}

async function getInternalUserSmtpConfig(userId: number): Promise<InternalSmtpConfig> {
  const map = await getRawUserSmtpRows(userId);
  const host = (map.get(SMTP_KEYS.HOST) || 'smtp.gmail.com').trim();
  const port = parseInt(map.get(SMTP_KEYS.PORT) || '465', 10) || 465;
  const user = (map.get(SMTP_KEYS.USER) || '').trim();
  const fromName = (map.get(SMTP_KEYS.FROM_NAME) || '').trim();
  const attachResume = map.get(SMTP_KEYS.ATTACH_RESUME) === 'true';
  const encPass = map.get(SMTP_KEYS.PASS_ENC) || '';

  if (!user || !encPass) {
    throw new Error('Email SMTP credentials are not configured yet. Please add your Gmail App Password in Settings.');
  }

  let password = '';
  try {
    password = decryptSecret(encPass);
  } catch {
    throw new Error('Could not decrypt your saved SMTP App Password. Please re-save it in Settings.');
  }

  return {
    host,
    port,
    user,
    fromName,
    attachResume,
    showDirectButton: map.get(SMTP_KEYS.SHOW_DIRECT_BTN) !== 'false',
    hasPassword: true,
    configured: true,
    password,
  };
}

function createTransporter(config: InternalSmtpConfig) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: {
      user: config.user,
      pass: config.password,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });
}

export function formatSmtpError(err: unknown): string {
  const e = err as { code?: string; responseCode?: number; message?: string };
  if (e?.code === 'EAUTH' || e?.responseCode === 535) {
    return 'Authentication failed. For Gmail, enable 2-Step Verification and use a 16-character App Password (not your regular Gmail password).';
  }
  if (e?.code === 'ECONNECTION' || e?.code === 'ETIMEDOUT' || e?.code === 'ESOCKET') {
    return 'Could not connect to SMTP server. Check SMTP host/port (for Gmail use smtp.gmail.com and port 465 or 587).';
  }
  return e?.message || 'Failed to send email via SMTP.';
}

export async function verifyUserSmtp(userId: number, sendTestMail = false): Promise<{
  verified: boolean;
  messageId?: string;
  to: string;
}> {
  const config = await getInternalUserSmtpConfig(userId);
  const transporter = createTransporter(config);
  await transporter.verify();

  if (!sendTestMail) {
    return { verified: true, to: config.user };
  }

  const senderLabel = config.fromName ? `"${config.fromName.replace(/"/g, '')}" <${config.user}>` : config.user;
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1e293b;max-width:600px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:10px;">
      <h2 style="margin:0 0 10px 0;color:#0f172a;font-size:18px;">AutoBot SMTP Test Successful</h2>
      <p style="margin:0 0 12px 0;line-height:1.6;">
        Your personal Gmail / SMTP settings are working properly. Future outreach emails sent from <strong>AutoBot</strong> will use this account with clean HTML formatting and a plain-text fallback.
      </p>
      <p style="margin:0;color:#64748b;font-size:12px;">
        Sent from: ${escapeHtml(senderLabel)} via ${escapeHtml(config.host)}:${config.port}
      </p>
    </div>
  `.trim();

  const info = await transporter.sendMail({
    from: senderLabel,
    to: config.user,
    subject: 'AutoBot — Email Settings Test Successful',
    html,
    text: htmlToPlainText(html),
  });

  return { verified: true, messageId: info.messageId, to: config.user };
}

export async function sendUserEmail(params: {
  userId: number;
  to: string;
  subject: string;
  body: string;
  attachmentPath?: string | null;
  attachmentName?: string | null;
}): Promise<{ messageId: string; from: string; usedAttachment: boolean }> {
  const config = await getInternalUserSmtpConfig(params.userId);
  const transporter = createTransporter(config);
  const senderLabel = config.fromName ? `"${config.fromName.replace(/"/g, '')}" <${config.user}>` : config.user;

  const isHtml = isHtmlContent(params.body);
  const html = isHtml ? params.body : wrapPlainTextAsHtml(params.body);
  const text = isHtml ? htmlToPlainText(params.body) : params.body;

  const attachments: Array<{ filename: string; path: string }> = [];
  if (params.attachmentPath && fs.existsSync(params.attachmentPath)) {
    attachments.push({
      filename: params.attachmentName || 'Resume.pdf',
      path: params.attachmentPath,
    });
  }

  const info = await transporter.sendMail({
    from: senderLabel,
    to: params.to,
    subject: params.subject,
    html,
    text,
    ...(attachments.length > 0 ? { attachments } : {}),
  });

  return {
    messageId: info.messageId || '',
    from: config.user,
    usedAttachment: attachments.length > 0,
  };
}
