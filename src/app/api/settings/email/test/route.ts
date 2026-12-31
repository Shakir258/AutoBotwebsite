import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { formatSmtpError, verifyUserSmtp } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json().catch(() => ({}));
    const sendTestMail = body.sendTestMail !== false;

    const result = await verifyUserSmtp(auth.session.userId, sendTestMail);
    return NextResponse.json({
      success: true,
      verified: result.verified,
      to: result.to,
      messageId: result.messageId || null,
      message: sendTestMail
        ? `Test email sent successfully to ${result.to}!`
        : `SMTP connection verified for ${result.to}.`,
    });
  } catch (error: unknown) {
    const msg = formatSmtpError(error);
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }
}
