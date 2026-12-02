import { NextResponse } from 'next/server';
import {
  getUserByUsername,
  getUserByEmail,
  createUserInDb,
  countUsersInDb,
  verifyOtpToken,
  sanitizeUser,
  signToken,
} from '@/lib/server/auth-service';
import { sendTemplateEmail } from '@/lib/server/email-service';
import { writeAuditLog } from '@/lib/server/audit-service';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { email = '', phone = '', password, otp = '', otpToken = '' } = body;
    const cleanEmail = String(email || body.username || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').replace(/[^\d+]/g, '').trim();
    const cleanUser = cleanEmail;

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return NextResponse.json({ ok: false, error: 'Email wajib diisi untuk pendaftaran.' }, { status: 400 });
    }
    if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 9) {
      return NextResponse.json({ ok: false, error: 'No. Handphone (WhatsApp) wajib diisi.' }, { status: 400 });
    }
    if (!password) {
      return NextResponse.json({ ok: false, error: 'Password wajib diisi.' }, { status: 400 });
    }
    if (!otp || !otpToken || !verifyOtpToken({ otpToken, username: cleanUser, email: cleanEmail, otp })) {
      return NextResponse.json({ ok: false, error: 'Kode OTP salah atau sudah kadaluarsa.' }, { status: 400 });
    }

    const [existingUser, existingEmail] = await Promise.all([
      getUserByUsername(cleanUser),
      getUserByEmail(cleanEmail),
    ]);
    if (existingUser || existingEmail) {
      return NextResponse.json({ ok: false, error: 'Email sudah terdaftar. Silakan masuk.' }, { status: 409 });
    }

    const created = await createUserInDb({ username: cleanUser, email: cleanEmail, phone: cleanPhone, password, sheetUrl: '' });
    const userNumber = await countUsersInDb();
    const user = sanitizeUser(created);
    await writeAuditLog({
      actor: user.username,
      action: 'AUTH_REGISTER',
      target: cleanEmail,
      status: 'success',
      details: `User #${userNumber}`,
      request,
    });
    const token = signToken({
      username: user.username,
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    sendTemplateEmail({
      to: cleanEmail,
      template: 'welcome',
      data: {
        username: user.username,
        untilLabel: user.is_lifetime ? 'Premium Selamanya' : (user.is_premium_until || 'Reguler'),
        userNumber,
      },
    }).catch((e) => console.error('[auth/register] Welcome email error:', e));

    return NextResponse.json({ ok: true, token, user, userNumber });
  } catch (err) {
    console.error('[auth/register] Internal error:', err);
    return NextResponse.json({ ok: false, error: 'Terjadi gangguan pada server.' }, { status: 500 });
  }
}
