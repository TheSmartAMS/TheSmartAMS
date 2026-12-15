import { memo, useId, useMemo, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Info, Loader2 } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'gold' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  children?: ReactNode;
}

export function Button({ variant = 'primary', size = 'md', loading, icon, children, className = '', type = 'button', ...props }: ButtonProps) {
  const variants: Record<Variant, string> = {
    primary: 'bg-royal-600 hover:bg-royal-700 text-white shadow-sm',
    secondary: 'bg-navy-800 hover:bg-navy-900 dark:bg-navy-700 dark:hover:bg-navy-600 text-white shadow-sm',
    outline: 'border border-gray-300 dark:border-navy-700 hover:border-navy-300 dark:hover:border-navy-500 text-navy-700 dark:text-navy-100 bg-white dark:bg-navy-900 hover:bg-gray-50 dark:hover:bg-navy-800',
    ghost: 'text-navy-700 dark:text-navy-200 hover:bg-gray-100 dark:hover:bg-navy-800',
    gold: 'bg-gold-400 hover:bg-gold-500 text-navy-950 shadow-sm font-semibold',
    danger: 'bg-error-500 hover:bg-error-600 text-white shadow-sm',
  };
  const sizes: Record<Size, string> = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2 text-sm rounded-xl',
    lg: 'px-6 py-3 text-base rounded-xl',
  };
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-navy-950 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}

export function Card({ children, className = '', hover }: { children: ReactNode; className?: string; hover?: boolean }) {
  return (
    <div
      className={`bg-white dark:bg-navy-900 rounded-2xl shadow-sm border border-gray-100 dark:border-navy-800 text-navy-900 dark:text-navy-50 ${
        hover ? 'hover:shadow-md hover:border-gray-200 dark:hover:border-navy-700 transition-all' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = 'default',
  className = '',
}: {
  children: ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | 'gold' | 'navy';
  className?: string;
}) {
  const variants = {
    default: 'bg-gray-100 text-gray-700 dark:bg-navy-800 dark:text-navy-200',
    success: 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-300',
    warning: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    error: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300',
    info: 'bg-blue-100 text-blue-700 dark:bg-royal-950/80 dark:text-royal-300',
    gold: 'bg-gold-100 text-gold-800 dark:bg-gold-900/50 dark:text-gold-300',
    navy: 'bg-navy-100 text-navy-700 dark:bg-navy-800 dark:text-navy-100',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}

export const StatCard = memo(function StatCard({
  icon,
  label,
  value,
  trend,
  color = 'royal',
  delay = 0,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  trend?: string;
  color?: string;
  delay?: number;
}) {
  const colorMap: Record<string, string> = {
    royal: 'bg-royal-50 text-royal-600 dark:bg-royal-950/60 dark:text-royal-300',
    navy: 'bg-navy-100 text-navy-600 dark:bg-navy-800 dark:text-navy-200',
    gold: 'bg-gold-50 text-gold-600 dark:bg-gold-900/40 dark:text-gold-300',
    success: 'bg-green-50 text-green-600 dark:bg-green-950/50 dark:text-green-300',
    warning: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300',
    error: 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-300',
  };
  return (
    <Card hover className="p-4 sm:p-5 animate-fade-up">
      <div className="flex items-start justify-between gap-3" style={delay ? { animationDelay: `${delay}ms` } : undefined}>
        <div className="min-w-0 flex-1">
          <p className="text-xs sm:text-sm text-gray-500 dark:text-navy-300 font-medium leading-snug">{label}</p>
          <p className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white mt-1 font-display leading-tight">{value}</p>
          {trend && <p className="text-xs text-gray-500 dark:text-navy-400 mt-1">{trend}</p>}
        </div>
        <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${colorMap[color] || colorMap.royal}`} aria-hidden="true">
          {icon}
        </div>
      </div>
    </Card>
  );
});

