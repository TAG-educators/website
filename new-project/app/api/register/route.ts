import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getCourses } from '@/lib/supabase-data';
import { checkCartSelection } from '@/lib/cart-check';

export const dynamic = 'force-dynamic';

// Registration submit. The cart lives in the visitor's browser, so it can hold
// courses, levels or sub-levels the admin has since deleted or unpublished. Every
// line is checked against the live courses before anything is saved; stale lines
// are sent back so the cart can drop them and the visitor can review.

const MAX_ITEMS = 30;
const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

type IncomingItem = { slug?: unknown; selectedLevel?: unknown; batch?: unknown };

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const student = {
    student_name: text(body?.studentName),
    parent_name: text(body?.parentName),
    email: text(body?.studentEmail),
    phone: text(body?.studentPhone, 40),
    location: text(body?.location),
    parent_phone: text(body?.parentPhone, 40),
  };
  const items: IncomingItem[] = Array.isArray(body?.items) ? body.items.slice(0, MAX_ITEMS) : [];
  if (!student.student_name || !student.phone || items.length === 0) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const courses = await getCourses();
  const labels: string[] = [];
  const stale: { slug: string; selectedLevel: string; reason: string }[] = [];
  for (const raw of items) {
    const item = { slug: text(raw?.slug), selectedLevel: text(raw?.selectedLevel) };
    const check = checkCartSelection(courses, item);
    if (!check.ok) {
      stale.push({ ...item, reason: check.reason });
      continue;
    }
    // The course name comes from the database, not from the browser.
    const batch = text(raw?.batch, 300);
    labels.push(`${check.course.name} (${item.selectedLevel})${batch ? ` — ${batch}` : ''}`);
  }

  if (stale.length > 0) {
    return NextResponse.json({ error: 'stale', stale }, { status: 409 });
  }

  if (!supabase) return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  const payload = { ...student, courses: labels, status: 'new' };
  const { error } = await supabase.from('registrations').insert(payload);
  if (error) return NextResponse.json({ error: 'save' }, { status: 500 });

  return NextResponse.json({ ok: true, payload });
}
