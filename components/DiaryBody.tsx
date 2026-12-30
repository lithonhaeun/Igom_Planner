'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import type { DiaryBlock } from '@/lib/data';
import { filesToUrls, hasFiles, PhotoViewer } from './DiaryPhotos';
import { ArrowUp, Plus, X } from './Icons';

let seq = 0;
const bid = () => `b${Date.now().toString(36)}${seq++}`;
const text = (t = ''): DiaryBlock => ({ id: bid(), kind: 'text', text: t });
const photo = (src: string): DiaryBlock => ({ id: bid(), kind: 'photo', src });

/** 예전 일기(본문만 있는 것)도 블록으로 바꿔요 */
export function toBlocks(body?: string, blocks?: DiaryBlock[]): DiaryBlock[] {
  return normalize(blocks?.length ? blocks : [text(body ?? '')]);
}

/** 블록 순서 정리: 글이 이어지면 합치고, 사진 바로 밑에는 항상 글 칸이 있게 해요 */
function normalize(list: DiaryBlock[]): DiaryBlock[] {
  const out: DiaryBlock[] = [];
  for (const b of list) {
    const last = out[out.length - 1];
    if (b.kind === 'text' && last?.kind === 'text') {
      out[out.length - 1] = { ...last, text: [last.text, b.text].filter(Boolean).join('\n') };
    } else out.push(b);
  }
  if (!out.length || out[0].kind === 'photo') out.unshift(text());
  if (out[out.length - 1].kind === 'photo') out.push(text());
  return out;
}

export const blocksToText = (blocks: DiaryBlock[]) =>
  blocks
    .flatMap((b) => (b.kind === 'text' ? [b.text.trim()] : []))
    .filter(Boolean)
    .join('\n\n');

const HAND = { fontFamily: 'var(--f-hand)', fontSize: 16, lineHeight: 1.6, color: '#333' } as const;

/** 읽기: 글 → 사진 → 그 밑에 글 … 블로그처럼 위에서 아래로 */
export function DiaryBodyView({ blocks, empty = '아직 본문이 없어요. 아래 “글·사진 고치기”로 써 보세요.' }: { blocks: DiaryBlock[]; empty?: string }) {
  const [big, setBig] = useState<string | null>(null);
  const shown = blocks.filter((b) => b.kind === 'photo' || b.text.trim());
  if (!shown.length) return <p style={{ ...HAND, color: '#aaa' }}>{empty}</p>;
  return (
    <div className="col diary-body" style={{ gap: 14 }}>
      {shown.map((b) =>
        b.kind === 'text' ? (
          <div key={b.id} style={{ ...HAND, margin: 0 }}>
            {b.text.split('\n').map((line, i) => (
              <Line key={i} line={line} />
            ))}
          </div>
        ) : (
          <button key={b.id} className="body-photo" onClick={() => setBig(b.src)} aria-label="사진 크게 보기">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.src} alt="일기 사진" />
          </button>
        ),
      )}
      <PhotoViewer src={big} onClose={() => setBig(null)} />
    </div>
  );
}

