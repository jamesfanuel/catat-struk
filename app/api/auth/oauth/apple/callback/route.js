import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  getUserByEmail,
  createUserInDb,
  sanitizeUser,
  signToken,
} from '@/lib/server/auth-service';
import { writeAuditLog } from '@/lib/server/audit-service';

function decodeJwtPayload(jwt) {
  try {
    const parts = String(jwt || '').split('.');
    if (parts.length !== 3) return null;
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export async function POST(request) {
  const origin = new URL(request.url).origin;
  try {
    const form = await request.formData();
    const idToken = String(form.get('id_token') || '');
    const state = String(form.get('state') || '');
    const expectedState = request.cookies.get('cs_apple_state')?.value;

    if (!idToken || !state || !expectedState || state !== expectedState) {
      return NextResponse.redirect(`${origin}/login?oauth_error=oauth_failed`, 303);
    }

    const claims = decodeJwtPayload(idToken);
    const clientId = String(process.env.APPLE_CLIENT_ID || '').trim();
    if (!claims || claims.iss !== 'https://appleid.apple.com' || (clientId && claims.aud !== clientId)) {
      return NextResponse.redirect(`${origin}/login?oauth_error=oauth_failed`, 303);
    }

    const email = String(claims.email || '').trim().toLowerCase();
    if (!email) {
      return NextResponse.redirect(`${origin}/login?oauth_error=email_not_verified`, 303);
    }

    let row = await getUserByEmail(email);
    if (!row) {
      row = await createUserInDb({
        email,
        password: crypto.randomBytes(24).toString('hex'),
      });
    }

    const user = sanitizeUser(row);
    const jwt = signToken({
      username: user.username,
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    await writeAuditLog({
      actor: user.username,
      action: 'AUTH_LOGIN_APPLE',
      target: user.username,
      status: 'success',
      request,
    }).catch(() => {});

    const res = NextResponse.redirect(`${origin}/login?oauth_token=${encodeURIComponent(jwt)}`, 303);
    res.cookies.delete('cs_apple_state');
    return res;
  } catch (err) {
    console.error('[oauth/apple/callback] Error:', err);
    return NextResponse.redirect(`${origin}/login?oauth_error=oauth_failed`, 303);
  }
}
