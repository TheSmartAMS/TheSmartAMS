import { useMemo, useState } from 'react';
import { CalendarDays, Clock3, Download, MapPin, Printer, UserRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { db, staticData } from '@/lib/store';
import { Badge } from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import type { TimetableSlot } from '@/types';

const PERIODS = [
  { number: 1, time: '09:00 - 09:50' },
  { number: 2, time: '09:50 - 10:40' },
  { number: 3, time: '10:40 - 11:30' },
  { number: 4, time: '11:30 - 12:20' },
  { number: 5, time: '01:00 - 01:50' },
  { number: 6, time: '01:50 - 02:40' },
  { number: 7, time: '02:40 - 03:30' },
  { number: 8, time: '03:30 - 04:20' },
];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const JAVASCRIPT_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const typeStyles = {
  regular: 'border-blue-100 bg-blue-50 text-blue-950',
  laboratory: 'border-violet-200 bg-violet-50 text-violet-950',
  library: 'border-amber-200 bg-amber-50 text-amber-950',
  seminar: 'border-emerald-200 bg-emerald-50 text-emerald-950',
  break: 'border-slate-200 bg-slate-100 text-slate-600',
};

export function StudentTimetablePage() {
  const { user } = useAuth();
  const student = db.getStudents().find(s => s.registerNo === user?.linkedStudentRegNo);
  const [selected, setSelected] = useState<TimetableSlot | null>(null);
  const now = new Date();
  const today = JAVASCRIPT_DAYS[now.getDay()];

  const slots = useMemo(() => {
    if (!student) return [];
    return db.getTimetable().filter(slot =>
      slot.departmentCode === student.departmentCode &&
      slot.semester === student.semester &&
      slot.year === student.year &&
      slot.section === student.section
    );
  }, [student?.id]);

  const currentPeriod = PERIODS.findIndex(({ number }) => {
    const slot = slots.find(s => s.day === today && s.period === number);
    if (!slot) return false;
    const [start, end] = slot.time.split(' - ');
    const toMinutes = (value: string) => {
      const [hour, minute] = value.split(':').map(Number);
      return hour * 60 + minute;
    };
    const minutes = now.getHours() * 60 + now.getMinutes();
    return minutes >= toMinutes(start) && minutes <= toMinutes(end);
  });
  const currentPeriodNumber = currentPeriod >= 0 ? PERIODS[currentPeriod].number : undefined;
  const upcoming = slots
    .filter(slot => slot.day === today && slot.period > (currentPeriodNumber ?? 0))
    .sort((a, b) => a.period - b.period)
    .slice(0, 3);

  const printTimetable = () => window.print();
  const downloadPdf = () => {
    printTimetable();
  };

  if (!student) {
    return <div className="p-8 text-center text-slate-600">No student profile is linked to this account.</div>;
  }

  const faculty = staticData.FACULTY.find(f => f.name === selected?.faculty);
  const usedDays = DAYS.filter(day => slots.some(slot => slot.day === day));

  return (
    <div id="student-timetable" className="space-y-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Academic schedule</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">Student Timetable</h1>
          <p className="mt-1 text-sm text-slate-500">{student.departmentName} · Year {student.year} · Semester {student.semester} · Section {student.section}</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <button onClick={printTimetable} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Printer className="w-4 h-4" />Print</button>
          <button onClick={downloadPdf} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"><Download className="w-4 h-4" />Download PDF</button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div><p className="text-sm font-bold text-slate-900">Today&apos;s Schedule</p><p className="text-xs text-slate-500">{today}, {now.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</p></div>
            <Badge variant="info">{student.registerNo}</Badge>
          </div>
          {upcoming.length ? (
            <div className="grid gap-2 sm:grid-cols-3">
              {upcoming.map(slot => (
                <button key={`${slot.day}-${slot.period}`} onClick={() => setSelected(slot)} className="rounded-lg border border-blue-100 bg-blue-50/60 p-3 text-left hover:border-blue-300">
                  <p className="text-[11px] font-bold text-blue-700">P{slot.period} · {slot.time}</p>
                  <p className="mt-1 truncate text-sm font-bold text-slate-900">{slot.subjectCode}</p>
                  <p className="truncate text-xs text-slate-500">{slot.subject}</p>
                </button>
              ))}
            </div>
          ) : <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-500">No upcoming classes today.</p>}
        </div>
        <div className="rounded-xl bg-slate-900 p-4 text-white shadow-sm">
          <div className="flex items-center gap-3"><div className="rounded-lg bg-blue-500/20 p-2"><Clock3 className="h-5 w-5 text-blue-300" /></div><div><p className="text-xs text-slate-400">Current status</p><p className="font-bold">{currentPeriodNumber ? `Period P${currentPeriodNumber} is in progress` : 'No active period'}</p></div></div>
        </div>
      </div>

      {slots.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <CalendarDays className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 font-bold text-slate-800">Timetable not published</h2>
          <p className="mt-1 text-sm text-slate-500">No schedule is available for your department and section yet.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm timetable-print">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] border-collapse text-left">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="w-[100px] border-r border-slate-700 px-3 py-4 text-xs uppercase tracking-wide">Day / Period</th>
                  {PERIODS.map(period => (
                    <th key={period.number} className={`border-r border-slate-700 px-2 py-3 text-center ${currentPeriodNumber === period.number ? 'bg-blue-600' : ''}`}>
                      <span className="text-sm font-bold">P{period.number}</span><span className="mt-1 block whitespace-nowrap text-[9px] font-normal text-slate-300">{period.time}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {usedDays.map(day => (
                  <tr key={day} className={day === today ? 'bg-blue-50/50' : ''}>
                    <td className={`h-28 border-b border-r border-slate-200 px-3 text-sm font-bold ${day === today ? 'text-blue-700' : 'text-slate-800'}`}>
                      {day}{day === today && <span className="mt-1 block text-[10px] font-semibold uppercase text-blue-500">Today</span>}
                    </td>
                    {PERIODS.map(period => {
                      const slot = slots.find(s => s.day === day && s.period === period.number);
                      if (!slot) return <td key={period.number} className="border-b border-r border-slate-100 p-1.5"><div className="flex h-24 items-center justify-center rounded-lg bg-slate-50 text-xs text-slate-300">—</div></td>;
                      const type = slot.type ?? 'regular';
                      return (
                        <td key={period.number} className={`border-b border-r border-slate-100 p-1.5 ${currentPeriodNumber === period.number && day === today ? 'ring-2 ring-inset ring-blue-500' : ''}`}>
                          <button onClick={() => setSelected(slot)} className={`h-24 w-full rounded-lg border p-2 text-left transition hover:-translate-y-0.5 hover:shadow-md ${typeStyles[type]}`}>
                            <span className="block text-[10px] font-bold uppercase">{slot.subjectCode}</span>
                            <span className="mt-1 block text-[11px] font-bold leading-tight line-clamp-2">{slot.subject}</span>
                            <span className="mt-2 block truncate text-[9px] opacity-75">{slot.faculty}</span>
                            <span className="mt-1 block truncate text-[9px] font-semibold">{slot.room}</span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-4 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-blue-100" />Regular</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-violet-100" />Laboratory</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-amber-100" />Library</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-emerald-100" />Seminar</span>
          </div>
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Class Details" size="sm">
        {selected && (
          <div className="space-y-4">
            <div><Badge variant={selected.type === 'laboratory' ? 'gold' : 'info'}>{selected.type ?? 'regular'}</Badge><h3 className="mt-2 text-lg font-bold text-slate-900">{selected.subjectCode} · {selected.subject}</h3></div>
            <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex items-start gap-3"><UserRound className="mt-0.5 h-4 w-4 text-blue-600" /><div><p className="text-xs text-slate-400">Faculty</p><p className="font-semibold text-slate-800">{selected.faculty}</p>{faculty && <p className="text-xs text-slate-500">{faculty.designation} · {faculty.qualification}</p>}</div></div>
              <div className="flex items-start gap-3"><Clock3 className="mt-0.5 h-4 w-4 text-blue-600" /><div><p className="text-xs text-slate-400">Schedule</p><p className="font-semibold text-slate-800">{selected.day}, Period P{selected.period}</p><p className="text-xs text-slate-500">{selected.time}</p></div></div>
              <div className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 text-blue-600" /><div><p className="text-xs text-slate-400">Venue</p><p className="font-semibold text-slate-800">{selected.room}</p></div></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