/** **굵게** 표시 */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/).map((p, i) => (/^\*\*[^*]+\*\*$/.test(p) ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>))}
    </>
  );
}
/** 글 한 줄: Notion에서 온 글머리(- ), 구분선(---), 제목(#)도 보기 좋게 */
function Line({ line }: { line: string }) {
  if (/^-{3,}$/.test(line.trim())) return <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '10px 0' }} />;
  if (!line.trim()) return <div style={{ height: '0.8em' }} />;
  let m;
  if ((m = line.match(/^- \[( |x)\] (.*)$/))) return <div>{m[1] === 'x' ? '☑' : '☐'} <Rich text={m[2]} /></div>;
  if ((m = line.match(/^[-*] (.*)$/))) return <div style={{ paddingLeft: 14, textIndent: -14 }}>• <Rich text={m[1]} /></div>;
  if ((m = line.match(/^(#{1,3}) (.*)$/))) return <div style={{ fontSize: m[1].length === 1 ? 22 : m[1].length === 2 ? 19 : 17, fontWeight: 600, marginTop: 6 }}><Rich text={m[2]} /></div>;
  if ((m = line.match(/^> (.*)$/))) return <div style={{ borderLeft: '3px solid var(--line)', paddingLeft: 10, color: '#555' }}><Rich text={m[1]} /></div>;
  return <div><Rich text={line} /></div>;
}

/** 글 칸: 내용만큼 길어져요 */
function AutoText({
  value,
  placeholder,
  onChange,
  onCaret,
  onDropFiles,
  autoFocus,
}: {
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
  onCaret: (pos: number) => void;
  onDropFiles: (urls: string[], pos: number) => void;
  autoFocus?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [over, setOver] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  const caret = () => onCaret(ref.current?.selectionStart ?? value.length);
  return (
    <textarea
      ref={ref}
      className={`body-text ${over ? 'over' : ''}`}
      value={value}
      rows={1}
      autoFocus={autoFocus}
      placeholder={placeholder}
      onChange={(e) => {
        onChange(e.target.value);
        onCaret(e.target.selectionStart);
      }}
      onSelect={caret}
      onFocus={caret}
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setOver(false);
        // 글이 비어 있지 않으면 놓은 칸의 맨 끝, 커서가 이 칸에 있었다면 커서 자리에 넣어요
        const pos = document.activeElement === ref.current ? ref.current!.selectionStart : value.length;
        filesToUrls(e.dataTransfer.files).then((urls) => urls.length && onDropFiles(urls, pos));
      }}
      style={HAND}
    />
  );
}

/**
 * 쓰기: 블로그 글쓰기처럼
 * - "사진 넣기"를 누르거나 글 칸에 사진을 끌어다 놓으면 커서 자리에 사진이 들어가고, 바로 밑에 이어 쓸 글 칸이 생겨요.
 * - 사진은 ↑ ↓로 자리를 옮기고 ×로 빼요.
 */
export function DiaryBodyEditor({ blocks, onChange }: { blocks: DiaryBlock[]; onChange: (b: DiaryBlock[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<{ id: string; pos: number } | null>(null);
  const [big, setBig] = useState<string | null>(null);

  /** 글 칸(id)의 pos 자리에서 글을 나누고 그 사이에 사진을 넣어요 */
  const insert = (urls: string[], at = caret.current) => {
    const target = at && blocks.find((b) => b.id === at.id && b.kind === 'text');
    const pics = urls.map(photo);
    if (!target || target.kind !== 'text') return onChange(normalize([...blocks, ...pics, text()]));
    const before = target.text.slice(0, at!.pos).replace(/\n+$/, '');
    const after = target.text.slice(at!.pos).replace(/^\n+/, '');
    const i = blocks.indexOf(target);
    const next = [...blocks.slice(0, i), { ...target, text: before }, ...pics, text(after), ...blocks.slice(i + 1)];
    caret.current = null;
    onChange(normalize(next));
  };
  const setText = (id: string, t: string) => onChange(blocks.map((b) => (b.id === id && b.kind === 'text' ? { ...b, text: t } : b)));
  const remove = (id: string) => onChange(normalize(blocks.filter((b) => b.id !== id)));
  /** 사진을 위·아래 글 칸 너머로 옮겨요 */
  const move = (id: string, dir: -1 | 1) => {
    const list = [...blocks];
    const i = list.findIndex((b) => b.id === id);
    let j = i + dir;
    while (j >= 0 && j < list.length && list[j].kind === 'text' && !(list[j] as { text: string }).text.trim()) j += dir;
    if (j < 0 || j >= list.length) return;
    const [b] = list.splice(i, 1);
    list.splice(dir < 0 ? j : j, 0, b);
    onChange(normalize(list));
  };
  const photoCount = blocks.filter((b) => b.kind === 'photo').length;
  let seenPhoto = false;

  return (
    <div className="col diary-body editing" style={{ gap: 10 }}>
      <div className="row body-tools">
        <button className="btn-o" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }} onClick={() => input.current?.click()}>
          <Plus size={14} /> 사진 넣기
        </button>
        <span className="g" style={{ fontSize: 12 }}>
          커서가 있는 자리에 들어가요. 글 사이에 끌어다 놓아도 돼요.
        </span>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = '';
            filesToUrls(files).then((urls) => urls.length && insert(urls));
          }}
        />
      </div>
      {blocks.map((b, i) => {
        if (b.kind === 'text') {
          const afterPhoto = i > 0;
          return (
            <AutoText
              key={b.id}
              value={b.text}
              autoFocus={afterPhoto && !b.text && i === blocks.length - 1 && photoCount > 0}
              placeholder={afterPhoto ? '사진 아래에 이어서 써요' : '일기를 입력하세요\n(사진은 드래그)'}
              onChange={(t) => setText(b.id, t)}
              onCaret={(pos) => (caret.current = { id: b.id, pos })}
              onDropFiles={(urls, pos) => insert(urls, { id: b.id, pos })}
            />
          );
        }
        const first = !seenPhoto;
        seenPhoto = true;
        return (
          <div key={b.id} className="body-photo edit">
            <button className="photo-open" onClick={() => setBig(b.src)} aria-label="사진 크게 보기">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.src} alt="일기 사진" />
            </button>
            {first && photoCount > 1 && <span className="photo-cover">대표</span>}
            <div className="photo-tools">
              <button aria-label="사진 위로" onClick={() => move(b.id, -1)}>
                <ArrowUp size={14} />
              </button>
              <button aria-label="사진 아래로" onClick={() => move(b.id, 1)}>
                <span style={{ display: 'inline-flex', transform: 'rotate(180deg)' }}>
                  <ArrowUp size={14} />
                </span>
              </button>
              <button aria-label="사진 빼기" onClick={() => remove(b.id)}>
                <X size={14} />
              </button>
            </div>
          </div>
        );
      })}
      <PhotoViewer src={big} onClose={() => setBig(null)} />
    </div>
  );
}
