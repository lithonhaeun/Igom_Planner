'use client';

import { useEffect, useState } from 'react';
import { SectionHead } from '@/components/Kit';
import PageHeader from '@/components/PageHeader';
import { logout, startSession, useStore } from '@/lib/store';

// Claude 커넥터로 할 수 있는 것 (lib/mcp.ts 도구와 같아요)
const CAN = [
  ['일정 넣기·고치기', '"금요일 7시에 동아리 회의 넣어줘"'],
  ['할일 넣기·끝내기', '"내일 3시에 과제 제출 넣어줘"'],
  ['공부 시간 넣기', '"오늘 알고리즘 2시간 반 했어"'],
  ['가계부 기록', '"점심 김치찌개 8500원"'],
  ['일기 쓰기', '"오늘 일기 써줘, 갓생이었어"'],
  ['D-day · 목표', '"3월 2일 개강 디데이", "올해 목표 1번은 토익 900"'],
  ['하루 정리', '"오늘 하루 정리해줘"'],
] as const;

const time = (t?: number) => (t ? new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }) : '');

export default function AccountPage() {
  const { auth, save } = useStore();
  // Google 로그인에서 돌아왔을 때 결과 알려 주기 (/account?google=ok)
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get('google');
    const msg: Record<string, string | null> = { ok: null, fail: 'Google 로그인에 실패했어요. 다시 해 주세요.', denied: '이 플래너를 쓸 수 있는 Google 계정이 아니에요.', noenv: '아직 Vercel에 Google 로그인 설정(환경 변수)이 없어요.' };
    if (r && r in msg) {
      setNotice(msg[r]);
      if (r === 'ok') startSession();
      window.history.replaceState(null, '', '/account');
    }
  }, []);
  const ready = save.mode === 'on';

  return (
    <>
      <PageHeader title="계정" sub="로그인과 Claude 연결" noNav />
      <div className="trio-wrap compact">
        <div className="cols trio even">
          <section className="c">
            <SectionHead title="로그인" meta={auth.checking ? '확인 중…' : auth.loggedIn ? '로그인됨' : '로그인 전'} />
            <div className="row" style={{ gap: 14, padding: '4px 0 14px', borderBottom: '1px solid var(--line)' }}>
              <span style={{ width: 56, height: 56, borderRadius: 28, background: '#fbf3db', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, color: '#6b5a1e', flex: 'none' }}>
                {auth.email ? auth.email[0].toUpperCase() : '?'}
              </span>
              <div className="col grow" style={{ gap: 2 }}>
                <span style={{ fontSize: 18 }}>{auth.email ?? '아직 로그인 전'}</span>
                <span className="g" style={{ fontSize: 12 }}>
                  {auth.loggedIn ? '내 플래너는 이 Google 계정에 저장돼요' : 'Google 계정은 누구인지 알아보는 데만 써요. 캘린더나 메일은 보지 않아요.'}
                </span>
              </div>
            </div>
            {(auth.error || notice) && <p style={{ fontSize: 12, color: 'var(--red)', margin: '10px 0 0' }}>{notice ?? auth.error}</p>}
            <div className="row" style={{ gap: 8, padding: '12px 0' }}>
              {auth.checking ? null : auth.loggedIn ? (
                <button className="btn-o red" onClick={() => logout()}>
                  로그아웃
                </button>
              ) : (
                <a className="btn-o" href="/api/auth/google" style={{ background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' }}>
                  Google로 로그인
                </a>
              )}
            </div>
            <Section title="저장">
              <Line
                t="일정, 할일, 가계부, 일기, 하루 계획"
                s={
                  {
                    demo: '지금은 예시 데이터예요. 로그인하면 내 플래너로 바뀌어요',
                    loading: '내 데이터를 불러오고 있어요…',
                    on: save.pending ? '저장하는 중…' : `내 계정(${auth.email ?? ''})에 자동 저장돼요${save.at ? ` · ${time(save.at)} 저장` : ''}`,
                    nodb: '아직 서버에 저장소(DB)가 없어서 저장되지 않아요. Vercel에서 DB를 연결해 주세요',
                    error: `${save.error ?? '저장하지 못했어요'} · 잠시 뒤 다시 시도해요`,
                  }[save.mode]
                }
                right={null}
              />
              <Line t="Claude가 넣은 것" s="Claude가 커넥터로 넣으면 30초 안에, 또는 앱을 다시 열 때 보여요" right={null} />
            </Section>
          </section>

          <section className="c" style={{ gridColumn: 'span 2' }}>
            <ClaudeConnect ready={ready} />
          </section>
        </div>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="col" style={{ gap: 0 }}>
      <span style={{ fontSize: 14, color: 'var(--gray)', padding: '4px 0 6px' }}>{title}</span>
      {children}
    </div>
  );
}
function Line({ t, s, right }: { t: string; s: string; right: React.ReactNode }) {
  return (
    <div className="row" style={{ gap: 10, padding: '11px 0', borderBottom: '1px solid var(--line)' }}>
      <div className="col grow" style={{ gap: 1 }}>
        <span style={{ fontSize: 15 }}>{t}</span>
        <span className="g" style={{ fontSize: 12 }}>
          {s}
        </span>
      </div>
      {right}
    </div>
  );
}

/** Claude 앱에 이곰플래너 커넥터 연결하기: 연결 키 만들기 + 하는 법 */
function ClaudeConnect({ ready }: { ready: boolean }) {
  const [info, setInfo] = useState<{ created_at: string; last_used: string | null } | null | undefined>(undefined);
  const [fresh, setFresh] = useState<string | null>(null); // 방금 만든 키 (한 번만 보여요)
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const url = typeof window !== 'undefined' ? `${window.location.origin}/api/mcp` : '/api/mcp';
  useEffect(() => {
    if (!ready) return;
    fetch('/api/mcp/token', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => setInfo(j.token ?? null))
      .catch(() => setInfo(null));
  }, [ready]);
  const make = async () => {
    if (info && !confirm('새 키를 만들면 예전 키는 더 못 써요. Claude 커넥터에도 새 키로 바꿔 넣어야 해요. 만들까요?')) return;
    setErr(null);
    const r = await fetch('/api/mcp/token', { method: 'POST' }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok || !j.token) return setErr('키를 만들지 못했어요');
    setFresh(j.token);
    setInfo({ created_at: new Date().toISOString(), last_used: null });
  };
  const remove = async () => {
    if (!confirm('키를 지우면 Claude가 더 이상 이곰플래너에 넣을 수 없어요. 지울까요?')) return;
    await fetch('/api/mcp/token', { method: 'DELETE' }).catch(() => null);
    setInfo(null);
    setFresh(null);
  };
  const copy = (k: string, v: string) => {
    navigator.clipboard?.writeText(v).then(() => {
      setCopied(k);
      setTimeout(() => setCopied(null), 1500);
    });
  };
  const box = { fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 12, background: '#f6f6f4', border: '1px solid var(--line)', padding: '6px 8px', wordBreak: 'break-all' as const, flex: 1 };
  return (
    <div id="claude" className="col" style={{ gap: 0 }}>
      <SectionHead title="Claude 연결" meta={!ready ? '연결 전' : info ? '키 있음' : '키 없음'} />
      <div className="col" style={{ gap: 10 }}>
        <span className="g" style={{ fontSize: 12, lineHeight: 1.5 }}>
          이곰플래너는 Claude로 채워요. Claude 앱(폰·맥·웹)에 커넥터로 연결하면, Claude에게 말한 일정·할일·가계부·일기를 Claude가 플래너에 넣고 고쳐 줘요. 쓰는 양은 내 Claude 구독에서 나가요.
        </span>
        {!ready ? (
          <span className="g" style={{ fontSize: 12 }}>먼저 왼쪽에서 Google로 로그인해 주세요.</span>
        ) : (
          <>
            <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.7, color: '#444' }}>
              <li>아래에서 <b>연결 키</b>를 만들어요.</li>
              <li>Claude → 설정 → <b>커넥터</b> → <b>커스텀 커넥터 추가</b>를 눌러요.</li>
              <li>서버 URL은 아래 주소, 이름은 <b>이곰플래너</b>로 넣어요.</li>
              <li>
                로그인 방법 <b>API 키</b>에 연결 키(<code>igom_…</code>)를 붙여 넣고, 전송 방식은 <b>Authorization: Bearer</b> 그대로 두고 추가해요.
              </li>
            </ol>
            <div className="row" style={{ gap: 6 }}>
              <span style={box}>{url}</span>
              <button className="btn-o" style={{ fontSize: 12 }} onClick={() => copy('url', url)}>
                {copied === 'url' ? '복사됨' : '복사'}
              </button>
            </div>
            {fresh ? (
              <div className="col" style={{ gap: 6, background: '#fffbea', border: '1px solid #f0e2a6', padding: 10 }}>
                <span style={{ fontSize: 12, color: '#7a5d00' }}>새 연결 키예요. 이 화면을 벗어나면 다시 볼 수 없으니 지금 Claude에 넣어 주세요. 다른 사람에게 보여 주지 마세요.</span>
                <div className="row" style={{ gap: 6 }}>
                  <span style={box}>{fresh}</span>
                  <button className="btn-o" style={{ fontSize: 12 }} onClick={() => copy('key', fresh)}>
                    {copied === 'key' ? '복사됨' : '복사'}
                  </button>
                </div>
              </div>
            ) : info ? (
              <span className="g" style={{ fontSize: 12 }}>
                {new Date(info.created_at).toLocaleDateString('ko-KR')}에 만든 키가 있어요 ·{' '}
                {info.last_used ? `마지막으로 쓴 때 ${new Date(info.last_used).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : '아직 Claude가 쓴 적 없어요'}
              </span>
            ) : null}
            {err && <span style={{ fontSize: 12, color: 'var(--red)' }}>{err}</span>}
            <div className="row" style={{ gap: 8 }}>
              <button className="btn-o" onClick={make} style={info ? undefined : { background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' }}>
                {info ? '새 키 만들기' : '연결 키 만들기'}
              </button>
              {info && (
                <button className="btn-o red" onClick={remove}>
                  키 지우기
                </button>
              )}
            </div>
            <div className="col" style={{ gap: 0, marginTop: 4 }}>
              <span style={{ fontSize: 13, marginBottom: 2 }}>이렇게 말하면 돼요</span>
              {CAN.map(([t, ex]) => (
                <div key={t} className="row" style={{ gap: 8, padding: '6px 0', borderBottom: '1px solid var(--line)', fontSize: 13 }}>
                  <span style={{ width: 92, flex: 'none' }}>{t}</span>
                  <span className="g" style={{ fontSize: 12 }}>
                    {ex}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

