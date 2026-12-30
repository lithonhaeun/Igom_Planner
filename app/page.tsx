import { AreaRadarColumn, CareColumn, DiaryYearColumn, GoalsColumn, PlanColumn } from '@/components/home/Panels';
import WeekColumn from '@/components/home/Week';

/** 홈 (Figma "2027 느낌 시안"): 위는 오늘, 아래는 올해.
 *  사이드바를 열어 폭이 좁아지면 칸이 아래로 내려가며 다시 줄을 맞춰요 (globals.css의 home-top, home-year) */
export default function Home() {
  return (
    <div className="page-scroll home">
      <div className="home-top">
        <PlanColumn />
        <WeekColumn />
        <CareColumn />
      </div>
      <div className="home-year">
        <GoalsColumn />
        <AreaRadarColumn />
        <DiaryYearColumn />
      </div>
    </div>
  );
}
