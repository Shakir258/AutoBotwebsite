import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { CONTACT_SELECT_FIELDS, mapContactRow } from '@/lib/mappers';
import { findOrCreateCompany } from '@/lib/job-sync';
import { requireAuth, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const { session } = auth;
  const admin = isAdmin(session);

  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(0, parseInt(searchParams.get('page') || '0', 10) || 0);
    const pageSize = Math.min(200, Math.max(1, parseInt(searchParams.get('pageSize') || searchParams.get('size') || '50', 10) || 50));
    const offset = page * pageSize;

    const search = searchParams.get('search') || searchParams.get('q') || '';
    const filter = searchParams.get('filter') || 'all';

    const conditions: string[] = [];
    const params: any[] = [];
    let idx = 1;

    if (!admin) {
      conditions.push(`contacts.company_id IN (SELECT company_id FROM jobs WHERE user_id = $${idx} AND company_id IS NOT NULL)`);
      params.push(session.userId);
      idx++;
    }

    if (search.trim()) {
      const q = `%${search.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(contacts.name) LIKE $${idx} OR
        LOWER(companies.name) LIKE $${idx} OR
        LOWER(contacts.email) LIKE $${idx} OR
        LOWER(contacts.phone) LIKE $${idx}
      )`);
      params.push(q);
      idx++;
    }

    if (filter === 'pending') {
      conditions.push(`(contacts.email_sent = false AND contacts.whatsapp_sent = false)`);
    } else if (filter === 'contacted') {
      conditions.push(`(contacts.email_sent = true OR contacts.whatsapp_sent = true)`);
    } else if (filter === 'has_phone') {
      conditions.push(`(contacts.phone IS NOT NULL AND contacts.phone != '' AND contacts.phone != '-')`);
    } else if (filter === 'has_email') {
      conditions.push(`(contacts.email IS NOT NULL AND contacts.email != '' AND contacts.email != '-')`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT ${CONTACT_SELECT_FIELDS}
      FROM contacts
      LEFT JOIN companies ON contacts.company_id = companies.id
      ${whereClause}
      ORDER BY contacts.last_contacted_at DESC NULLS LAST, contacts.id DESC
      LIMIT $${idx} OFFSET $${idx + 1}
    `;
    params.push(pageSize, offset);

    const rows = await query<any>(sql, params);
    return NextResponse.json(rows.map(mapContactRow));
  } catch (error: unknown) {
    console.error('Error fetching contacts:', error);
    return NextResponse.json({ error: 'Failed to fetch contacts from PostgreSQL' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const { name, companyName, designation, email, phone, linkedinUrl, doNotContact } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Contact name is required' }, { status: 400 });
    }

    const companyId = await findOrCreateCompany(companyName);

    const inserted = await query<{ id: string }>(
      `INSERT INTO contacts (
        company_id, name, designation, email, phone, linkedin_url,
        do_not_contact, email_sent, whatsapp_sent, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, false, false, NOW(), NOW()
      ) RETURNING id`,
      [
        companyId,
        name.trim(),
        designation || null,
        email ? email.trim() : null,
        phone ? phone.trim() : null,
        linkedinUrl || null,
        Boolean(doNotContact),
      ]
    );

    const newId = Number(inserted[0].id);
    const rows = await query<any>(
      `SELECT ${CONTACT_SELECT_FIELDS}
       FROM contacts
       LEFT JOIN companies ON contacts.company_id = companies.id
       WHERE contacts.id = $1 LIMIT 1`,
      [newId]
    );

    return NextResponse.json(mapContactRow(rows[0]), { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating contact:', error);
    return NextResponse.json({ error: 'Failed to create contact' }, { status: 500 });
  }
}
