import { NextResponse } from 'next/server';
import { recordVisitorImpression, listVisitorImpressions } from '@/lib/server/visitor-audit-service';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const sessionId = String(body.sessionId || '').trim();
    if (!sessionId) {
      return NextResponse.json({ ok: false, error: 'sessionId wajib diisi' }, { status: 400 });
    }
    const result = await recordVisitorImpression({
      sessionId,
      visitorLabel: body.visitorLabel || (body.isDemo ? 'Demo Guest' : 'Public Visitor'),
      isDemo: Boolean(body.isDemo),
      path: body.path || '/',
      referrer: body.referrer || '',
      utmSource: body.utmSource || '',
      durationSec: Number(body.durationSec) || 0,
      request,
    });
    return NextResponse.json({ ok: true, ...(result || {}) });
  } catch (err) {
    console.error('[visitor-log POST] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal mencatat log pengunjung.' }, { status: 500 });
  }
}

export async function GET(request) {
  try {
    const authUser = request.headers.get('x-auth-user');
    if (!authUser) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }
    const limit = Number(request.nextUrl?.searchParams?.get('limit')) || 150;
    const demoOnly = request.nextUrl?.searchParams?.get('demoOnly') === '1';
    const logs = await listVisitorImpressions({ limit, demoOnly });
    const totalVisits = logs.length;
    const demoVisits = logs.filter((l) => l.is_demo).length;
    const avgDurationSec = totalVisits > 0
      ? Math.round(logs.reduce((s, l) => s + (Number(l.duration_sec) || 0), 0) / totalVisits)
      : 0;
    return NextResponse.json({
      ok: true,
      summary: { totalVisits, demoVisits, avgDurationSec },
      logs,
    });
  } catch (err) {
    console.error('[visitor-log GET] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal memuat log pengunjung.' }, { status: 500 });
  }
}
