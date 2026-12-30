// 계정별 데이터 저장소 (Vercel에 붙인 Neon Postgres)
// - user_data: (이메일, 이름표, 값) — 할일·가계부·일기 등
// - mcp_tokens: Claude 커넥터 연결 키 (키 자체는 저장하지 않고 sha256 지문만 저장해요)
// 표가 없으면 처음 쓸 때 만들어요.
import { createHash, randomBytes } from 'node:crypto';
import { neon } from '@neondatabase/serverless';

const url = () => process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
export const hasDb = () => !!url();

let ready: Promise<unknown> | null = null;
export function sql() {
  const q = neon(url()!);
  ready ??= Promise.all([
    q`create table if not exists user_data (
      email text not null,
      key text not null,
      value jsonb not null,
      updated_at timestamptz not null default now(),
      primary key (email, key)
    )`,
    q`create table if not exists mcp_tokens (
      hash text primary key,
      email text not null,
      created_at timestamptz not null default now(),
      last_used timestamptz
    )`,
  ]).catch((e) => {
    ready = null; // 실패하면 다음에 다시 시도
    throw e;
  });
  return { q, ready };
}

/* ---------- 한 사람의 데이터 한 칸 읽고 쓰기 (서버에서) ---------- */
export async function readKey<T>(email: string, key: string): Promise<T | undefined> {
  const { q, ready } = sql();
  await ready;
  const rows = (await q`select value from user_data where email = ${email} and key = ${key}`) as { value: T }[];
  return rows[0]?.value;
}
export async function readPrefix<T>(email: string, prefix: string): Promise<{ key: string; value: T }[]> {
  const { q, ready } = sql();
  await ready;
  return (await q`select key, value from user_data where email = ${email} and key like ${prefix + '%'} order by key`) as { key: string; value: T }[];
}
export async function writeKey(email: string, key: string, value: unknown) {
  const { q, ready } = sql();
  await ready;
  await q`insert into user_data (email, key, value) values (${email}, ${key}, ${JSON.stringify(value)}::jsonb)
          on conflict (email, key) do update set value = excluded.value, updated_at = now()`;
}

/* ---------- Claude 연결 키 ---------- */
const hash = (t: string) => createHash('sha256').update(t).digest('hex');
/** 새 키를 만들어요. 예전 키는 지워져서 더 못 써요. 키는 이때 한 번만 보여 줘요 */
export async function createToken(email: string) {
  const { q, ready } = sql();
  await ready;
  const token = 'igom_' + randomBytes(24).toString('base64url');
  await q`delete from mcp_tokens where email = ${email}`;
  await q`insert into mcp_tokens (hash, email) values (${hash(token)}, ${email})`;
  return token;
}
export async function deleteTokens(email: string) {
  const { q, ready } = sql();
  await ready;
  await q`delete from mcp_tokens where email = ${email}`;
}
export async function tokenInfo(email: string) {
  const { q, ready } = sql();
  await ready;
  const rows = (await q`select created_at, last_used from mcp_tokens where email = ${email} limit 1`) as { created_at: string; last_used: string | null }[];
  return rows[0] ?? null;
}
/** 키로 주인 이메일 찾기 */
export async function tokenEmail(token: string) {
  if (!/^igom_[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const { q, ready } = sql();
  await ready;
  const rows = (await q`update mcp_tokens set last_used = now() where hash = ${hash(token)} returning email`) as { email: string }[];
  return rows[0]?.email ?? null;
}
