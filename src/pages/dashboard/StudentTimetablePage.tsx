import { useMemo, useState } from 'react';
import { CalendarDays, Clock3, Download, MapPin, Printer, UserRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/store';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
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

const typeStyles: Record<string, string> = {
  regular: 'border-royal-100 dark:border-royal-900/50 bg-royal-50/70 dark:bg-royal-950/50 text-navy-900 dark:text-royal-100',
  laboratory: 'border-violet-200 dark:border-violet-900/50 bg-violet-50 dark:bg-violet-950/50 text-violet-950 dark:text-violet-100',
  library: 'border-gold-200 dark:border-gold-900/50 bg-gold-50 dark:bg-gold-950/40 text-gold-900 dark:text-gold-100',
  seminar: 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100',
  break: 'border-gray-200 dark:border-navy-700 bg-gray-100 dark:bg-navy-800 text-gray-600 dark:text-navy-300',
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
  }, [student]);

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

  if (!student) {
    return (
      <Card className="p-8">
        <EmptyState icon={<CalendarDays className="w-6 h-6" />} title="Timetable Unavailable" message="No student profile is linked to this account." />
      </Card>
    );
  }

  const faculty = db.getFaculty().find(f => f.name === selected?.faculty);
  const usedDays = DAYS.filter(day => slots.some(slot => slot.day === day));

  return (
    <div id="student-timetable" className="space-y-5">
      <PageHeader
        title="Student Timetable"
        subtitle={`${student.departmentName} · Year ${student.year} · Semester ${student.semester} · Section ${student.section}`}
        icon={<CalendarDays className="w-6 h-6 text-royal-600" />}
        actions={
          <div className="flex gap-2 print:hidden">
            <Button variant="outline" icon={<Printer className="w-4 h-4" />} onClick={printTimetable}>Print</Button>
            <Button variant="primary" icon={<Download className="w-4 h-4" />} onClick={printTimetable}>Download PDF</Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between gap-2 flex-wrap">
            <div>
              <p className="text-sm font-bold text-navy-900 dark:text-white">Today&apos;s Schedule</p>
              <p className="text-xs text-gray-500 dark:text-navy-300">
                {today}, {now.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
              </p>
            </div>
            <Badge variant="info">{student.registerNo}</Badge>
          </div>
          {upcoming.length ? (
            <div className="grid gap-2 sm:grid-cols-3">
              {upcoming.map(slot => (
                <button
                  key={`${slot.day}-${slot.period}`}
                  type="button"
                  onClick={() => setSelected(slot)}
                  className="rounded-xl border border-royal-100 dark:border-royal-900/50 bg-royal-50/60 dark:bg-royal-950/40 p-3 text-left hover:border-royal-300 dark:hover:border-royal-700 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-500"
                >
                  <p className="text-[11px] font-bold text-royal-700 dark:text-royal-300">P{slot.period} · {slot.time}</p>
                  <p className="mt-1 truncate text-sm font-bold text-navy-900 dark:text-white">{slot.subjectCode}</p>
                  <p className="truncate text-xs text-gray-500 dark:text-navy-300">{slot.subject}</p>
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-gray-50 dark:bg-navy-800/60 px-4 py-3 text-sm text-gray-500 dark:text-navy-300">
              No upcoming classes today.
            </p>
          )}
        </Card>
        <div className="rounded-2xl bg-navy-900 dark:bg-navy-800 p-4 text-white shadow-sm flex items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-royal-500/20 p-2.5"><Clock3 className="h-5 w-5 text-royal-300" /></div>
            <div>
              <p className="text-xs text-navy-300">Current Status</p>
              <p className="font-bold">{currentPeriodNumber ? `Period P${currentPeriodNumber} is in progress` : 'No active period'}</p>
            </div>
          </div>
        </div>
      </div>

      {slots.length === 0 ? (
        <Card className="p-8">
          <EmptyState icon={<CalendarDays className="w-6 h-6" />} title="Timetable not published" message="No schedule is available for your department and section yet." />
        </Card>
      ) : (
        <Card className="overflow-hidden timetable-print">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1060px] border-collapse text-left">
              <thead>
                <tr className="bg-navy-900 text-white">
                  <th scope="col" className="w-[100px] border-r border-navy-700 px-3 py-4 text-xs uppercase tracking-wide">Day / Period</th>
                  {PERIODS.map(period => (
                    <th key={period.number} scope="col" className={`border-r border-navy-700 px-2 py-3 text-center ${currentPeriodNumber === period.number ? 'bg-royal-600' : ''}`}>
                      <span className="text-sm font-bold">P{period.number}</span>
                      <span className="mt-1 block whitespace-nowrap text-[9px] font-normal text-navy-200">{period.time}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {usedDays.map(day => (
                  <tr key={day} className={day === today ? 'bg-royal-50/40 dark:bg-royal-950/20' : ''}>
                    <td className={`h-28 border-b border-r border-gray-200 dark:border-navy-800 px-3 text-sm font-bold ${day === today ? 'text-royal-700 dark:text-royal-300' : 'text-navy-800 dark:text-navy-100'}`}>
                      {day}
                      {day === today && <span className="mt-1 block text-[10px] font-semibold uppercase text-royal-500">Today</span>}
                    </td>
                    {PERIODS.map(period => {
                      const slot = slots.find(s => s.day === day && s.period === period.number);
                      if (!slot) {
                        return (
                          <td key={period.number} className="border-b border-r border-gray-100 dark:border-navy-800 p-1.5">
                            <div className="flex h-24 items-center justify-center rounded-lg bg-gray-50 dark:bg-navy-950 text-xs text-gray-300 dark:text-navy-600">—</div>
                          </td>
                        );
                      }
                      const type = slot.type ?? 'regular';
                      return (
                        <td key={period.number} className={`border-b border-r border-gray-100 dark:border-navy-800 p-1.5 ${currentPeriodNumber === period.number && day === today ? 'ring-2 ring-inset ring-royal-500' : ''}`}>
                          <button
                            type="button"
                            onClick={() => setSelected(slot)}
                            className={`h-24 w-full rounded-lg border p-2 text-left transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-500 ${typeStyles[type] || typeStyles.regular}`}
                          >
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
          <div className="flex flex-wrap gap-4 border-t border-gray-100 dark:border-navy-800 px-4 py-3 text-[11px] text-gray-500 dark:text-navy-300">
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-royal-100 dark:bg-royal-800" />Regular</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-violet-100 dark:bg-violet-800" />Laboratory</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-gold-100 dark:bg-gold-800" />Library</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-emerald-100 dark:bg-emerald-800" />Seminar</span>
          </div>
        </Card>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Class Details" size="sm">
        {selected && (
          <div className="space-y-4">
            <div>
              <Badge variant={selected.type === 'laboratory' ? 'gold' : 'info'}>{selected.type ?? 'regular'}</Badge>
              <h3 className="mt-2 text-lg font-bold text-navy-900 dark:text-white">{selected.subjectCode} · {selected.subject}</h3>
            </div>
            <div className="space-y-3 rounded-xl bg-gray-50 dark:bg-navy-800 p-4 text-sm">
              <div className="flex items-start gap-3">
                <UserRound className="mt-0.5 h-4 w-4 text-royal-600 dark:text-royal-400" />
                <div>
                  <p className="text-xs text-gray-400 dark:text-navy-300">Faculty</p>
                  <p className="font-semibold text-navy-900 dark:text-white">{selected.faculty}</p>
                  {faculty && <p className="text-xs text-gray-500 dark:text-navy-300">{faculty.designation} · {faculty.qualification}</p>}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock3 className="mt-0.5 h-4 w-4 text-royal-600 dark:text-royal-400" />
                <div>
                  <p className="text-xs text-gray-400 dark:text-navy-300">Schedule</p>
                  <p className="font-semibold text-navy-900 dark:text-white">{selected.day}, Period P{selected.period}</p>
                  <p className="text-xs text-gray-500 dark:text-navy-300">{selected.time}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-royal-600 dark:text-royal-400" />
                <div>
                  <p className="text-xs text-gray-400 dark:text-navy-300">Venue</p>
                  <p className="font-semibold text-navy-900 dark:text-white">{selected.room}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
