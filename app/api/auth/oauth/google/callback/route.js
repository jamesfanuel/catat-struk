import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  getUserByEmail,
  createUserInDb,
  sanitizeUser,
  signToken,
} from '@/lib/server/auth-service';
import { writeAuditLog } from '@/lib/server/audit-service';

function getPublicOrigin(request) {
  const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || new URL(request.url).host)
    .replace(/^0\.0\.0\.0/, 'localhost')
    .replace(/^127\.0\.0\.1/, 'localhost');
  const proto = request.headers.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

export async function GET(request) {
  const url = new URL(request.url);
  const origin = getPublicOrigin(request);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expectedState = request.cookies.get('cs_oauth_state')?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${origin}/login?oauth_error=oauth_failed`);
  }

  const clientId = String(process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/login?oauth_error=google_not_configured`);
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/oauth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(`${origin}/login?oauth_error=oauth_failed`);
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await userRes.json().catch(() => ({}));
    const email = String(profile.email || '').trim().toLowerCase();
    if (!email || !profile.email_verified) {
      return NextResponse.redirect(`${origin}/login?oauth_error=email_not_verified`);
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
      action: 'AUTH_LOGIN_GOOGLE',
      target: user.username,
      status: 'success',
      request,
    }).catch(() => { });

    const res = NextResponse.redirect(`${origin}/login?oauth_token=${encodeURIComponent(jwt)}`);
    res.cookies.delete('cs_oauth_state');
    return res;
  } catch (err) {
    console.error('[oauth/google/callback] Error:', err);
    return NextResponse.redirect(`${origin}/login?oauth_error=oauth_failed`);
  }
}
