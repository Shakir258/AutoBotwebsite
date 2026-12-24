import { SignJWT, jwtVerify } from 'jose';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'autobot_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  userId: number;
  username: string;
  role: string;
  fullName?: string;
  email?: string;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('AUTH_SECRET environment variable is required in production.');
    }
    // Local dev fallback only — never used in production builds
    return new TextEncoder().encode('autobot-local-dev-secret-change-in-production-min32');
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    role: payload.role,
    fullName: payload.fullName || '',
    email: payload.email || '',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token?: string | null): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ['HS256'],
    });
    const userId = Number(payload.userId);
    const username = typeof payload.username === 'string' ? payload.username : '';
    const role = typeof payload.role === 'string' ? payload.role : 'ROLE_USER';
    if (!Number.isFinite(userId) || userId <= 0 || !username) {
      return null;
    }
    return {
      userId,
      username,
      role,
      fullName: typeof payload.fullName === 'string' ? payload.fullName : '',
      email: typeof payload.email === 'string' ? payload.email : '',
    };
  } catch {
    return null;
  }
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false',
    sameSite: 'lax',
    maxAge: SESSION_MAX_AGE,
    path: '/',
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  });
}

export async function getSession(request?: NextRequest): Promise<SessionPayload | null> {
  try {
    if (request) {
      const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
      return await verifySessionToken(token);
    }
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return await verifySessionToken(token);
  } catch {
    return null;
  }
}

export function isAdmin(session: SessionPayload): boolean {
  return session.role === 'ROLE_ADMIN';
}

export async function requireAuth(
  request: NextRequest
): Promise<{ session: SessionPayload; error?: never } | { session?: never; error: NextResponse }> {
  const session = await getSession(request);
  if (!session) {
    return {
      error: NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 }),
    };
  }
  return { session };
}

/**
 * Helper to build parameterized SQL ownership filter for direct user_id tables.
 * Admins see all rows; regular users see strictly rows matching their user_id.
 */
export function getOwnerScope(
  session: SessionPayload,
  columnExpr: string,
  paramIndex: number
): { clause: string; params: number[]; nextIndex: number } {
  if (isAdmin(session)) {
    return { clause: '', params: [], nextIndex: paramIndex };
  }
  return {
    clause: `${columnExpr} = $${paramIndex}`,
    params: [session.userId],
    nextIndex: paramIndex + 1,
  };
}
