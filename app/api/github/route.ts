// GitHub 잔디: 공개 프로필의 기여 그래프를 읽어서 날짜별 개수로 돌려줘요.
// 토큰이 필요 없고, Vercel 서버에서 1시간마다 새로 읽어요.
import { NextResponse } from 'next/server';

export const revalidate = 3600;

type Day = { date: string; level: number; count: number };

export async function GET(req: Request) {
  const user = new URL(req.url).searchParams.get('user');
  if (!user || !/^[A-Za-z0-9-]{1,39}$/.test(user)) return NextResponse.json({ error: 'bad user' }, { status: 400 });
  try {
    const r = await fetch(`https://github.com/users/${user}/contributions`, { headers: { 'User-Agent': 'igom-planner' }, next: { revalidate: 3600 } });
    if (!r.ok) throw new Error('github ' + r.status);
    const html = await r.text();
    // 말풍선: <tool-tip for="contribution-day-component-0-0">3 contributions on ...</tool-tip>
    const tips = new Map<string, number>();
    for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
      const n = m[2].match(/^(\d+)\s+contribution/);
      tips.set(m[1], n ? Number(n[1]) : 0);
    }
    // 칸: <td ... data-date="2026-12-21" id="..." data-level="2" ...>
    const days: Day[] = [];
    for (const m of html.matchAll(/<td\b[^>]*ContributionCalendar-day[^>]*>/g)) {
      const tag = m[0];
      const date = tag.match(/data-date="([\d-]+)"/)?.[1];
      if (!date) continue;
      const level = Number(tag.match(/data-level="(\d)"/)?.[1] ?? 0);
      const id = tag.match(/\bid="([^"]+)"/)?.[1];
      days.push({ date, level, count: id ? tips.get(id) ?? 0 : 0 });
    }
    if (!days.length) throw new Error('no days');
    days.sort((a, b) => a.date.localeCompare(b.date));
    return NextResponse.json({ user, days });
  } catch (e) {
    return NextResponse.json({ user, error: String(e) }, { status: 502 });
  }
}
