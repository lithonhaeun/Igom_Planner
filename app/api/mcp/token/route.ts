// Claude 연결 키: 있는지 보기(GET) · 새로 만들기(POST, 한 번만 보여 줘요) · 지우기(DELETE)
import { NextResponse } from 'next/server';
import { createToken, deleteTokens, hasDb, tokenInfo } from '@/lib/db';
import { sessionEmail } from '@/lib/google';

export const dynamic = 'force-dynamic';

async function who() {
  if (!hasDb()) return { err: NextResponse.json({ error: 'nodb' }, { status: 503 }) };
  const email = await sessionEmail().catch(() => null);
  if (!email) return { err: NextResponse.json({ error: 'not connected' }, { status: 401 }) };
  return { email };
}

export async function GET() {
  const w = await who();
  if (w.err) return w.err;
  return NextResponse.json({ token: await tokenInfo(w.email) });
}
export async function POST() {
  const w = await who();
  if (w.err) return w.err;
  return NextResponse.json({ token: await createToken(w.email) });
}
export async function DELETE() {
  const w = await who();
  if (w.err) return w.err;
  await deleteTokens(w.email);
  return NextResponse.json({ ok: true });
}
