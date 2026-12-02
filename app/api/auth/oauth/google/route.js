import crypto from 'node:crypto';
import { NextResponse } from 'next/server';

function getPublicOrigin(request) {
  const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || new URL(request.url).host)
    .replace(/^0\.0\.0\.0/, 'localhost')
    .replace(/^127\.0\.0\.1/, 'localhost');
  const proto = request.headers.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

export async function GET(request) {
  const clientId = String(process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const origin = getPublicOrigin(request);

  if (!clientId) {
    return NextResponse.redirect(`${origin}/login?oauth_error=google_not_configured`);
  }

  const redirectUri = `${origin}/api/auth/oauth/google/callback`;
  const state = crypto.randomBytes(16).toString('hex');
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
    state,
  });

  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  res.cookies.set('cs_oauth_state', state, { httpOnly: true, sameSite: 'lax', maxAge: 300, path: '/' });
  return res;
}
