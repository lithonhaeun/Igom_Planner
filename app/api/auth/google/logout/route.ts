// 이 기기에서 로그아웃
import { NextResponse } from 'next/server';
import { COOKIE } from '@/lib/google';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE);
  return res;
}
