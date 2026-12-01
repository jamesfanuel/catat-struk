import { NextResponse } from 'next/server';
import {
  getUserByUsername,
  getUserByEmail,
  verifyPassword,
  sanitizeUser,
  signToken,
  decryptField,
  getPasswordAttemptStatus,
  recordFailedPasswordAttempt,
  clearPasswordAttempts,
} from '@/lib/server/auth-service';
import { sendTemplateEmail } from '@/lib/server/email-service';
import { writeAuditLog } from '@/lib/server/audit-service';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { username, password } = body;
    const cleanId = String(username || '').trim();

    if (!cleanId || !password) {
      return NextResponse.json({ ok: false, error: 'Username/email dan password wajib diisi.' }, { status: 400 });
    }

    let row = null;
    if (cleanId.includes('@')) {
      row = await getUserByEmail(cleanId);
    }
    if (!row) {
      row = await getUserByUsername(cleanId);
    }
    if (!row) {
      await writeAuditLog({ actor: cleanId, action: 'AUTH_LOGIN', target: cleanId, status: 'failed', details: 'User not found', request });
      return NextResponse.json(
        {
          ok: false,
          notRegistered: true,
          error: 'Akun tidak ditemukan. Silakan daftar akun baru terlebih dahulu.',
        },
        { status: 404 }
      );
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
          error: `Akun terkunci karena salah password ${attemptStatus.attempts}/${attemptStatus.maxAttempts} kali. Silakan verifikasi email dengan kode OTP untuk membuka kunci.`,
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
          error: `Terlalu cepat. Tunggu ${attemptStatus.cooldownRemaining} detik sebelum mencoba password lagi (${attemptStatus.attempts}/${attemptStatus.maxAttempts} salah).`,
        },
        { status: 429 }
      );
    }

    if (!verifyPassword(password, row.password)) {
      const nextStatus = recordFailedPasswordAttempt(row.username);
      await writeAuditLog({
        actor: row.username,
        action: 'AUTH_LOGIN',
        target: row.username,
        status: 'failed',
        details: `Invalid password (${nextStatus.attempts}/${nextStatus.maxAttempts})`,
        request,
      });
      return NextResponse.json(
        {
          ok: false,
          locked: nextStatus.locked,
          attempts: nextStatus.attempts,
          maxAttempts: nextStatus.maxAttempts,
          cooldownRemaining: nextStatus.cooldownRemaining,
          error: nextStatus.locked
            ? `Password salah ${nextStatus.attempts}/${nextStatus.maxAttempts} kali. Akun otomatis terkunci — verifikasi email dengan kode OTP untuk membuka kunci.`
            : `Password salah (${nextStatus.attempts}/${nextStatus.maxAttempts}). Maksimal ${nextStatus.maxAttempts}x salah. Tunggu ${nextStatus.cooldownRemaining} detik sebelum percobaan berikutnya.`,
        },
        { status: nextStatus.locked ? 423 : 401 }
      );
    }

    clearPasswordAttempts(row.username);

    const user = sanitizeUser(row);
    await writeAuditLog({ actor: user.username, action: 'AUTH_LOGIN', target: user.username, status: 'success', request });
    const token = signToken({
      username: user.username,
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    const realEmail = decryptField(row.email || '');
    if (realEmail && user.is_expiring_soon) {
      sendTemplateEmail({
        to: realEmail,
        template: 'expiry_reminder',
        data: {
          username: user.username,
          untilLabel: user.is_premium_until,
          daysRemaining: user.days_remaining,
        },
      }).catch((e) => console.error('[auth/login] Expiry email error:', e));
    }

    return NextResponse.json({ ok: true, token, user });
  } catch (err) {
    console.error('[auth/login] Internal error:', err);
    return NextResponse.json({ ok: false, error: 'Terjadi gangguan pada server.' }, { status: 500 });
  }
}
