import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { CONTACT_SELECT_FIELDS, mapContactRow } from '@/lib/mappers';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const contactId = parseInt(id, 10);
    if (isNaN(contactId)) {
      return NextResponse.json({ error: 'Invalid contact ID' }, { status: 400 });
    }

    const rows = await query<any>(
      `SELECT ${CONTACT_SELECT_FIELDS}
       FROM contacts
       LEFT JOIN companies ON contacts.company_id = companies.id
       WHERE contacts.id = $1 LIMIT 1`,
      [contactId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Contact not found' }, { status: 404 });
    }

    return NextResponse.json(mapContactRow(rows[0]));
  } catch (error: unknown) {
    console.error('Error fetching contact:', error);
    return NextResponse.json(
      { error: 'Failed to fetch contact', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
