// "Google로 로그인" 버튼 → Google 로그인 화면으로 보내요
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { cookieOpts, env, redirectUri, SCOPES } from '@/lib/google';

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  let id: string;
  try {
    id = env().id;
  } catch {
    // Vercel에 환경 변수가 아직 없으면 계정 화면으로 돌아가서 알려 줘요
    return NextResponse.redirect(new URL('/account?google=noenv', origin));
  }
  const state = crypto.randomBytes(16).toString('hex');
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: id,
    redirect_uri: redirectUri(origin),
    response_type: 'code',
    scope: SCOPES.join(' '),
    prompt: 'select_account',
    state,
  }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set('igom_state', state, cookieOpts(600));
  return res;
}
