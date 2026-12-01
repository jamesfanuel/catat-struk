import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  getUserByUsername,
  getUserByEmail,
  decryptField,
  maskEmail,
  createOtpToken,
  verifyOtpToken,
  clearPasswordAttempts,
} from '@/lib/server/auth-service';
import { sendTemplateEmail } from '@/lib/server/email-service';
import { writeAuditLog } from '@/lib/server/audit-service';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const action = String(body.action || 'send').trim();
    const authUser = request.headers.get('x-auth-user');
    const identifier = String(authUser || body.identifier || body.username || '').trim();

    if (!identifier) {
      return NextResponse.json({ ok: false, error: 'Username atau email wajib diisi.' }, { status: 400 });
    }

    let row = identifier.includes('@') ? await getUserByEmail(identifier) : await getUserByUsername(identifier);
    if (!row) {
      row = await getUserByUsername(identifier);
    }
    if (!row) {
      return NextResponse.json({ ok: false, error: 'Akun tidak ditemukan.' }, { status: 404 });
    }

    const realEmail = String(decryptField(row.email || '') || '').trim().toLowerCase();
    if (!realEmail || !realEmail.includes('@')) {
      return NextResponse.json(
        { ok: false, error: 'Akun ini belum memiliki email terverifikasi untuk menerima OTP.' },
        { status: 400 }
      );
    }

    if (action === 'send') {
      const otp = String(crypto.randomInt(100000, 999999));
      const otpToken = createOtpToken({
        username: row.username,
        email: realEmail,
        otp,
        type: 'unlock_otp',
      });

      const emailRes = await sendTemplateEmail({
        to: realEmail,
        template: 'otp',
        data: { username: row.username, otp },
      });

      if (!emailRes.ok) {
        return NextResponse.json(
          {
            ok: false,
            error: emailRes.error || emailRes.reason || 'Gagal mengirim email OTP.',
          },
          { status: 500 }
        );
      }

      return NextResponse.json({
        ok: true,
        otpToken,
        maskedEmail: maskEmail(realEmail),
        message: `Kode OTP verifikasi dikirim ke ${maskEmail(realEmail)}.`,
      });
    }

    if (action === 'verify') {
      const otp = String(body.otp || '').trim();
      const otpToken = String(body.otpToken || '').trim();
      if (!otp || !otpToken) {
        return NextResponse.json({ ok: false, error: 'Kode OTP wajib diisi.' }, { status: 400 });
      }

      const valid = verifyOtpToken({
        otpToken,
        username: row.username,
        email: realEmail,
        otp,
        type: 'unlock_otp',
      });
      if (!valid) {
        await writeAuditLog({ actor: row.username, action: 'AUTH_UNLOCK_OTP', target: row.username, status: 'failed', request });
        return NextResponse.json({ ok: false, error: 'Kode OTP tidak valid atau sudah kedaluwarsa.' }, { status: 401 });
      }

      clearPasswordAttempts(row.username);
      await writeAuditLog({ actor: row.username, action: 'AUTH_UNLOCK_OTP', target: row.username, status: 'success', request });
      return NextResponse.json({
        ok: true,
        message: 'Verifikasi email berhasil! Kunci akun dibuka, silakan masukkan password Anda.',
      });
    }

    return NextResponse.json({ ok: false, error: 'Aksi tidak valid.' }, { status: 400 });
  } catch (err) {
    console.error('[auth/unlock-otp] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal memproses OTP pembuka kunci.' }, { status: 500 });
  }
}
