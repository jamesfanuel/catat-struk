import { NextResponse } from 'next/server';
import {
  getUserByUsername,
  verifyPassword,
  getPasswordAttemptStatus,
  recordFailedPasswordAttempt,
  clearPasswordAttempts,
} from '@/lib/server/auth-service';

export async function POST(request) {
  try {
    const authUser = request.headers.get('x-auth-user');
    const body = await request.json().catch(() => ({}));
    const username = String(authUser || body.username || '').trim();
    const password = String(body.password || '');

    if (!username || !password) {
      return NextResponse.json({ ok: false, error: 'Password wajib diisi.' }, { status: 400 });
    }

    const row = await getUserByUsername(username);
    if (!row) {
      return NextResponse.json({ ok: false, error: 'User tidak ditemukan.' }, { status: 404 });
    }

    const attemptStatus = getPasswordAttemptStatus(row.username);
    if (attemptStatus.locked) {
      return NextResponse.json(
        {
          ok: false,
          locked: true,
          attempts: attemptStatus.attempts,
          maxAttempts: attemptStatus.maxAttempts,
          cooldownRemaining: 0,
          error: `Akun terkunci karena salah password ${attemptStatus.attempts}/${attemptStatus.maxAttempts} kali. Verifikasi email dengan kode OTP untuk membuka kunci.`,
        },
        { status: 423 }
      );
    }
    if (attemptStatus.cooldownRemaining > 0) {
      return NextResponse.json(
        {
          ok: false,
          locked: false,
          attempts: attemptStatus.attempts,
          maxAttempts: attemptStatus.maxAttempts,
          cooldownRemaining: attemptStatus.cooldownRemaining,
          error: `Tunggu ${attemptStatus.cooldownRemaining} detik sebelum mencoba password lagi (${attemptStatus.attempts}/${attemptStatus.maxAttempts} salah).`,
        },
        { status: 429 }
      );
    }

    if (!verifyPassword(password, row.password)) {
      const nextStatus = recordFailedPasswordAttempt(row.username);
      return NextResponse.json(
        {
          ok: false,
          locked: nextStatus.locked,
          attempts: nextStatus.attempts,
          maxAttempts: nextStatus.maxAttempts,
          cooldownRemaining: nextStatus.cooldownRemaining,
          error: nextStatus.locked
            ? `Password salah ${nextStatus.attempts}/${nextStatus.maxAttempts} kali. Akun terkunci — verifikasi email dengan kode OTP untuk membuka kunci.`
            : `Password salah (${nextStatus.attempts}/${nextStatus.maxAttempts}). Maksimal ${nextStatus.maxAttempts}x salah. Tunggu ${nextStatus.cooldownRemaining} detik sebelum percobaan berikutnya.`,
        },
        { status: nextStatus.locked ? 423 : 401 }
      );
    }

    clearPasswordAttempts(row.username);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[verify-password] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal memverifikasi password.' }, { status: 500 });
  }
}
