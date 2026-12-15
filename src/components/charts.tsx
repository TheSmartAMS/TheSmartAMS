import { memo, type ReactNode } from 'react';
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { Card } from '@/components/ui';

const NAVY = '#1e3152';
const ROYAL = '#3366ff';
const GOLD = '#e9b724';
const SUCCESS = '#16a34a';

const ERROR = '#dc2626';

export const CHART_COLORS = [ROYAL, NAVY, GOLD, SUCCESS, '#f59e0b', ERROR, '#5a8cff', '#8d5710'];

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid var(--chart-tooltip-border)',
  backgroundColor: 'var(--chart-tooltip-bg)',
  color: 'var(--chart-tooltip-text)',
  fontSize: 12,
};

export const ChartCard = memo(function ChartCard({
  title,
  subtitle,
  children,
  action,
  height = 280,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
  height?: number;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h3 className="font-display font-bold text-navy-900 dark:text-white text-sm">{title}</h3>
          {subtitle && <p className="text-xs text-gray-500 dark:text-navy-300 mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div style={{ width: '100%', height }}>{children}</div>
    </Card>
  );
});

export const DepartmentStrengthChart = memo(function DepartmentStrengthChart({
  data,
}: {
  data: { name: string; students: number; faculty: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="students" fill={ROYAL} radius={[4, 4, 0, 0]} name="Students" />
        <Bar dataKey="faculty" fill={GOLD} radius={[4, 4, 0, 0]} name="Faculty" />
      </BarChart>
    </ResponsiveContainer>
  );
});

export const AttendanceTrendChart = memo(function AttendanceTrendChart({
  data,
}: {
  data: { month: string; rate: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <defs>
          <linearGradient id="attGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={ROYAL} stopOpacity={0.3} />
            <stop offset="95%" stopColor={ROYAL} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
        <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Area type="monotone" dataKey="rate" stroke={ROYAL} strokeWidth={2} fill="url(#attGrad)" name="Attendance %" />
      </AreaChart>
    </ResponsiveContainer>
  );
});

export const FeeCollectionChart = memo(function FeeCollectionChart({
  data,
}: {
  data: { month: string; collected: number; pending: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
        <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" tickFormatter={v => `${v / 1000}k`} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => `₹${Number(v).toLocaleString('en-IN')}`} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="collected" fill={SUCCESS} radius={[4, 4, 0, 0]} name="Collected" />
        <Bar dataKey="pending" fill={ERROR} radius={[4, 4, 0, 0]} name="Pending" />
      </BarChart>
    </ResponsiveContainer>
  );
});

export const HostelOccupancyChart = memo(function HostelOccupancyChart({
  data,
}: {
  data: { name: string; occupied: number; capacity: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
        <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" width={70} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="occupied" fill={ROYAL} radius={[0, 4, 4, 0]} name="Occupied" stackId="a" />
        <Bar dataKey="capacity" fill="#94a3b8" fillOpacity={0.35} radius={[0, 4, 4, 0]} name="Available" stackId="a" />
      </BarChart>
    </ResponsiveContainer>
  );
});

export const ResultsChart = memo(function ResultsChart({
  data,
}: {
  data: { semester: string; gpa: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
        <XAxis dataKey="semester" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <YAxis domain={[5, 10]} tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Line type="monotone" dataKey="gpa" stroke={GOLD} strokeWidth={3} dot={{ fill: GOLD, r: 4 }} name="GPA" />
      </LineChart>
    </ResponsiveContainer>
  );
});

export const DepartmentComparisonChart = memo(function DepartmentComparisonChart({
  data,
}: {
  data: { departmentCode: string; avgAttendancePct: number; passPct: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
        <XAxis dataKey="departmentCode" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="avgAttendancePct" fill={ROYAL} radius={[4, 4, 0, 0]} name="Avg Attendance %" />
        <Bar dataKey="passPct" fill={SUCCESS} radius={[4, 4, 0, 0]} name="Pass %" />
      </BarChart>
    </ResponsiveContainer>
  );
});

export const CgpaDistributionChart = memo(function CgpaDistributionChart({
  data,
}: {
  data: { band: string; count: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
        <XAxis dataKey="band" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} stroke="var(--chart-axis)" />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Bar dataKey="count" fill={GOLD} radius={[4, 4, 0, 0]} name="Students" />
      </BarChart>
    </ResponsiveContainer>
  );
});
