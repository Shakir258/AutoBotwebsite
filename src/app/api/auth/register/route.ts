import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { createSessionToken, setSessionCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName || '').trim();
    const username = String(body.username || '').trim();
    const email = String(body.email || '').trim();
    const password = String(body.password || '');

    if (!fullName || !username || !password) {
      return NextResponse.json(
        { success: false, message: 'Full Name, Username, and Password are required.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const existingUsername = await query<{ id: string }>(
      `SELECT id FROM users WHERE lower(username) = lower($1) LIMIT 1`,
      [username]
    );
    if (existingUsername.length > 0) {
      return NextResponse.json(
        { success: false, message: 'Username is already taken.' },
        { status: 409 }
      );
    }

    if (email) {
      const existingEmail = await query<{ id: string }>(
        `SELECT id FROM users WHERE email IS NOT NULL AND lower(email) = lower($1) LIMIT 1`,
        [email]
      );
      if (existingEmail.length > 0) {
        return NextResponse.json(
          { success: false, message: 'Email address is already registered.' },
          { status: 409 }
        );
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const inserted = await query<{
      id: string;
      username: string;
      full_name: string | null;
      email: string | null;
      role: string;
    }>(
      `INSERT INTO users (full_name, username, email, password, role, enabled, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'ROLE_USER', true, NOW(), NOW())
       RETURNING id, username, full_name, email, role`,
      [fullName, username, email || null, hashedPassword]
    );

    const user = inserted[0];
    const userId = Number(user.id);

    // Auto-create an empty candidate_profiles row for immediate Settings & Outreach use
    await query(
      `INSERT INTO candidate_profiles (user_id, full_name, email, created_at, updated_at)
       VALUES ($1, $2, $3, NOW(), NOW())`,
      [userId, fullName, email || `${username}@example.com`]
    );

    const sessionUser = {
      userId,
      username: user.username,
      role: user.role || 'ROLE_USER',
      fullName: user.full_name || fullName,
      email: user.email || email || '',
    };

    const token = await createSessionToken(sessionUser);
    const response = NextResponse.json(
      { success: true, message: 'Account created successfully', user: sessionUser },
      { status: 201 }
    );
    setSessionCookie(response, token);
    return response;
  } catch (error: unknown) {
    console.error('Error in register handler:', error);
    return NextResponse.json(
      { success: false, message: 'Registration failed', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
