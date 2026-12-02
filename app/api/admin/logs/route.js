import { NextResponse } from 'next/server';
import { listAuditLogs } from '@/lib/server/audit-service';
import { listVisitorImpressions } from '@/lib/server/visitor-audit-service';

export async function GET(request) {
  try {
    const type = request.nextUrl?.searchParams?.get('type') || 'auth';
    const limit = Number(request.nextUrl?.searchParams?.get('limit')) || 150;
    if (type === 'visitor') {
      const demoOnly = request.nextUrl?.searchParams?.get('demoOnly') === '1';
      const logs = await listVisitorImpressions({ limit, demoOnly });
      return NextResponse.json({ ok: true, type: 'visitor', logs });
    }
    const logs = await listAuditLogs({ limit });
    return NextResponse.json({ ok: true, type: 'auth', logs });
  } catch (err) {
    console.error('[admin/logs GET] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal memuat audit log.' }, { status: 500 });
  }
}
