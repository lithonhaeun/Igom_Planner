// Google 로그인 (서버에서만 써요) — 누구인지(이메일) 알아보는 데만 써요. 캘린더 등 다른 권한은 받지 않아요.
// - 로그인하면 이메일을 암호화해서 이 기기의 쿠키(httpOnly)에 넣어 둬요.
// - 필요한 값은 Vercel 환경 변수: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SESSION_SECRET
//   (선택) ALLOWED_EMAIL: 이 이메일들만 로그인할 수 있게 막아요 (쉼표로 여러 개)
import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const COOKIE = 'igom_s';
export const SCOPES = ['openid', 'email'];

export function env() {
  const id = process.env.GOOGLE_CLIENT_ID, secret = process.env.GOOGLE_CLIENT_SECRET, session = process.env.SESSION_SECRET;
  if (!id || !secret || !session) throw new Error('missing env: GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / SESSION_SECRET');
  const allowed = process.env.ALLOWED_EMAIL?.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  return { id, secret, session, allowed: allowed?.length ? allowed : undefined };
}
export const redirectUri = (origin: string) => `${origin}/api/auth/google/callback`;

/* ---------- 쿠키 암호화 (AES-256-GCM) ---------- */
const key = () => crypto.createHash('sha256').update(env().session).digest();
export function seal(obj: unknown) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString('base64url');
}
export function unseal<T>(s?: string): T | null {
  if (!s) return null;
  try {
    const b = Buffer.from(s, 'base64url');
    const d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')) as T;
  } catch {
    return null;
  }
}
export const cookieOpts = (maxAge: number) => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge });

export type Session = { email: string };

/** 로그인한 사람의 이메일 — 저장 데이터의 주인을 정할 때 써요 */
export async function sessionEmail(): Promise<string | null> {
  const jar = await cookies();
  return unseal<Session>(jar.get(COOKIE)?.value)?.email || null;
}

export async function tokenRequest(body: Record<string, string>) {
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error_description || j.error || 'token error');
  return j as { access_token: string; expires_in: number; id_token?: string };
}
