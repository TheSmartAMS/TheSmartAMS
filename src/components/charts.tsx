import { type ReactNode } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card } from '@/components/ui';

const NAVY = '#1e3152';
const ROYAL = '#3366ff';
const GOLD = '#e9b724';
const SUCCESS = '#16a34a';
const WARNING = '#f59e0b';
const ERROR = '#dc2626';

export const CHART_COLORS = [ROYAL, NAVY, GOLD, SUCCESS, WARNING, ERROR, '#5a8cff', '#8d5710'];

export function ChartCard({ title, subtitle, children, action, height = 280 }: { title: string; subtitle?: string; children: ReactNode; action?: ReactNode; height?: number }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h3 className="font-display font-bold text-navy-900 text-sm">{title}</h3>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div style={{ width: '100%', height }}>{children}</div>
    </Card>
  );
}

export function DepartmentStrengthChart({ data }: { data: { name: string; students: number; faculty: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
        <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="students" fill={ROYAL} radius={[4, 4, 0, 0]} name="Students" />
        <Bar dataKey="faculty" fill={NAVY} radius={[4, 4, 0, 0]} name="Faculty" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AttendanceTrendChart({ data }: { data: { month: string; rate: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <defs>
          <linearGradient id="attGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={ROYAL} stopOpacity={0.3} />
            <stop offset="95%" stopColor={ROYAL} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
        <YAxis domain={[60, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }} />
        <Area type="monotone" dataKey="rate" stroke={ROYAL} strokeWidth={2} fill="url(#attGrad)" name="Attendance %" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function GenderPieChart({ data }: { data: { name: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={85} paddingAngle={3} dataKey="value">
          {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
        </Pie>
        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function FeeCollectionChart({ data }: { data: { month: string; collected: number; pending: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
        <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={v => `${v / 1000}k`} />
        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }} formatter={(v: any) => `₹${Number(v).toLocaleString()}`} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="collected" fill={SUCCESS} radius={[4, 4, 0, 0]} name="Collected" />
        <Bar dataKey="pending" fill={ERROR} radius={[4, 4, 0, 0]} name="Pending" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function PlacementChart({ data }: { data: { name: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} cx="50%" cy="50%" outerRadius={85} dataKey="value" label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}>
          {data.map((_, i) => <Cell key={i} fill={[SUCCESS, WARNING, ERROR][i]} />)}
        </Pie>
        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function HostelOccupancyChart({ data }: { data: { name: string; occupied: number; capacity: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" />
        <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} stroke="#94a3b8" width={70} />
        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="occupied" fill={ROYAL} radius={[0, 4, 4, 0]} name="Occupied" stackId="a" />
        <Bar dataKey="capacity" fill="#e5e7eb" radius={[0, 4, 4, 0]} name="Available" stackId="a" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ResultsChart({ data }: { data: { semester: string; gpa: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="semester" tick={{ fontSize: 11 }} stroke="#94a3b8" />
        <YAxis domain={[5, 10]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }} />
        <Line type="monotone" dataKey="gpa" stroke={GOLD} strokeWidth={3} dot={{ fill: GOLD, r: 4 }} name="GPA" />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function AdmissionsTrendChart({ data }: { data: { year: string; admissions: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="year" tick={{ fontSize: 11 }} stroke="#94a3b8" />
        <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }} />
        <Line type="monotone" dataKey="admissions" stroke={ROYAL} strokeWidth={3} dot={{ fill: ROYAL, r: 4 }} name="Admissions" />
      </LineChart>
    </ResponsiveContainer>
  );
}
