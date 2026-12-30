import { ChevronLeft, ChevronRight } from './Icons';

/** Figma 페이지 머리: 높이 145, 제목 60 / 부제 24 회색, 오른쪽에 extras + ‹ 오늘 › */
export default function PageHeader({
  title,
  sub,
  extras,
  todayLabel = '오늘',
  onPrev,
  onNext,
  onToday,
  noNav,
}: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  extras?: React.ReactNode;
  todayLabel?: string;
  onPrev?: () => void;
  onNext?: () => void;
  onToday?: () => void;
  noNav?: boolean;
}) {
  return (
    <header className="ph">
      <div className="row nowrap" style={{ alignItems: 'flex-end' }}>
        <span className="ph-title">{title}</span>
        {sub && <span className="ph-sub">{sub}</span>}
      </div>
      <span className="grow" />
      {extras && <div className="ph-extras">{extras}</div>}
      {!noNav && (
        <div className="nav">
          <button className="nav-btn" onClick={onPrev} aria-label="이전">
            <ChevronLeft size={18} />
          </button>
          <button className="nav-btn" onClick={onToday}>
            {todayLabel}
          </button>
          <button className="nav-btn" onClick={onNext} aria-label="다음">
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </header>
  );
}
