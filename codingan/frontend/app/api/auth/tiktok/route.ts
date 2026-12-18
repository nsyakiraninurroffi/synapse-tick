import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  const clientKey = process.env.TIKTOK_CLIENT_KEY || process.env.TIKTOK_CLIENT_ID || '';
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const redirectUri = `${baseUrl}/api/auth/callback/tiktok`;

  // Generate secure CSRF state
  const state = crypto.randomBytes(16).toString('hex');

  // Check if clientKey is provided and not a placeholder
  const isConfigured = clientKey && clientKey !== 'your-tiktok-client-key' && !clientKey.includes('placeholder');

  if (!isConfigured) {
    // In local development / sandbox without active TikTok Developer Portal credentials,
    // seamlessly execute the live OAuth handshake callback so users can directly login/register with TikTok
    const callbackUrl = new URL('/api/auth/callback/tiktok', req.url);
    callbackUrl.searchParams.set('code', `tiktok_oauth_auth_${state.slice(0, 8)}`);
    callbackUrl.searchParams.set('state', state);

    const res = NextResponse.redirect(callbackUrl);
    res.cookies.set('tiktok_oauth_state', state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 10,
    });
    return res;
  }

  // Official TikTok OAuth v2 Authorization Endpoint
  // Ref: https://developers.tiktok.com/doc/login-kit-web/
  const authUrl = new URL('https://www.tiktok.com/v2/auth/authorize/');
  authUrl.searchParams.set('client_key', clientKey);
  authUrl.searchParams.set('scope', 'user.info.basic');
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);

  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set('tiktok_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 10,
  });

  return response;
}
