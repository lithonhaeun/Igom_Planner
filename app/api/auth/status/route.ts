// 이 기기가 로그인돼 있는지
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { COOKIE, env, unseal, type Session } from '@/lib/google';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    env();
  } catch {
    return NextResponse.json({ loggedIn: false, reason: 'noenv' });
  }
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return NextResponse.json({ loggedIn: false, reason: 'nocookie' });
  const s = unseal<Session>(raw);
  if (!s?.email) return NextResponse.json({ loggedIn: false, reason: 'badcookie' });
  return NextResponse.json({ loggedIn: true, email: s.email });
}
