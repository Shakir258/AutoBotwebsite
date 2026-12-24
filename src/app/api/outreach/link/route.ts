import { NextRequest, NextResponse } from 'next/server';
import { buildWhatsAppLink, buildMailtoLink } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const channel = (searchParams.get('channel') || 'whatsapp').toLowerCase();

  if (channel === 'whatsapp' || channel === 'wa') {
    const phone = searchParams.get('phone') || '';
    const text = searchParams.get('text') || searchParams.get('message') || '';
    if (!phone) {
      return NextResponse.json({ error: 'Phone number parameter required for WhatsApp link' }, { status: 400 });
    }
    const url = buildWhatsAppLink(phone, text);
    return NextResponse.json({
      channel: 'WHATSAPP',
      target: phone,
      url,
    });
  } else if (channel === 'email' || channel === 'mail') {
    const email = searchParams.get('email') || '';
    const subject = searchParams.get('subject') || '';
    const body = searchParams.get('body') || searchParams.get('text') || '';
    if (!email) {
      return NextResponse.json({ error: 'Email parameter required for mailto link' }, { status: 400 });
    }
    const url = buildMailtoLink(email, subject, body);
    return NextResponse.json({
      channel: 'EMAIL',
      target: email,
      url,
    });
  }

  return NextResponse.json({ error: 'Unsupported channel. Choose whatsapp or email.' }, { status: 400 });
}
