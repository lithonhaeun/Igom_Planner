import CalendarPanel from '@/components/Calendar';

// 일정 = 캘린더의 list 보기
export default function SchedulePage() {
  return (
    <div className="row" style={{ flex: 1, minHeight: 0, alignItems: 'stretch' }}>
      <CalendarPanel expanded initialView="List" />
    </div>
  );
}
