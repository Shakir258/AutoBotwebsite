import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { createSessionToken, setSessionCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    let username = '';
    let password = '';

    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = await request.json();
      username = String(body.username || '').trim();
      password = String(body.password || '');
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const text = await request.text();
      const params = new URLSearchParams(text);
      username = (params.get('username') || '').trim();
      password = params.get('password') || '';
    }

    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: 'Username and password are required.' },
        { status: 400 }
      );
    }

    const users = await query<{
      id: string;
      username: string;
      full_name: string | null;
      email: string | null;
      role: string;
      enabled: boolean;
      password: string;
    }>(
      `SELECT id, username, full_name, email, role, enabled, password
       FROM users
       WHERE lower(username) = lower($1) OR (email IS NOT NULL AND lower(email) = lower($1))
       LIMIT 1`,
      [username]
    );

    if (users.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Invalid username or password.' },
        { status: 401 }
      );
    }

    const user = users[0];

    if (user.enabled === false) {
      return NextResponse.json(
        { success: false, message: 'Your account is disabled. Please contact an administrator.' },
        { status: 403 }
      );
    }

    const passwordMatches = await bcrypt.compare(password, user.password || '');
    if (!passwordMatches) {
      return NextResponse.json(
        { success: false, message: 'Invalid username or password.' },
        { status: 401 }
      );
    }

    const sessionUser = {
      userId: Number(user.id),
      username: user.username,
      role: user.role || 'ROLE_USER',
      fullName: user.full_name || '',
      email: user.email || '',
    };

    const token = await createSessionToken(sessionUser);
    const response = NextResponse.json({
      success: true,
      message: 'Authentication successful',
      user: sessionUser,
    });
    setSessionCookie(response, token);
    return response;
  } catch (error: unknown) {
    console.error('Error in login handler:', error);
    return NextResponse.json(
      { error: 'Authentication service error', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
