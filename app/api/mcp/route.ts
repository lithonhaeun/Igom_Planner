// 이곰플래너 Claude 커넥터 (MCP, Streamable HTTP · 상태 없이 JSON으로 답해요)
// Claude 앱 → 커넥터 추가 → 주소: https://igom-planner.vercel.app/api/mcp
// 인증: 요청 헤더 Authorization: Bearer <계정 페이지에서 만든 연결 키>
import { NextResponse } from 'next/server';
import { hasDb, tokenEmail } from '@/lib/db';
import { INSTRUCTIONS, TOOLS } from '@/lib/mcp';

export const dynamic = 'force-dynamic';

type Rpc = { jsonrpc: '2.0'; id?: string | number | null; method: string; params?: Record<string, unknown> };
const ok = (id: Rpc['id'], result: unknown) => ({ jsonrpc: '2.0', id, result });
const fail = (id: Rpc['id'], code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

function keyOf(req: Request) {
  const h = req.headers.get('authorization') ?? '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  // 헤더를 못 넣는 곳을 위해 주소 뒤 ?key= 도 받아요
  return (m?.[1] ?? req.headers.get('x-igom-key') ?? new URL(req.url).searchParams.get('key') ?? '').trim();
}

async function handle(email: string, msg: Rpc) {
  switch (msg.method) {
    case 'initialize':
      return ok(msg.id, {
        protocolVersion: typeof msg.params?.protocolVersion === 'string' ? msg.params.protocolVersion : '2025-06-18',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'igom-planner', title: '이곰플래너', version: '1.0.0' },
        instructions: INSTRUCTIONS,
      });
    case 'ping':
      return ok(msg.id, {});
    case 'tools/list':
      return ok(msg.id, { tools: TOOLS.map(({ run: _run, ...t }) => t) });
    case 'tools/call': {
      const name = String(msg.params?.name ?? '');
      const tool = TOOLS.find((t) => t.name === name);
      if (!tool) return fail(msg.id, -32602, `모르는 도구: ${name}`);
      try {
        const text = await tool.run(email, (msg.params?.arguments as Record<string, unknown>) ?? {});
        return ok(msg.id, { content: [{ type: 'text', text }] });
      } catch (e) {
        return ok(msg.id, { content: [{ type: 'text', text: `실패: ${(e as Error).message}` }], isError: true });
      }
    }
    default:
      return fail(msg.id, -32601, `지원하지 않는 요청: ${msg.method}`);
  }
}

export async function POST(req: Request) {
  if (!hasDb()) return NextResponse.json(fail(null, -32000, '서버에 저장소(DB)가 없어요'), { status: 503 });
  const email = await tokenEmail(keyOf(req)).catch(() => null);
  if (!email) return NextResponse.json(fail(null, -32001, '연결 키가 없거나 틀렸어요. 이곰플래너 계정 페이지에서 키를 만들어 넣어 주세요.'), { status: 401 });
  const body = (await req.json().catch(() => null)) as Rpc | Rpc[] | null;
  if (!body) return NextResponse.json(fail(null, -32700, 'JSON을 읽을 수 없어요'), { status: 400 });
  const msgs = Array.isArray(body) ? body : [body];
  // id가 없는 건 알림(notification)이라 답하지 않아요
  const answers = await Promise.all(msgs.filter((m) => m.id !== undefined && m.id !== null).map((m) => handle(email, m)));
  if (!answers.length) return new Response(null, { status: 202 });
  return NextResponse.json(Array.isArray(body) ? answers : answers[0]);
}

// 서버에서 먼저 보내는 스트림은 쓰지 않아요
export async function GET() {
  return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
}
export async function DELETE() {
  return new Response(null, { status: 405, headers: { Allow: 'POST' } });
}
