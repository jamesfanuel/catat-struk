import { NextResponse } from 'next/server';
import { listUserItineraries, replaceUserItineraries } from '@/lib/server/itineraries-service';

export async function GET(request) {
  try {
    const username = request.headers.get('x-auth-user') || 'premium';
    const itineraries = await listUserItineraries(username);
    return NextResponse.json({ ok: true, itineraries });
  } catch (err) {
    console.error('[itineraries GET] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal memuat itinerary' }, { status: 500 });
  }
}

async function handleReplace(request, label) {
  try {
    const username = request.headers.get('x-auth-user') || 'premium';
    const body = await request.json().catch(() => ({}));
    const count = await replaceUserItineraries(username, body.itineraries);
    return NextResponse.json({ ok: true, count });
  } catch (err) {
    console.error(`[itineraries ${label}] Error:`, err);
    return NextResponse.json({ ok: false, error: 'Gagal menyimpan itinerary' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const username = request.headers.get('x-auth-user') || 'premium';
    const body = await request.json().catch(() => ({}));
    if (body.plan && typeof body.plan === 'object') {
      const existing = await listUserItineraries(username);
      const next = [...existing.filter((p) => p.id !== body.plan.id), body.plan];
      const count = await replaceUserItineraries(username, next);
      return NextResponse.json({ ok: true, count });
    }
    const count = await replaceUserItineraries(username, body.itineraries);
    return NextResponse.json({ ok: true, count });
  } catch (err) {
    console.error('[itineraries POST] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal menambah itinerary' }, { status: 500 });
  }
}

export async function PUT(request) {
  return handleReplace(request, 'PUT');
}

export async function PATCH(request) {
  try {
    const username = request.headers.get('x-auth-user') || 'premium';
    const body = await request.json().catch(() => ({}));
    if (body.planId && body.patch && typeof body.patch === 'object') {
      const existing = await listUserItineraries(username);
      const next = existing.map((p) => (p.id === body.planId ? { ...p, ...body.patch } : p));
      const count = await replaceUserItineraries(username, next);
      return NextResponse.json({ ok: true, count });
    }
    const count = await replaceUserItineraries(username, body.itineraries);
    return NextResponse.json({ ok: true, count });
  } catch (err) {
    console.error('[itineraries PATCH] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal memperbarui itinerary' }, { status: 500 });
  }
}
