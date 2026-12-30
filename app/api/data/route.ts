// 내 데이터 불러오기(GET) · 저장하기(PUT { key, value }) · 지우기(PUT { key, value: null })
// 주인은 Google 로그인 쿠키의 이메일이라, 다른 사람 데이터는 읽거나 쓸 수 없어요
import { NextResponse } from 'next/server';
import { hasDb, sql } from '@/lib/db';
import { sessionEmail } from '@/lib/google';

export const dynamic = 'force-dynamic';
const KEY = /^[a-z]+(\/[A-Za-z0-9_-]{1,64})?$/; // 예: todos, diary/d3

async function who() {
  if (!hasDb()) return { err: NextResponse.json({ error: 'nodb' }, { status: 503 }) };
  const email = await sessionEmail().catch(() => null);
  if (!email) return { err: NextResponse.json({ error: 'not connected' }, { status: 401 }) };
  return { email };
}

// ?since=밀리초 를 주면 그 뒤에 바뀐 것만 줘요 (Claude가 커넥터로 넣은 걸 앱이 다시 받아올 때)
export async function GET(req: Request) {
  const w = await who();
  if (w.err) return w.err;
  const since = Number(new URL(req.url).searchParams.get('since') ?? 0) || 0;
  try {
    const { q, ready } = sql();
    await ready;
    const rows = (await q`select key, value, (extract(epoch from updated_at) * 1000)::float8 as ts from user_data
                          where email = ${w.email} and updated_at > to_timestamp(${since / 1000})`) as { key: string; value: unknown; ts: number }[];
    return NextResponse.json({ data: Object.fromEntries(rows.map((r) => [r.key, r.value])), ts: rows.reduce((m, r) => Math.max(m, Number(r.ts)), since) });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const w = await who();
  if (w.err) return w.err;
  const body = (await req.json().catch(() => null)) as { key?: string; value?: unknown } | null;
  if (!body?.key || !KEY.test(body.key)) return NextResponse.json({ error: 'bad key' }, { status: 400 });
  try {
    const { q, ready } = sql();
    await ready;
    // 지울 때도 null로 남겨 둬요 → 다른 기기가 '지워졌다'는 걸 받아 갈 수 있어요
    await q`insert into user_data (email, key, value) values (${w.email}, ${body.key}, ${JSON.stringify(body.value ?? null)}::jsonb)
            on conflict (email, key) do update set value = excluded.value, updated_at = now()`;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
