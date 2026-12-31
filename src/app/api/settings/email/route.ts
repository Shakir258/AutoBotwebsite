import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { encryptSecret } from '@/lib/crypto';
import { SMTP_KEYS, getPublicUserSmtpConfig } from '@/lib/email';

export const dynamic = 'force-dynamic';

async function upsertUserSetting(
  userId: number,
  settingKey: string,
  settingValue: string,
  description: string
) {
  const existing = await query<{ id: string }>(
    `SELECT id FROM system_settings WHERE user_id = $1 AND setting_key = $2 LIMIT 1`,
    [userId, settingKey]
  );

  if (existing.length > 0) {
    await query(
      `UPDATE system_settings
       SET setting_value = $1, description = $2
       WHERE id = $3 AND user_id = $4`,
      [settingValue, description, existing[0].id, userId]
    );
  } else {
    await query(
      `INSERT INTO system_settings (setting_key, setting_value, description, is_browser_display, user_id)
       VALUES ($1, $2, $3, false, $4)`,
      [settingKey, settingValue, description, userId]
    );
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const config = await getPublicUserSmtpConfig(auth.session.userId);
    return NextResponse.json(config);
  } catch (error: unknown) {
    console.error('Error loading SMTP settings:', error);
    return NextResponse.json({ error: 'Failed to load email settings' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const userId = auth.session.userId;

  try {
    const body = await request.json();
    const host = String(body.host || 'smtp.gmail.com').trim();
    const port = parseInt(String(body.port || '465'), 10);
    const user = String(body.user || '').trim();
    const fromName = String(body.fromName || '').trim();
    const attachResume = Boolean(body.attachResume);
    const showDirectButton = body.showDirectButton !== false;
    const password = typeof body.password === 'string' ? body.password.trim() : '';

    if (!host) {
      return NextResponse.json({ error: 'SMTP Host is required.' }, { status: 400 });
    }
    if (!Number.isFinite(port) || port <= 0 || port > 65535) {
      return NextResponse.json({ error: 'SMTP Port must be a valid port number (e.g. 465 or 587).' }, { status: 400 });
    }
    if (!user || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user)) {
      return NextResponse.json({ error: 'Please enter a valid Gmail / SMTP email address.' }, { status: 400 });
    }

    const current = await getPublicUserSmtpConfig(userId);
    if (!password && !current.hasPassword) {
      return NextResponse.json(
        { error: 'Please enter your 16-character Gmail App Password.' },
        { status: 400 }
      );
    }

    await upsertUserSetting(userId, SMTP_KEYS.HOST, host, 'Per-user SMTP host');
    await upsertUserSetting(userId, SMTP_KEYS.PORT, String(port), 'Per-user SMTP port');
    await upsertUserSetting(userId, SMTP_KEYS.USER, user, 'Per-user SMTP email address');
    await upsertUserSetting(userId, SMTP_KEYS.FROM_NAME, fromName, 'Per-user SMTP sender display name');
    await upsertUserSetting(
      userId,
      SMTP_KEYS.ATTACH_RESUME,
      attachResume ? 'true' : 'false',
      'Auto-attach default PDF resume on direct email send'
    );
    await upsertUserSetting(
      userId,
      SMTP_KEYS.SHOW_DIRECT_BTN,
      showDirectButton ? 'true' : 'false',
      'Show or hide Send Direct button on Contacts page'
    );

    if (password) {
      const normalizedPassword = host.toLowerCase().includes('gmail')
        ? password.replace(/\s+/g, '')
        : password;
      const encrypted = encryptSecret(normalizedPassword);
      await upsertUserSetting(
        userId,
        SMTP_KEYS.PASS_ENC,
        encrypted,
        'AES-256-GCM encrypted per-user SMTP password'
      );
    }

    const updated = await getPublicUserSmtpConfig(userId);
    return NextResponse.json(updated);
  } catch (error: unknown) {
    console.error('Error saving SMTP settings:', error);
    return NextResponse.json({ error: 'Failed to save email settings' }, { status: 500 });
  }
}
