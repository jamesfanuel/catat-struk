import { NextResponse } from 'next/server';
import { markUserSeenVersion } from '@/lib/server/auth-service';

export async function POST(request) {
  try {
    const username = request.headers.get('x-auth-user');
    const body = await request.json().catch(() => ({}));
    const version = String(body.version || '').trim();
    if (!username || !version) {
      return NextResponse.json({ ok: false, error: 'Version wajib diisi.' }, { status: 400 });
    }
    const ok = await markUserSeenVersion(username, version);
    return NextResponse.json({ ok, version });
  } catch (err) {
    console.error('[auth/seen-version] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal menyimpan status versi.' }, { status: 500 });
  }
}
