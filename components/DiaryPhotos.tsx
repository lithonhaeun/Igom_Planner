'use client';

import { useEffect } from 'react';
import type { Diary } from '@/lib/data';
import { X } from './Icons';

/** 고른 사진을 긴 변 1280px JPEG로 줄여서 저장할 수 있는 글자 주소(data URL)로 바꿔요 */
async function shrink(f: File, max = 1280): Promise<string | null> {
  const url = URL.createObjectURL(f);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } catch {
    return null; // 못 여는 사진(HEIC 등)은 건너뛰어요
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function filesToUrls(files: FileList | File[] | null | undefined) {
  const list = Array.from(files ?? []).filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
  return (await Promise.all(list.map((f) => shrink(f)))).filter((x): x is string => !!x);
}

/** 끌어다 놓은 것 중에 파일이 있는지 */
export const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes('Files');

/** 일기 안의 사진 주소들 (글 사이에 넣은 순서대로) */
export const photosOf = (d?: Diary) => (d?.blocks ?? []).flatMap((b) => (b.kind === 'photo' ? [b.src] : []));

/** 달력 칸 · 갤러리 카드에 들어가는 썸네일 */
export function PhotoThumb({ photos, className = 'diary-thumb' }: { photos?: string[]; className?: string }) {
  if (!photos?.length) return null;
  return (
    <div className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photos[0]} alt="" />
      {photos.length > 1 && <span className="thumb-more">+{photos.length - 1}</span>}
    </div>
  );
}

/** 사진 크게 보기 (바깥을 누르거나 Esc로 닫아요) */
export function PhotoViewer({ src, onClose }: { src: string | null; onClose: () => void }) {
  useEffect(() => {
    if (!src) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [src, onClose]);
  if (!src) return null;
  return (
    <div className="photo-view" onClick={onClose}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" onClick={(e) => e.stopPropagation()} />
      <button className="close photo-view-close" aria-label="닫기" onClick={onClose}>
        <X size={18} />
      </button>
    </div>
  );
}
