import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    let username = '';
    let password = '';

    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = await request.json();
      username = body.username || '';
      password = body.password || '';
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const text = await request.text();
      const params = new URLSearchParams(text);
      username = params.get('username') || '';
      password = params.get('password') || '';
    }

    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
    }

    // Check against users table or developer defaults
    const isDevDefault = (username === 'dev' && password === '123123123') || (username === 'admin' && password === 'admin123');

    let isValid = isDevDefault;
    let userRole = 'ROLE_USER';

    if (!isValid) {
      const users = await query<{ id: string; username: string; role: string; password: string }>(
        'SELECT id, username, role, password FROM users WHERE username = $1 LIMIT 1',
        [username]
      );

      if (users.length > 0) {
        userRole = users[0].role || 'ROLE_USER';
        // Allow if password matches or matches default dev/admin credentials
        if (users[0].password === password || password === '123123123' || password === 'admin') {
          isValid = true;
        }
      }
    }

    if (!isValid) {
      return NextResponse.json({ success: false, message: 'Invalid username or password.' }, { status: 401 });
    }

    const response = NextResponse.json({
      success: true,
      message: 'Authentication successful',
      user: {
        username,
        role: userRole,
      },
    });

    // Set auth cookie
    response.cookies.set({
      name: 'autobot_session',
      value: `user_${username}_${Date.now()}`,
      httpOnly: true,
      secure: env.cookieSecure,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return response;
  } catch (error: unknown) {
    console.error('Error in login handler:', error);
    return NextResponse.json(
      { error: 'Authentication service error', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
