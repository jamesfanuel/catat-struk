import crypto from 'node:crypto';
import { NextResponse } from 'next/server';

export async function GET(request) {
  const clientId = String(process.env.APPLE_CLIENT_ID || '').trim();
  const origin = new URL(request.url).origin;

  if (!clientId) {
    return NextResponse.redirect(`${origin}/login?oauth_error=apple_not_configured`);
  }

  const redirectUri = `${origin}/api/auth/oauth/apple/callback`;
  const state = crypto.randomBytes(16).toString('hex');
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code id_token',
    response_mode: 'form_post',
    scope: 'name email',
    state,
  });

  const res = NextResponse.redirect(`https://appleid.apple.com/auth/authorize?${params.toString()}`);
  res.cookies.set('cs_apple_state', state, { httpOnly: true, sameSite: 'none', secure: true, maxAge: 300, path: '/' });
  return res;
}
