// Google 로그인에서 돌아오는 곳: 코드를 토큰으로 바꿔 이메일만 확인하고, 암호화한 쿠키에 넣어요
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { COOKIE, cookieOpts, env, redirectUri, seal, tokenRequest } from '@/lib/google';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (q: string) => NextResponse.redirect(new URL(`/account?google=${q}`, url.origin));
  const jar = await cookies();
  if (!url.searchParams.get('code') || url.searchParams.get('state') !== jar.get('igom_state')?.value) return back('fail');
  try {
    const { id, secret, allowed } = env();
    const t = await tokenRequest({ code: url.searchParams.get('code')!, client_id: id, client_secret: secret, redirect_uri: redirectUri(url.origin), grant_type: 'authorization_code' });
    const payload = t.id_token ? JSON.parse(Buffer.from(t.id_token.split('.')[1], 'base64url').toString('utf8')) : {};
    const email = String(payload.email ?? '').toLowerCase();
    if (!email || payload.email_verified === false) return back('fail');
    if (allowed && !allowed.includes(email)) return back('denied');
    const res = back('ok');
    res.cookies.set(COOKIE, seal({ email }), cookieOpts(60 * 60 * 24 * 365));
    res.cookies.delete('igom_state');
    return res;
  } catch {
    return back('fail');
  }
}