export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between flex-wrap gap-3">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white flex items-center gap-2">
          {icon}
          <span>{title}</span>
        </h1>
        {subtitle && <p className="text-sm text-gray-500 dark:text-navy-300 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  className = '',
  inputClassName = '',
  id,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  inputClassName?: string;
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const errorId = `${inputId}-error`;
  const hasLeadingPadding = Boolean(leftIcon) || className.split(/\s+/).includes('pl-9');

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-navy-700 dark:text-navy-200 mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-navy-400 pointer-events-none" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`w-full py-2.5 pr-3.5 ${hasLeadingPadding ? 'pl-9' : 'pl-3.5'} rounded-xl border bg-white dark:bg-navy-950 text-navy-900 dark:text-navy-50 placeholder:text-gray-400 dark:placeholder:text-navy-400 transition focus:outline-none focus:ring-2 focus:ring-royal-500/25 focus:border-royal-400 ${
            error ? 'border-red-400 dark:border-red-500' : 'border-gray-200 dark:border-navy-700'
          } ${inputClassName}`}
          {...props}
        />
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-500 dark:text-red-400 mt-1">
          {error}
        </p>
      )}
      {!error && hint && <p className="text-xs text-gray-500 dark:text-navy-400 mt-1">{hint}</p>}
    </div>
  );
}

export function Select({
  label,
  error,
  hint,
  children,
  className = '',
  id,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string; hint?: string }) {
  const autoId = useId();
  const selectId = id || autoId;
  const errorId = `${selectId}-error`;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-navy-700 dark:text-navy-200 mb-1.5">
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`w-full px-3.5 py-2.5 rounded-xl border bg-white dark:bg-navy-950 text-navy-900 dark:text-navy-50 transition focus:outline-none focus:ring-2 focus:ring-royal-500/25 focus:border-royal-400 ${
          error ? 'border-red-400 dark:border-red-500' : 'border-gray-200 dark:border-navy-700'
        }`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-500 dark:text-red-400 mt-1">
          {error}
        </p>
      )}
      {!error && hint && <p className="text-xs text-gray-500 dark:text-navy-400 mt-1">{hint}</p>}
    </div>
  );
}

export function Textarea({
  label,
  error,
  className = '',
  id,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }) {
  const autoId = useId();
  const textareaId = id || autoId;
  const errorId = `${textareaId}-error`;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={textareaId} className="block text-sm font-medium text-navy-700 dark:text-navy-200 mb-1.5">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`w-full px-3.5 py-2.5 rounded-xl border bg-white dark:bg-navy-950 text-navy-900 dark:text-navy-50 placeholder:text-gray-400 dark:placeholder:text-navy-400 transition focus:outline-none focus:ring-2 focus:ring-royal-500/25 focus:border-royal-400 ${
          error ? 'border-red-400 dark:border-red-500' : 'border-gray-200 dark:border-navy-700'
        }`}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-500 dark:text-red-400 mt-1">
          {error}
        </p>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, message, action }: { icon: ReactNode; title: string; message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 sm:py-16 px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-navy-800 flex items-center justify-center text-gray-400 dark:text-navy-300 mb-4" aria-hidden="true">
        {icon}
      </div>
      <h3 className="font-display font-bold text-navy-900 dark:text-white text-lg">{title}</h3>
      <p className="text-gray-500 dark:text-navy-300 text-sm mt-1 max-w-sm">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16" role="status" aria-live="polite">
      <Loader2 className="w-8 h-8 text-royal-500 animate-spin" aria-hidden="true" />
      <p className="text-gray-500 dark:text-navy-300 text-sm mt-3">{message}</p>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-lg skeleton" />
          <div className="h-4 w-48 rounded-lg skeleton" />
        </div>
        <div className="h-9 w-36 rounded-xl skeleton" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl skeleton border border-gray-100 dark:border-navy-800" />
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="h-72 rounded-2xl skeleton border border-gray-100 dark:border-navy-800" />
        <div className="h-72 rounded-2xl skeleton border border-gray-100 dark:border-navy-800" />
      </div>
    </div>
  );
}

export interface TableColumn<T> {
  key: string;
  label: string;
  render?: (row: T) => ReactNode;
  className?: string;
  hideOnMobile?: boolean;
}

export function DataTable<T extends { [key: string]: any }>({
  columns,
  data,
  onRowClick,
  rowKey,
  pageSize,
  emptyMessage = 'No data available',
}: {
  columns: TableColumn<T>[];
  data: T[];
  onRowClick?: (row: T) => void;
  rowKey?: (row: T, index: number) => string;
  pageSize?: number;
  emptyMessage?: string;
}) {
  const [page, setPage] = useState(1);

  const totalPages = pageSize ? Math.max(1, Math.ceil(data.length / pageSize)) : 1;
  const safePage = Math.min(page, totalPages);

  const visibleRows = useMemo(() => {
    if (!pageSize) return data;
    const start = (safePage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, pageSize, safePage]);

  if (data.length === 0) {
    return <EmptyState icon={<Info className="w-6 h-6" />} title="No Results" message={emptyMessage} />;
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto -mx-1 px-1">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 dark:border-navy-800 text-left">
              {columns.map(c => (
                <th
                  key={c.key}
                  scope="col"
                  className={`px-4 py-3 font-semibold text-navy-600 dark:text-navy-300 text-xs uppercase tracking-wide ${
                    c.hideOnMobile ? 'hidden md:table-cell' : ''
                  } ${c.className || ''}`}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, i) => {
              const absoluteIdx = pageSize ? (safePage - 1) * pageSize + i : i;
              const k = rowKey ? rowKey(row, absoluteIdx) : String(row.id ?? row.registerNo ?? row.code ?? absoluteIdx);
              return (
                <tr
                  key={k}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={onRowClick ? e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onRowClick(row);
                    }
                  } : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  className={`border-b border-gray-50 dark:border-navy-800/70 hover:bg-gray-50/70 dark:hover:bg-navy-800/50 transition ${
                    onRowClick ? 'cursor-pointer focus-visible:outline-none focus-visible:bg-royal-50/60 dark:focus-visible:bg-navy-800' : ''
                  }`}
                >
                  {columns.map(c => (
                    <td
                      key={c.key}
                      className={`px-4 py-3 text-navy-800 dark:text-navy-100 ${c.hideOnMobile ? 'hidden md:table-cell' : ''} ${c.className || ''}`}
                    >
                      {c.render ? c.render(row) : row[c.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pageSize && totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-gray-500 dark:text-navy-300 flex-wrap gap-2">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, data.length)} of {data.length} records
          </span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="outline" disabled={safePage <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} aria-label="Previous page" icon={<ChevronLeft className="w-3.5 h-3.5" />}>
              Prev
            </Button>
            <span className="px-2 font-medium text-navy-700 dark:text-navy-200">
              {safePage} / {totalPages}
            </span>
            <Button size="sm" variant="outline" disabled={safePage >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))} aria-label="Next page">
              Next <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProgressBar({ value, max = 100, color = 'royal', label }: { value: number; max?: number; color?: string; label?: string }) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  const colors: Record<string, string> = {
    royal: 'bg-royal-500', navy: 'bg-navy-700', gold: 'bg-gold-400',
    success: 'bg-success-500', warning: 'bg-warning-500', error: 'bg-error-500',
  };
  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between text-xs mb-1">
          <span className="text-gray-500 dark:text-navy-300">{label}</span>
          <span className="font-medium text-navy-700 dark:text-navy-100">{Math.round(pct)}%</span>
        </div>
      )}
      <div className="h-2 bg-gray-100 dark:bg-navy-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${colors[color] || colors.royal}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Avatar({ name, color = '#3366ff', size = 'md' }: { name: string; color?: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-12 h-12 text-base', xl: 'w-20 h-20 text-2xl' };
  const init = (name || '?').split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase() || '?';
  return (
    <div className={`${sizes[size]} rounded-full flex items-center justify-center font-bold text-white flex-shrink-0`} style={{ backgroundColor: color }}>
      {init}
    </div>
  );
}

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4 sm:mb-5 flex-wrap gap-3">
      <div>
        <h2 className="font-display text-lg sm:text-xl font-bold text-navy-900 dark:text-white">{title}</h2>
        {subtitle && <p className="text-xs sm:text-sm text-gray-500 dark:text-navy-300 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
