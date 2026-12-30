import CalendarPanel from '@/components/Calendar';

export default function CalendarPage() {
  return (
    <div className="row" style={{ flex: 1, minHeight: 0, alignItems: 'stretch' }}>
      <CalendarPanel expanded />
    </div>
  );
}
